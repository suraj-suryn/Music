# GrooveSync Operations Guide

Complete guide for running, managing, and troubleshooting GrooveSync in production and development environments.

---

## 📋 Quick Commands

### Start Everything (Development)

#### Option 1: Sequential Start (3 Terminals)

**Terminal 1 - Backend:**
```bash
cd server
pnpm dev
```

**Terminal 2 - Web App:**
```bash
cd apps/web
pnpm dev
```

**Terminal 3 - Mobile App:**
```bash
cd apps/mobile
pnpm start
```

#### Option 2: Monorepo Build (All at once)
```bash
# Build all workspace projects
pnpm build

# Or run dev servers in one command (if configured in turbo.json)
pnpm dev --filter=server --filter=web --filter=mobile
```

---

## 🔧 Service Management

### Backend Server

**Start Development:**
```bash
cd server
pnpm dev          # Hot-reload enabled
```

**Start Production:**
```bash
cd server
pnpm start        # Compiled mode
NODE_ENV=production PORT=4000 node dist/index.js
```

**Health Check:**
```bash
curl http://localhost:4000/health
# Response: {"status":"ok"}
```

**Logs:**
```bash
# Real-time logs (stderr/stdout)
tail -f logs/server.log

# Error logs
tail -f logs/error.log
```

**Stop Server:**
```bash
# Press Ctrl+C in terminal
# Or kill process:
lsof -i :4000         # Find process ID
kill -9 <PID>         # Force kill
```

---

### Web Application

**Start Development:**
```bash
cd apps/web
pnpm dev            # Vite dev server, http://localhost:5173
```

**Build for Production:**
```bash
cd apps/web
pnpm build          # Generates dist/ folder
```

**Preview Production Build:**
```bash
cd apps/web
pnpm preview        # Test production build locally on port 4173
```

**Deploy to Vercel:**
```bash
npm install -g vercel
cd apps/web
vercel --prod
```

**Browser DevTools:**
- Open: `http://localhost:5173`
- DevTools: Press `F12` or `Ctrl+Shift+I`
- Network tab: Monitor API calls and WebSocket connections

---

### Mobile Application

**Start Expo Dev Server:**
```bash
cd apps/mobile
pnpm start
```

**Open in Expo Go:**
1. Download Expo Go app (iOS App Store or Google Play)
2. Scan QR code from terminal
3. App loads in ~10-30 seconds

**Build APK (Android):**
```bash
cd apps/mobile
pnpm run eas build --platform android
```

**Build IPA (iOS - requires Mac):**
```bash
cd apps/mobile
pnpm run eas build --platform ios
```

**Reset Expo Cache:**
```bash
cd apps/mobile
rm -rf node_modules/.cache
pnpm start -- --clear
```

---

## 📊 Monitoring Services

### Check All Services Running

```bash
# Windows
netstat -ano | findstr :4000
netstat -ano | findstr :5173
netstat -ano | findstr :8081

# macOS/Linux
lsof -i :4000
lsof -i :5173
lsof -i :8081
```

### Service Status Table

| Service | Port | URL | Status |
|---------|------|-----|--------|
| Backend | 4000 | `http://localhost:4000` | Check health endpoint |
| Web App | 5173 | `http://localhost:5173` | Browser loads page |
| Mobile | 8081 | Expo Go scan | Loads in app |

---

## 🗄️ Database Management

### MongoDB Local

**Start MongoDB Service (Windows):**
```bash
net start MongoDB
# Or
mongod --config "C:\Program Files\MongoDB\Server\5.0\mongod.cfg"
```

**Start MongoDB (macOS/Linux):**
```bash
brew services start mongodb-community
# Or
mongod
```

**Connect to Database:**
```bash
mongosh
# Or legacy:
mongo
```

**Useful Commands:**

```javascript
// Show all databases
show dbs

// Switch to groovesync database
use groovesync

// Show all collections
show collections

// Check number of documents
db.users.countDocuments()
db.rooms.countDocuments()
db.queue.countDocuments()
db.playback.countDocuments()

// Find all users
db.users.find().pretty()

// Find rooms with members
db.rooms.find({ 'members.userId': 'user-id-123' }).pretty()

// Delete user (cleanup)
db.users.deleteOne({ _id: ObjectId('...') })

// Clear all collections (reset database)
db.users.deleteMany({})
db.rooms.deleteMany({})
db.queue.deleteMany({})
db.playback.deleteMany({})
```

### MongoDB Atlas (Cloud)

