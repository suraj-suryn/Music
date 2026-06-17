# 🚀 GrooveSync Quick Reference

## ⚡ Quick Start (60 seconds)

```bash
# 1. Open 3 terminals in project root

# Terminal 1: Backend
cd server && pnpm dev

# Terminal 2: Web App  
cd apps/web && pnpm dev

# Terminal 3: Mobile
cd apps/mobile && pnpm start

# Then visit:
# 📱 Web: http://localhost:5173
# 🔌 API: http://localhost:4000
# 📲 Mobile: Scan QR with Expo Go
```

---

## 📦 Essential Commands

### Installation
```bash
pnpm install              # Install all dependencies
pnpm build               # Build all workspaces
pnpm dev                 # Run all dev servers
```

### Server
```bash
cd server
pnpm dev                 # Start backend (http://localhost:4000)
pnpm build              # Build TypeScript
pnpm start              # Run production build
curl http://localhost:4000/health  # Health check
```

### Web App
```bash
cd apps/web
pnpm dev                 # Start dev server (http://localhost:5173)
pnpm build              # Build for production
pnpm preview            # Preview production build
```

### Mobile App
```bash
cd apps/mobile
pnpm start              # Start Expo dev server
pnpm build              # Build APK/IPA
```

---

## 🔧 Configuration

### Create `.env` for Server

```bash
cd server
copy .env.example .env
# Edit .env with:
MONGODB_URI=mongodb://localhost:27017/groovesync
JWT_SECRET=your-32-char-secret-key
JWT_REFRESH_SECRET=different-secret-key
PORT=4000
CLIENT_URL=http://localhost:5173
```

### MongoDB Setup

```bash
# Start MongoDB (Windows)
net start MongoDB

# Connect to database
mongosh

# Verify
db.version()
```

---

## 🎯 Testing Checklist

- [ ] Backend running on port 4000
- [ ] Web app running on port 5173
- [ ] Mobile app scanned in Expo
- [ ] Can register new user
- [ ] Can login
- [ ] Can create room
- [ ] Can add YouTube track
- [ ] Can play/pause/skip
- [ ] Sync works (all devices same time)

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| **Port in use** | `netstat -ano \| findstr :4000` then `taskkill /PID <PID> /F` |
| **MongoDB error** | `net start MongoDB` |
| **Socket.io not connecting** | Check CORS in `.env` |
| **Mobile won't connect** | Use server IP not localhost: `http://<IP>:4000` |
| **Hot-reload broken** | Press Ctrl+C and restart dev server |

---

## 📊 Service Status

```bash
# Check if services running
netstat -ano | findstr :4000    # Backend
netstat -ano | findstr :5173    # Web App
netstat -ano | findstr :8081    # Expo
mongosh                         # MongoDB
```

---

## 🚢 Deployment

### Docker
```bash
docker build -t groovesync .
docker run -p 4000:4000 \
  -e MONGODB_URI="mongodb://..." \
  -e JWT_SECRET="..." \
  groovesync
```

### Vercel (Web)
```bash
vercel --prod
```

### Heroku (Backend)
```bash
git push heroku main
```

---

## 📚 Full Guides

| Guide | Purpose |
|-------|---------|
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Complete deployment guide (35+ sections) |
| [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) | Step-by-step checklist |
| [DEPLOYMENT_SUMMARY.md](./DEPLOYMENT_SUMMARY.md) | Deployment options & costs |
| [OPERATIONS.md](./OPERATIONS.md) | Running & monitoring services |

---

## 🔑 Important Files

```
Music/
├── server/
│   ├── .env              (CREATE: MONGODB_URI, JWT secrets)
│   ├── .env.example      (Template)
│   └── src/index.ts      (Express + Socket.io)
├── apps/web/
│   ├── vite.config.ts    (Build config)
│   └── src/App.tsx       (React router)
├── apps/mobile/
│   ├── app.json          (Expo config)
│   └── app/_layout.tsx   (Expo router)
└── packages/shared/
    └── src/             (Types, hooks, adapters)
```

---

## 🔐 Security Checklist

- [ ] `.env` NOT committed to Git
- [ ] JWT secrets 32+ characters
- [ ] MongoDB password set
- [ ] HTTPS enabled in production
- [ ] CORS configured for production domain
- [ ] Rate limiting enabled
- [ ] No secrets in logs

---

## 💡 Common Tasks

### Add New Environment Variable
```bash
cd server
# 1. Edit .env
# 2. Use in code: process.env.MY_VAR
```

### Change Database
```bash
# Update MONGODB_URI in server/.env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
```

### Enable Debug Logging
```bash
DEBUG=* pnpm dev
# or specific:
DEBUG=socket.io* pnpm dev
```

### Reset Database
```bash
mongosh
use groovesync
db.users.deleteMany({})
db.rooms.deleteMany({})
db.queue.deleteMany({})
db.playback.deleteMany({})
```

### Kill Process on Port
```bash
# Windows
netstat -ano | findstr :4000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :4000
kill -9 <PID>
```

---

## 📱 Multi-Device Sync Test

1. Open web: `http://localhost:5173`
2. Open mobile: Scan Expo QR
3. Open incognito tab of web
4. All login to same room (or different users)
5. One user is DJ
6. DJ plays YouTube video
7. **Verify:** All devices play at same time (<500ms difference)

---

## 🎯 URL Reference

| Service | URL |
|---------|-----|
| Web App | `http://localhost:5173` |
| Backend API | `http://localhost:4000` |
| API Health | `http://localhost:4000/health` |
| Build Preview | `http://localhost:4173` |
| Mobile | Expo Go (scan QR) |
| Production | TBD |

---

## ⏱️ Typical Timeline

| Phase | Time |
|-------|------|
| Setup & install | 5 min |
| Configure .env | 2 min |
| Start services | 1 min |
| Test login | 2 min |
| Test sync | 5 min |
| Debug if needed | 5-30 min |
| **Total** | **20 min** |

---

## 📞 Quick Help

```bash
# Get help
pnpm --help

# List workspaces
pnpm list -r --depth=0

# View scripts available
grep "\"scripts\"" package.json

# Check versions
node --version
npm --version
pnpm --version
mongosh --version
```

---

## 🚀 Ready?

```bash
# The one-command setup:
pnpm install && \
  echo "✅ Installed!" && \
  echo "👉 Next: Create server/.env with MongoDB URI" && \
  echo "👉 Then: Run in 3 terminals:" && \
  echo "   - Terminal 1: cd server && pnpm dev" && \
  echo "   - Terminal 2: cd apps/web && pnpm dev" && \
  echo "   - Terminal 3: cd apps/mobile && pnpm start"
```

---

**Bookmark this page for quick reference!**

Last Updated: June 17, 2026
