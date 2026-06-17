# GrooveSync Deployment Guide

Complete step-by-step guide to deploy the GrooveSync synchronized music listening application across development, staging, and production environments.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Configuration](#database-configuration)
4. [Backend Deployment](#backend-deployment)
5. [Web App Deployment](#web-app-deployment)
6. [Mobile App Deployment](#mobile-app-deployment)
7. [Testing the Deployment](#testing-the-deployment)
8. [Production Deployment](#production-deployment)
9. [Monitoring & Logs](#monitoring--logs)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### System Requirements

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **pnpm**: v11.7.0 or higher (installed globally)
- **MongoDB**: v5.0+ (local or Atlas)
- **Git**: v2.30.0 or higher

### Install Prerequisites

```bash
# Install Node.js (Windows - using choco or from nodejs.org)
choco install nodejs

# Install pnpm globally
npm install -g pnpm@11.7.0

# Verify installations
node --version    # v18.x.x
npm --version     # v9.x.x
pnpm --version    # v11.7.0
```

### For Mobile Testing

- **Expo Go** app (iOS App Store or Google Play Store)
- **Expo CLI**: `npm install -g expo-cli@latest`

### For Production Deployment

- **Docker**: For containerized deployments
- **AWS S3**: For MP3 uploads (optional)
- **Azure App Service** or **AWS EC2/ECS**: For hosting

---

## Environment Setup

### 1. Clone and Install Dependencies

```bash
cd "C:\Users\u734719\OneDrive - Finastra\Self_Task\Git project\Music"

# Install all workspace dependencies
pnpm install
```

**Expected Output:**
```
Progress: resolved 1207, reused 1143, downloaded 6, added 977, done
Done in 3m 6.2s using pnpm v11.7.0
```

### 2. Directory Structure Verification

```
Music/
├── server/                 # Express + Socket.io backend
├── apps/
│   ├── web/               # React + Vite web app
│   └── mobile/            # Expo React Native app
├── packages/
│   └── shared/            # Shared types, hooks, adapters
├── pnpm-workspace.yaml
├── turbo.json
└── package.json
```

---

## Database Configuration

### Option 1: MongoDB Local Setup (Development)

#### Windows Installation

```bash
# Download MongoDB Community Edition
# Visit: https://www.mongodb.com/try/download/community

# Or use Chocolatey
choco install mongodb-community

# Start MongoDB service
net start MongoDB

# Verify connection
mongosh --eval "db.version()"
```

#### Connection String

```
mongodb://localhost:27017/groovesync
```

### Option 2: MongoDB Atlas (Recommended for Production)

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create free account
3. Create cluster (M0 free tier is sufficient for testing)
4. Get connection string:

```
mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/groovesync?retryWrites=true&w=majority
```

5. Add IP to whitelist (or allow all for development)

### Database Schema Auto-Creation

Mongoose will automatically create collections and indexes on first connection. No manual schema setup needed.

---

## Backend Deployment

### 1. Configure Backend Environment

Create `server/.env`:

```bash
cd server
copy .env.example .env
```

Edit `server/.env`:

```env
# Server Configuration
NODE_ENV=development
PORT=4000
CLIENT_URL=http://localhost:5173

# Database
MONGODB_URI=mongodb://localhost:27017/groovesync

# Authentication
JWT_SECRET=your-super-secret-jwt-key-32-chars-min-1a2b3c4d5e6f7g8h9i0j
JWT_REFRESH_SECRET=different-refresh-secret-key-32-chars-min-9z8y7x6w5v4u3t2s1r0

# Optional: AWS S3 for MP3 uploads
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_BUCKET_NAME=groovesync-uploads

# Logging (optional)
LOG_LEVEL=debug
```

**Generate Secure Secrets:**

```bash
# On Windows PowerShell
[System.Convert]::ToBase64String([System.Security.Cryptography.RNGCryptoServiceProvider]::new().GetBytes(32)) | ForEach-Object {$_ -replace '[^a-zA-Z0-9]', ''} | Select-Object -First 32
```

### 2. Start Backend Server

```bash
cd server
pnpm dev
```

**Expected Output:**
```
GrooveSync server running on http://localhost:4000
MongoDB connected to mongodb://localhost:27017/groovesync
Socket.io listening on port 4000
Press Ctrl+C to stop
```

**Verify API Health:**

```bash
curl http://localhost:4000/health
# Response: {"status":"ok"}
```

---

## Web App Deployment

### 1. Development

```bash
cd apps/web
pnpm dev
```

**Access at:** `http://localhost:5173`

### 2. Build for Production

```bash
cd apps/web
pnpm build
```

**Output:**
```
dist/
├── index.html
├── assets/
│   ├── main.xxxxx.js
│   ├── vendor.xxxxx.js
│   └── styles.xxxxx.css
└── manifest.json
```

### 3. Local Production Test

```bash
cd apps/web
pnpm preview
```

**Access at:** `http://localhost:4173`

### 4. Deploy to Static Hosting

#### Option A: Vercel (Recommended)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
cd apps/web
vercel --prod
```

#### Option B: Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
cd apps/web
netlify deploy --prod --dir=dist
```

#### Option C: AWS S3 + CloudFront

```bash
# Build
cd apps/web
pnpm build

# Upload to S3
aws s3 sync dist/ s3://your-bucket-name --delete

# CloudFront will serve from distribution
```

#### Option D: Azure Static Web Apps

```bash
# Via Azure Portal
# 1. Create Static Web App resource
# 2. Connect GitHub repo
# 3. Build path: apps/web
# 4. Output location: dist
```

---

## Mobile App Deployment

### 1. Development Testing

```bash
cd apps/mobile
pnpm start
```

**Scan QR code with Expo Go app** on iOS or Android.

### 2. Build for iOS (Requires Mac)

```bash
cd apps/mobile
eas build --platform ios
```

**Prerequisites:**
- Apple Developer Account
- EAS CLI: `npm install -g eas-cli`

### 3. Build for Android

```bash
cd apps/mobile
eas build --platform android
```

**Prerequisites:**
- Google Play Developer Account ($25 one-time)
- EAS account (free tier available)

### 4. Create APK for Testing (Android)

```bash
cd apps/mobile
eas build --platform android --local
```

### 5. Publish via Expo

```bash
cd apps/mobile
eas publish
```

This creates an update channel that Expo Go can pull from.

### 6. Production App Store Submission

#### For Apple App Store:

1. Configure `app.json`:
```json
{
  "expo": {
    "ios": {
      "bundleIdentifier": "com.groovesync.app",
      "buildNumber": "1.0.0"
    }
  }
}
```

2. Build and submit:
```bash
eas build --platform ios
eas submit --platform ios
```

#### For Google Play Store:

1. Configure `app.json`:
```json
{
  "expo": {
    "android": {
      "package": "com.groovesync.app",
      "versionCode": 1
    }
  }
}
```

2. Build and submit:
```bash
eas build --platform android
eas submit --platform android
```

---

## Testing the Deployment

### 1. Health Check

```bash
# Backend health
curl http://localhost:4000/health

# Web app loads (opens in browser)
curl http://localhost:5173
```

### 2. Authentication Flow

1. Open web app at `http://localhost:5173`
2. Click "Register"
3. Create account:
   - Email: `test@example.com`
   - Username: `testuser`
   - Password: `password123`
4. Click "Login"
5. Verify login successful (redirects to dashboard)

### 3. Room Creation & Invite

1. On dashboard, click "Create Room"
2. Enter room name: "Test Room"
3. Click "Create"
4. Click "Copy Invite Link"
5. Open invite link in **new incognito tab**
6. Register new user
7. Verify added to room automatically

### 4. Playback Sync Test

1. Open room in **2+ browser tabs** (or mobile + web)
2. Add YouTube track: `https://youtube.com/watch?v=dQw4w9WgXcQ`
3. One user clicks "Play" (DJ)
4. Verify both clients play at same time (within 500ms)
5. Test "Pause" and "Skip"
6. Throttle network (DevTools > Network > Slow 3G)
7. Verify sync correction when network recovers

### 5. Multi-Device Sync

1. **Web app**: `http://localhost:5173` (login as User A)
2. **Mobile app**: Scan QR from `pnpm start` (login as User A)
3. One user is DJ (User B)
4. DJ plays track
5. Verify both devices hear synchronized audio

---

## Production Deployment

### Checklist

- [ ] Environment variables configured (.env for server)
- [ ] MongoDB Atlas cluster created and IP whitelisted
- [ ] JWT secrets generated and stored securely
- [ ] S3 bucket created (if using MP3 uploads)
- [ ] SSL/TLS certificate obtained
- [ ] Domain name configured
- [ ] All tests passing
- [ ] Logging configured
- [ ] Monitoring alerts set up
- [ ] Rate limiting enabled
- [ ] CORS configured for production domain

### Docker Deployment

Create `Dockerfile` in project root:

```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build

FROM node:18-alpine
WORKDIR /app
RUN npm install -g pnpm
COPY --from=builder /app .
EXPOSE 4000
CMD ["pnpm", "-F", "server", "start"]
```

Build and run:

```bash
docker build -t groovesync:latest .
docker run -p 4000:4000 \
  -e MONGODB_URI="mongodb+srv://user:pass@cluster.mongodb.net/groovesync" \
  -e JWT_SECRET="your-secret-key" \
  -e JWT_REFRESH_SECRET="your-refresh-secret" \
  groovesync:latest
```

### Kubernetes Deployment

Create `k8s/deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: groovesync-server
spec:
  replicas: 2
  selector:
    matchLabels:
      app: groovesync
  template:
    metadata:
      labels:
        app: groovesync
    spec:
      containers:
      - name: server
        image: groovesync:latest
        ports:
        - containerPort: 4000
        env:
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: groovesync-secrets
              key: mongodb-uri
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: groovesync-secrets
              key: jwt-secret
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
```

Deploy:

```bash
kubectl apply -f k8s/deployment.yaml
kubectl expose deployment groovesync-server --type=LoadBalancer --port=80 --target-port=4000
```

---

## Monitoring & Logs

### Backend Logging

Server logs all events to console. For production, integrate with:

**Winston Logger Setup:**

```bash
cd server
pnpm add winston
```

Update `server/src/index.ts` to use Winston for structured logging.

### Socket.io Event Logging

Monitor real-time events:

```bash
# In production, use:
# - Sentry for error tracking
# - DataDog for distributed tracing
# - New Relic for APM
```

### Performance Monitoring

**Metrics to track:**

- API response time (p50, p95, p99)
- Socket.io message latency
- Database query time
- Memory usage (Node.js)
- CPU usage
- Network I/O

### Example New Relic Integration:

```bash
npm install newrelic
```

Add to `server/src/index.ts` (first line):

```typescript
require('newrelic');
```

---

## Troubleshooting

### Common Issues

#### 1. MongoDB Connection Fails

```bash
# Check if MongoDB is running
mongosh --eval "db.version()"

# If on Windows
net start MongoDB

# Check connection string
# mongodb://localhost:27017/groovesync (local)
# mongodb+srv://user:pass@cluster.mongodb.net/groovesync (Atlas)
```

**Fix:**
- Verify MongoDB is running
- Check connection string in `.env`
- Whitelist IP in MongoDB Atlas (if using cloud)

#### 2. Socket.io Events Not Syncing

```bash
# Check Socket.io connection
# Browser DevTools > Network > WS (WebSocket)
# Should see socket.io event messages
```

**Fix:**
- Verify server running on port 4000
- Check firewall/network settings
- Ensure client connecting to correct server URL

#### 3. Port Already in Use

```bash
# Find process using port
netstat -ano | findstr :4000

# Kill process (Windows)
taskkill /PID <PID> /F

# Or use different port
PORT=5000 pnpm dev
```

#### 4. CORS Errors

**Error:** `Access to XMLHttpRequest blocked by CORS`

**Fix:** Update `server/src/index.ts`:

```typescript
const cors = require('cors');
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
```

#### 5. JWT Token Expired

**Error:** `401 Unauthorized`

**Fix:** 
- User needs to login again
- Or refresh token should be in httpOnly cookie
- Check `JWT_SECRET` and `JWT_REFRESH_SECRET` match in `.env`

#### 6. Mobile App Doesn't Connect

```bash
# Ensure same network
# Get server IP
ipconfig getifaddr en0  # macOS
ipconfig  # Windows - look for IPv4 Address

# Update mobile app to point to <SERVER_IP>:4000
```

#### 7. MP3 Upload Fails

**Error:** `S3 bucket not configured`

**Fix:**
- AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY in `.env`
- Or uploads fall back gracefully with error message

#### 8. Sync Drift / Audio Out of Sync

**Cause:** Network latency or clock skew

**Fix:**
- Clock sync calibration runs every 30s
- Drift correction threshold: 300ms soft, 1500ms hard
- Check network latency: DevTools > Network
- Try throttling to simulate real conditions

### Debug Mode

Enable debug logging:

```bash
# Backend
DEBUG=* pnpm dev

# Frontend
VITE_DEBUG=true pnpm dev
```

### Getting Help

1. Check [GitHub Issues](https://github.com/yourusername/groovesync/issues)
2. Review error logs: `tail -f server/logs/error.log`
3. Check Socket.io namespace: `io.of('/').adapter`
4. Verify database: `mongosh groovesync > db.collections()`

---

## Performance Tuning

### Backend Optimization

```typescript
// Enable compression
const compression = require('compression');
app.use(compression());

// Redis for session/cache (optional)
const redis = require('redis');
const client = redis.createClient(process.env.REDIS_URL);
```

### Socket.io Optimization

```typescript
io.engine.maxHttpBufferSize = 1e6; // 1 MB
io.engine.compress = true;
io.engine.wsEngine = 'ws'; // Use ws instead of http-polling
```

### Database Optimization

```typescript
// Add indexes in MongoDB
db.playback.createIndex({ roomId: 1 });
db.queue.createIndex({ roomId: 1 });
db.rooms.createIndex({ createdBy: 1 });
db.users.createIndex({ email: 1 }, { unique: true });
```

---

## Security Best Practices

### 1. Enable HTTPS

```bash
# Use Let's Encrypt for free SSL
certbot certonly --standalone -d yourdomain.com
```

### 2. Environment Secrets

- Store `JWT_SECRET`, `JWT_REFRESH_SECRET` in secure vault
- Use AWS Secrets Manager or Azure Key Vault
- Never commit `.env` to Git

### 3. Rate Limiting

```bash
pnpm add express-rate-limit
```

```typescript
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);
```

### 4. Input Validation

- All routes use Zod validation
- Socket events should validate payloads
- Sanitize user input

### 5. CORS Configuration

```typescript
// Production CORS
app.use(cors({
  origin: ['https://yourdomain.com', 'https://app.yourdomain.com'],
  credentials: true,
  maxAge: 86400 // 24 hours
}));
```

---

## Scaling for Production

### Horizontal Scaling (Multiple Instances)

1. **Redis Adapter** for Socket.io:

```bash
pnpm add @socket.io/redis-adapter redis
```

```typescript
const { createAdapter } = require('@socket.io/redis-adapter');
const redis = require('redis');

const pubClient = redis.createClient();
const subClient = pubClient.duplicate();

io.adapter(createAdapter(pubClient, subClient));
```

2. **Load Balancer** (nginx, HAProxy, or AWS ELB)

3. **Database Replication** (MongoDB Replica Set)

### Caching Strategy

- Cache room list (Redis, 5min TTL)
- Cache user profiles (Redis, 10min TTL)
- Cache playback state (in-memory, broadcast via Socket.io)

### Database Indexing

```javascript
// Essential indexes for performance
db.playback.createIndex({ roomId: 1 });
db.queue.createIndex({ roomId: 1, addedAt: -1 });
db.rooms.createIndex({ createdBy: 1 });
db.rooms.createIndex({ 'members.userId': 1 });
db.users.createIndex({ email: 1 }, { unique: true });
```

---

## Rollback Procedure

If deployment fails:

```bash
# Using Git
git revert <commit-hash>
git push origin main

# Using Docker
docker run -p 4000:4000 groovesync:v1.0.0  # Previous stable version

# Using Kubernetes
kubectl rollout undo deployment/groovesync-server
kubectl rollout status deployment/groovesync-server
```

---

## Support & Maintenance

### Regular Tasks

- [ ] Monitor error logs daily
- [ ] Check database size weekly
- [ ] Review performance metrics weekly
- [ ] Update dependencies monthly
- [ ] Run security audits quarterly
- [ ] Backup database daily

### Maintenance Window

```bash
# Graceful shutdown
# 1. Stop accepting new connections
# 2. Wait for existing sockets to close (configurable timeout)
# 3. Close database connections
# 4. Exit process
```

---

**Deployment Guide Version:** 1.0.0  
**Last Updated:** June 17, 2026  
**Maintainer:** GrooveSync Team
