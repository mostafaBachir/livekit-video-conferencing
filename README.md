# 🎥 LiveKit Project - Real-Time Video Conferencing

Real-time web video conferencing application built with LiveKit, Vue.js (Quasar), and Node.js.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [Project Structure](#project-structure)
- [Troubleshooting](#troubleshooting)
- [Security](#security)

## 🎯 Overview

This application allows multiple users to:
- ✅ Join video conferencing rooms
- ✅ Share video and audio in real-time
- ✅ See all connected participants
- ✅ Secure WebRTC communication via HTTPS

**Technologies used:**
- **Frontend**: Vue.js 3 + Quasar Framework
- **Backend**: Node.js + Express
- **Real-time Server**: LiveKit
- **Reverse Proxy**: Caddy (with automatic SSL)
- **Containerization**: Docker & Docker Compose

## 🏗️ Architecture

```
┌─────────────┐
│   Browser   │
│  (Client)   │
└──────┬──────┘
       │ HTTPS
       ▼
┌─────────────┐
│    Caddy    │ ← Reverse Proxy + SSL
└──────┬──────┘
       │
       ├──────────────┐
       │              │
       ▼              ▼
┌───────────┐   ┌──────────┐
│  Frontend │   │ Backend  │
│  (Quasar) │   │(Express) │
└───────────┘   └────┬─────┘
                     │
                     ▼
              ┌─────────────┐
              │   LiveKit   │
              │   Server    │
              └─────────────┘
```

**Data flow:**
1. User accesses via `https://sami-livekit.duckdns.org`
2. Caddy routes to frontend or API based on path
3. Frontend requests a JWT token from backend
4. Backend generates token with permissions
5. Client connects to LiveKit server with token
6. LiveKit handles peer-to-peer WebRTC communication

## 📦 Prerequisites

- Docker & Docker Compose
- Configured domain (e.g., DuckDNS)
- Open ports: 80, 443, 7880, 7881, 50000-50500/UDP

## 🚀 Installation

### 1. Clone the project

```bash
git clone <your-repo>
cd livekit
```

### 2. Folder structure

```
livekit/
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   └── .env
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── quasar.config.js
│   ├── src/
│   │   └── pages/
│   │       └── VideoRoom.vue
│   └── .env
├── docker-compose.yml
├── Caddyfile
├── livekit.yaml
└── README.md
```

### 3. Configuration files

**`backend/.env`:**
```env
PORT=3001
LIVEKIT_API_KEY=devkey
LIVEKIT_API_SECRET=<your-secret>
LIVEKIT_URL=wss://sami-livekit.duckdns.org/livekit
```

**`frontend/.env`:**
```env
VITE_API_URL=https://sami-livekit.duckdns.org
```

**`livekit.yaml`:**
```yaml
port: 7880
log_level: debug

rtc:
  tcp_port: 7881
  port_range_start: 50000
  port_range_end: 50500
  use_external_ip: true
  node_ip: <your-public-ip>

keys:
  devkey: <your-secret>

turn:
  enabled: false

logging:
  level: debug
```

**`Caddyfile`:**
```caddy
sami-livekit.duckdns.org {
    # Frontend (Quasar app)
    handle /* {
        reverse_proxy frontend:9000
    }
    
    # Backend API (token generation)
    handle /api/* {
        reverse_proxy backend:3001
    }
    
    # LiveKit server
    handle /livekit/* {
        uri strip_prefix /livekit
        reverse_proxy livekit:7880
    }
}
```

### 4. Start services

```bash
# Build and start all containers
docker-compose up -d --build

# Check logs
docker-compose logs -f

# Stop services
docker-compose down
```

## ⚙️ Configuration

### Backend Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | Backend server port | `3001` |
| `LIVEKIT_API_KEY` | LiveKit API key | `devkey` |
| `LIVEKIT_API_SECRET` | Secret for JWT token generation | `your-secret` |
| `LIVEKIT_URL` | LiveKit server WebSocket URL | `wss://domain.com/livekit` |

### Frontend Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `https://domain.com` |

### Ports Used

| Service | Port(s) | Protocol | Description |
|---------|---------|----------|-------------|
| Caddy | 80, 443 | TCP | HTTP/HTTPS |
| LiveKit | 7880 | TCP | Signaling |
| LiveKit | 7881 | TCP | RTC over TCP |
| LiveKit | 50000-50500 | UDP | WebRTC media |
| Backend | 3001 | TCP | API (internal) |
| Frontend | 9000 | TCP | Dev server (internal) |

## 💻 Usage

### Access the application

1. Open `https://sami-livekit.duckdns.org` in browser
2. Enter a username
3. Enter room name (or leave "test-room")
4. Click "Join room"
5. Allow camera/microphone access

### Development

To modify code with live reload:

```bash
# Volumes are mounted, so edit directly:
# - backend/server.js
# - frontend/src/pages/VideoRoom.vue

# Changes are detected automatically
# Just reload the page in browser
```

### Useful Commands

```bash
# View logs in real-time
docker-compose logs -f frontend
docker-compose logs -f backend
docker-compose logs -f livekit

# Restart specific service
docker-compose restart frontend

# Rebuild after Dockerfile changes
docker-compose up -d --build frontend

# Clean up completely
docker-compose down -v
docker system prune -f
```

## 📁 Project Structure

### Backend (`/backend`)

**Main files:**
- `server.js` - Express server that generates JWT tokens
- `package.json` - Dependencies (express, livekit-server-sdk, etc.)
- `Dockerfile` - Container configuration

**API Endpoints:**
- `POST /api/token` - Generates LiveKit access token
  - Body: `{ username, roomName }`
  - Response: `{ token, url, username, roomName }`

### Frontend (`/frontend`)

**Main files:**
- `src/pages/VideoRoom.vue` - Main video conferencing component
- `quasar.config.js` - Quasar configuration
- `package.json` - Dependencies (quasar, livekit-client, etc.)

**Features:**
- Room connection
- Local and remote video display
- Audio/video management
- Participant notifications
- Responsive interface

## 🔧 Troubleshooting

### Issue: No camera/microphone access

**Cause:** Accessing via HTTP instead of HTTPS

**Solution:**
- Only use `https://sami-livekit.duckdns.org`
- Or `http://localhost:9000` for local dev
- Browsers block getUserMedia on HTTP (except localhost)

### Issue: "Blocked request. This host is not allowed"

**Cause:** Vite allowedHosts configuration

**Solution:** In `quasar.config.js`:
```javascript
devServer: {
  host: '0.0.0.0',
  port: 9000,
  allowedHosts: ['sami-livekit.duckdns.org']
}
```

### Issue: Video works but no audio

**Cause:** Audio tracks not attached

**Solution:** Verify that `<audio>` elements are present in template and that `track.attach(audioEl)` is called for audio tracks

### Issue: Invalid SSL certificate

**Cause:** Caddy couldn't obtain certificate

**Solution:**
```bash
# Check Caddy logs
docker-compose logs caddy

# Ensure that:
# - Port 80 and 443 are open
# - DNS points to correct IP
# - No other service is using port 80/443
```

### Issue: Backend won't start

**Solutions:**
```bash
# Check that server.js exists
ls -la backend/

# Check logs
docker-compose logs backend

# Rebuild container
docker-compose up -d --build backend
```

## 🔒 Security

### Production

For production, modify:

1. **Generate a strong secret:**
```bash
# Generate random secret
openssl rand -base64 32
```

2. **Use environment variables:**
```yaml
# docker-compose.yml
environment:
  - LIVEKIT_API_SECRET=${LIVEKIT_SECRET}
```

3. **Limit CORS:**
```javascript
// backend/server.js
app.use(cors({
  origin: 'https://sami-livekit.duckdns.org'
}));
```

4. **Rate limiting:**
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit per IP
});

app.use('/api/', limiter);
```

### Firewall

Open only necessary ports:
```bash
# UFW (Ubuntu)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 7880/tcp
sudo ufw allow 7881/tcp
sudo ufw allow 50000:50500/udp
```

## 📝 Logs and Monitoring

### View logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f livekit

# Last 100 lines
docker-compose logs --tail=100 backend
```

### LiveKit Monitoring

Access LiveKit metrics:
- Internal stats: container logs
- External monitoring: integrate Prometheus/Grafana

## 🤝 Contributing

1. Fork the project
2. Create a branch (`git checkout -b feature/improvement`)
3. Commit changes (`git commit -am 'Add feature'`)
4. Push to branch (`git push origin feature/improvement`)
5. Create a Pull Request

## 📄 License

This project is under MIT License.

## 👨‍💻 Author

Developed by Mostafa Bachir

## 🙏 Acknowledgments

- [LiveKit](https://livekit.io/) - WebRTC Infrastructure
- [Quasar Framework](https://quasar.dev/) - Vue.js Framework
- [Caddy](https://caddyserver.com/) - Reverse proxy