**Connect to Atlas:**
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Click "Connect"
3. Choose "Connect with MongoDB Shell"
4. Copy connection string
5. Run: `mongosh "mongodb+srv://..."`

**Backup Atlas Data:**
```bash
# Automatic backups enabled in Atlas (free tier: manual trigger only)
# Or use mongodump
mongodump --uri "mongodb+srv://..." --out ./backup
```

**Restore from Backup:**
```bash
mongorestore --uri "mongodb+srv://..." ./backup
```

---

## 🔌 Socket.io Management

### Monitor Real-time Connections

**From Backend Console:**
```typescript
// Add to server/src/index.ts
io.on('connection', (socket) => {
  console.log(`✓ User connected: ${socket.id}`);
  console.log(`✓ Total users: ${io.engine.clientsCount}`);
  
  socket.on('disconnect', () => {
    console.log(`✗ User disconnected: ${socket.id}`);
  });
});
```

**Check Active Rooms:**
```javascript
// Query active playback sessions
db.playback.find({ isPlaying: true }).pretty()

// Get rooms with active members
db.rooms.find({ 'members': { $exists: true, $ne: [] } }).pretty()
```

### Socket.io Debugging

**Enable Debug Logging:**
```bash
DEBUG=* pnpm dev
# or
DEBUG=socket.io* pnpm dev
```

**Browser Console Monitor:**
```javascript
// In browser DevTools console
io().on('*', (event, ...args) => {
  console.log(`Socket event: ${event}`, args);
});
```

---

## 🐛 Troubleshooting Guide

### Issue: Port Already in Use

```bash
# Windows
netstat -ano | findstr :4000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :4000
kill -9 <PID>

# Or change port
PORT=5000 pnpm dev
```

### Issue: MongoDB Connection Failed

```bash
# Test connection
mongosh --eval "db.version()"

# If connection string wrong, check:
# 1. MONGODB_URI in server/.env
# 2. MongoDB service running: net start MongoDB
# 3. For Atlas: IP whitelist, credentials correct
```

### Issue: Socket.io Not Connecting

**Symptoms:** WebSocket connection fails, fallback to polling

**Fixes:**
```bash
# 1. Verify server running
curl http://localhost:4000/health

# 2. Check CORS configuration
# server/src/index.ts should have:
# cors({ origin: process.env.CLIENT_URL })

# 3. Check browser console for errors
# DevTools > Console tab

# 4. Disable CORS (development only):
io.engine.cors = { origin: '*' }
```

### Issue: Hot-reload Not Working

```bash
# Restart dev server
# Press Ctrl+C and run again

# Clear cache
rm -rf node_modules/.vite
pnpm dev

# Check file permissions
# Ensure write access to project directory
```

### Issue: Mobile App Won't Connect

```bash
# 1. Ensure same network
# Laptop and phone on same WiFi

# 2. Get server IP
ipconfig getifaddr en0        # macOS
ipconfig                       # Windows (look for IPv4)
ifconfig                       # Linux

# 3. Update mobile app to use server IP
# In apps/mobile/app.json or code:
export const SERVER_URL = 'http://<YOUR_IP>:4000'

# 4. Test connection
curl http://<YOUR_IP>:4000/health
```

### Issue: High CPU/Memory Usage

```bash
# Check Node.js processes
ps aux | grep node

# Memory profiling
node --max-old-space-size=4096 dist/index.js

# CPU profiling (advanced)
node --prof dist/index.js
node --prof-process isolate-*.log > profile.txt
```

---

## 📈 Performance Tuning

### Backend Optimization

```typescript
// Compression
const compression = require('compression');
app.use(compression());

// Rate limiting
const rateLimit = require('express-rate-limit');
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
}));

// Connection pooling (MongoDB)
// Mongoose handles automatically, but can tune:
// MONGODB_POOL_SIZE=10
```

### Database Optimization

```javascript
// Create indexes
db.users.createIndex({ email: 1 }, { unique: true })
db.rooms.createIndex({ createdBy: 1 })
db.queue.createIndex({ roomId: 1 })
db.playback.createIndex({ roomId: 1 })

// Check slow queries
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().sort({ ts: -1 }).limit(5).pretty()
```

### Web App Optimization

```bash
# Build analysis
cd apps/web
pnpm build
npx vite-bundle-visualizer

# Tree-shake unused code
# Already enabled in tsconfig.json (ES modules)
```

---

## 🔄 Graceful Shutdown

### Backend Graceful Shutdown

