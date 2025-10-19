require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { AccessToken } = require('livekit-server-sdk');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// ✅ CORRECTION : La fonction doit être async
app.post('/api/token', async (req, res) => {
  try {
    const { username, roomName } = req.body;

    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    const at = new AccessToken(
      process.env.LIVEKIT_API_KEY,
      process.env.LIVEKIT_API_SECRET,
      {
        identity: username,
      }
    );

    at.addGrant({
      roomJoin: true,
      room: roomName || 'default-room',
      canPublish: true,
      canSubscribe: true,
    });

    // ✅ IMPORTANT : await est nécessaire en v2
    const token = await at.toJwt();
    
    console.log('✅ Token generated for:', username);
    console.log('Token:', token);

    res.json({
      token,
      url: process.env.LIVEKIT_URL,
      username,
      roomName: roomName || 'default-room'
    });

  } catch (error) {
    console.error('❌ Error generating token:', error);
    res.status(500).json({ 
      error: 'Failed to generate token', 
      details: error.message 
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
  console.log(`📡 LiveKit URL: ${process.env.LIVEKIT_URL}`);
});
