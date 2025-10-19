<template>
  <q-page class="flex column items-center justify-center q-pa-md">
    <div v-if="!isConnected" class="join-form q-pa-md" style="width: 100%; max-width: 500px;">
      <div class="text-h4 q-mb-md text-center">🎥 LiveKit Room</div>
      
      <q-input
        v-model="username"
        label="Username"
        outlined
        class="q-mb-md"
        @keyup.enter="joinRoom"
      >
        <template v-slot:prepend>
          <q-icon name="person" />
        </template>
      </q-input>
      
      <q-input
        v-model="roomName"
        label="Room's Name"
        outlined
        class="q-mb-md"
        @keyup.enter="joinRoom"
      >
        <template v-slot:prepend>
          <q-icon name="meeting_room" />
        </template>
      </q-input>
      
      <q-btn
        color="primary"
        label="Join Room"
        icon="videocam"
        :loading="isConnecting"
        @click="joinRoom"
        class="full-width"
        size="lg"
      />
      
      <q-banner v-if="error" class="bg-negative text-white q-mt-md rounded-borders">
        <template v-slot:avatar>
          <q-icon name="error" color="white" />
        </template>
        {{ error }}
      </q-banner>
    </div>

    <!-- Room connectée -->
    <div v-else class="room-container" style="width: 100%;">
      <q-card class="q-mb-md">
        <q-card-section class="bg-primary text-white">
          <div class="text-h6">{{ roomName }}</div>
          <div class="text-subtitle2">Connected as : {{ username }}</div>
          <div class="text-caption">{{ participants.length + 1 }} participant(s)</div>
        </q-card-section>
        
        <q-card-actions align="right">
          <q-btn 
            flat 
            color="negative" 
            label="Quitter" 
            icon="exit_to_app"
            @click="leaveRoom" 
          />
        </q-card-actions>
      </q-card>

      <div class="videos-grid row q-gutter-md justify-center">
        <!-- Vidéo locale -->
        <div class="col-12 col-md-5">
          <q-card>
            <q-card-section class="bg-green text-white q-pa-sm">
              <div class="text-weight-bold">
                <q-icon name="videocam" /> Vous ({{ username }})
              </div>
            </q-card-section>
            <video 
              ref="localVideo" 
              autoplay 
              playsinline 
              muted 
              style="width: 100%; border: 3px solid green;"
            ></video>
          </q-card>
        </div>

        <!-- Vidéos distantes -->
        <div 
          v-for="participant in participants" 
          :key="participant.identity"
          class="col-12 col-md-5"
        >
          <q-card>
            <q-card-section class="bg-primary text-white q-pa-sm">
              <div class="text-weight-bold">
                <q-icon name="person" /> {{ participant.identity }}
              </div>
            </q-card-section>
            <video 
              :ref="el => setVideoRef(participant.identity, el)" 
              autoplay 
              playsinline 
              style="width: 100%; border: 2px solid #333;"
            ></video>
            <audio 
              :ref="el => setAudioRef(participant.identity, el)"
              autoplay
              style="display: none;"
            ></audio>
          </q-card>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, onUnmounted } from 'vue';
import { Room, createLocalVideoTrack, createLocalAudioTrack } from 'livekit-client';
import axios from 'axios';
import { Notify } from 'quasar';

const username = ref('');
const roomName = ref('test-room');
const isConnecting = ref(false);
const isConnected = ref(false);
const error = ref('');
const room = ref(null);
const localVideo = ref(null);
const participants = ref([]);
const videoRefs = {};
const audioRefs = {}; 
const localVideoTrack = ref(null);
const localAudioTrack = ref(null);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const setVideoRef = (identity, el) => {
  if (el) videoRefs[identity] = el;
};

const setAudioRef = (identity, el) => {
  if (el) audioRefs[identity] = el;
};