```typescript
// Add to server/src/index.ts
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  
  server.close(() => {
    console.log('HTTP server closed');
    mongoose.connection.close(false, () => {
      console.log('MongoDB connection closed');
      process.exit(0);
    });
  });
  
  // Force shutdown after 30 seconds
  setTimeout(() => {
    console.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 30 * 1000);
});
```

### Stop All Services

```bash
# Kill all Node processes
pkill -f "node"

# Or specific port
lsof -i :4000 | grep -v COMMAND | awk '{print $2}' | xargs kill -9
```

---

## 📊 Logging & Debugging

### Enable Debug Output

```bash
# All modules
DEBUG=* pnpm dev

# Specific modules
DEBUG=socket.io*,mongoose* pnpm dev

# File logging (install winston)
pnpm add winston
```

### View Logs

```bash
# Real-time
tail -f logs/app.log

# Last 100 lines
tail -100 logs/app.log

# Search for errors
grep ERROR logs/app.log

# Timestamp search
grep "2026-06-17" logs/app.log
```

---

## 🔐 Security Checks

### Before Production

```bash
# Check for vulnerabilities
pnpm audit

# Update packages (carefully)
pnpm update

# Check secrets not in code
grep -r "password\|secret\|key" --include="*.ts" src/

# Verify .env not in git
cat .gitignore | grep .env
```

### SSL/TLS Certificate

```bash
# Generate self-signed (development only)
openssl req -x509 -newkey rsa:4096 -nodes -out cert.pem -keyout key.pem -days 365

# Let's Encrypt (production)
certbot certonly --standalone -d yourdomain.com
```

---

## 💾 Backup & Recovery

### Database Backup

```bash
# MongoDB local
mongodump --out ./backups/$(date +%Y%m%d_%H%M%S)

# MongoDB Atlas (automatic)
# Atlas > Backups > Restore to new cluster

# Backup script
#!/bin/bash
BACKUP_DIR="./backups/$(date +%Y%m%d)"
mkdir -p $BACKUP_DIR
mongodump --out $BACKUP_DIR
tar -czf $BACKUP_DIR.tar.gz $BACKUP_DIR
rm -rf $BACKUP_DIR
```

### Database Restore

```bash
# From local dump
mongorestore ./backup-directory

# From Archive
tar -xzf backup.tar.gz
mongorestore ./backup-directory
```

---

## 📱 Testing Multi-Device

### Test Sync Across Devices

**Setup:**
1. Web app: `http://localhost:5173`
2. Mobile: Scan Expo QR
3. Incognito tab: Same as #1

**Test Steps:**
1. All login as same user (or different users in same room)
2. One user becomes DJ
3. DJ adds YouTube video
4. DJ clicks Play
5. **Expected:** All devices play at same time (within 500ms)

**Verify Sync:**
```bash
# Check server logs for PLAY event
# Should see: "PLAY_REQUESTED at <timestamp>"

# Check client clock sync
# Browser console: calibrateClock() result
```

---

## 🚀 Deployment Commands

### Docker Deployment

```bash
# Build
docker build -t groovesync .

# Run
docker run -d \
  -p 4000:4000 \
  -e MONGODB_URI="mongodb://..." \
  -e JWT_SECRET="..." \
  --name groovesync \
  groovesync

# Check logs
docker logs -f groovesync

# Stop
docker stop groovesync
```

### Kubernetes

```bash
# Deploy
kubectl apply -f k8s/deployment.yaml

# Check status
kubectl get pods
kubectl logs -f <pod-name>

# Scale
kubectl scale deployment groovesync --replicas=3

# Rollback
kubectl rollout undo deployment/groovesync
```

---

## 📞 Support Commands

### Gather Diagnostics

```bash
# System info
uname -a
node --version
npm --version
pnpm --version

# MongoDB info
mongosh --eval "db.version()"
db.adminCommand('serverStatus')

# Network info
netstat -ano | findstr :4000
netstat -ano | findstr :5173

# Process info
ps aux | grep node
ps aux | grep mongod
```

### Create Issue Report

When opening a GitHub issue, include:

```markdown
## Environment
- Node.js: [version]
- pnpm: [version]
- MongoDB: [version]
- OS: [Windows/macOS/Linux]

## Error
```
[Paste error message]
```

## Steps to Reproduce
1. ...
2. ...
3. ...

## Expected Behavior
...

## Actual Behavior
...

## Logs
```
[Paste relevant logs]
```
```

---

**Last Updated:** June 17, 2026  
**Version:** 1.0.0