const joinRoom = async () => {
  if (!username.value) {
    error.value = 'Username';
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    error.value = '❌ Your Browser does not support access to cam/mic. Utilise HTTPS ou localhost.';
    Notify.create({
      type: 'negative',
      message: 'HTTPS is required to access  cam/mic',
      caption: 'Access via HTTPS or localhost',
      icon: 'error',
      timeout: 0,
      actions: [{ label: 'OK', color: 'white' }]
    });
    return;
  }

  isConnecting.value = true;
  error.value = '';

  try {
    console.log('📹 Création des tracks locaux...');
    const videoTrack = await createLocalVideoTrack();
    const audioTrack = await createLocalAudioTrack();
    
    localVideoTrack.value = videoTrack;
    localAudioTrack.value = audioTrack;

    if (localVideo.value) {
      videoTrack.attach(localVideo.value);
      console.log('✅ local Video attached');
    }

    const response = await axios.post(`${API_URL}/api/token`, {
      username: username.value,
      roomName: roomName.value
    });

    const { token, url } = response.data;
    console.log('🔑 Connexion à:', url);

    room.value = new Room();

    room.value.on('connected', async () => {
      console.log('✅ Connected to room');
      isConnected.value = true;
      
      Notify.create({
        type: 'positive',
        message: `Connected to room ${roomName.value} !`,
        icon: 'check_circle'
      });

      try {
        await room.value.localParticipant.publishTrack(videoTrack);
        await room.value.localParticipant.publishTrack(audioTrack);
        console.log('✅ Video et audio published');
        
        if (localVideo.value && localVideoTrack.value) {
          localVideoTrack.value.attach(localVideo.value);
        }
      } catch (err) {
        console.error('❌ Error publication tracks:', err);
      }
    });

    room.value.on('participantConnected', (participant) => {
      console.log('👤 Participant joined:', participant.identity);
      participants.value.push(participant);
      
      Notify.create({
        message: `${participant.identity} has joined the room`,
        icon: 'person_add',
        color: 'info'
      });
    });

    room.value.on('participantDisconnected', (participant) => {
      console.log('👋 Participant left:', participant.identity);
      participants.value = participants.value.filter(
        p => p.identity !== participant.identity
      );
      
      Notify.create({
        message: `${participant.identity} exit from the room`,
        icon: 'person_remove',
        color: 'warning'
      });
    });

    room.value.on('trackSubscribed', (track, publication, participant) => {
      console.log('📹 Track subscribed:', track.kind, 'de', participant.identity);
      
      if (track.kind === 'video') {
        setTimeout(() => {
          const videoEl = videoRefs[participant.identity];
          if (videoEl) {
            track.attach(videoEl);
            console.log('✅ Video distant attached for', participant.identity);
          }
        }, 100);
      }
      
    
      if (track.kind === 'audio') {
        setTimeout(() => {
          const audioEl = audioRefs[participant.identity];
          if (audioEl) {
            track.attach(audioEl);
            console.log('🔊 Audio distant attached for', participant.identity);
          } else {
            console.error('❌ Audio element not found for', participant.identity);
          }
        }, 100);
      }
    });

    await room.value.connect(url, token);

  } catch (err) {
    console.error('❌ Error:', err);
    error.value = err.response?.data?.error || err.message || 'connection Error';
    
    Notify.create({
      type: 'negative',
      message: error.value,
      icon: 'error'
    });
  } finally {
    isConnecting.value = false;
  }
};

const leaveRoom = () => {
  if (room.value) {
    room.value.disconnect();
    room.value = null;
  }
  
  if (localVideoTrack.value) {
    localVideoTrack.value.stop();
    localVideoTrack.value = null;
  }
  if (localAudioTrack.value) {
    localAudioTrack.value.stop();
    localAudioTrack.value = null;
  }
  
  isConnected.value = false;
  participants.value = [];
  
  Notify.create({
    type: 'info',
    message: 'Disconnected from room',
    icon: 'exit_to_app'
  });
};

onUnmounted(() => {
  leaveRoom();
});
</script>

<style scoped>
.join-form {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  backdrop-filter: blur(10px);
}

video {
  border-radius: 4px;
}
</style>
