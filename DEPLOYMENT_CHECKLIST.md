# 🚀 GrooveSync Quick Deployment Checklist

## Pre-Deployment (Local Development)

### Setup Phase
- [ ] Node.js 18+ installed (`node --version`)
- [ ] pnpm 11.7+ installed (`pnpm --version`)
- [ ] Project cloned and ready
- [ ] All dependencies installed (`pnpm install`)
- [ ] No build errors (`pnpm build`)

### Database Phase
- [ ] MongoDB running (local or Atlas)
- [ ] Connection string verified
- [ ] Test database connection (`mongosh <connection-string>`)

### Environment Configuration
- [ ] `server/.env` created with:
  - `NODE_ENV=development`
  - `MONGODB_URI=<your-connection>`
  - `JWT_SECRET=<32-char-secret>`
  - `JWT_REFRESH_SECRET=<32-char-secret>`
  - `PORT=4000`
  - `CLIENT_URL=http://localhost:5173`
- [ ] All required env vars set (no blanks)

---

## Local Testing (All 3 Processes)

### Terminal 1: Backend
```bash
cd server && pnpm dev
```
- [ ] Server starts on port 4000
- [ ] MongoDB connection successful
- [ ] Health check passes: `curl http://localhost:4000/health`

### Terminal 2: Web App
```bash
cd apps/web && pnpm dev
```
- [ ] Vite dev server on port 5173
- [ ] No build errors
- [ ] Page loads in browser

### Terminal 3: Mobile App
```bash
cd apps/mobile && pnpm start
```
- [ ] Expo dev server running
- [ ] QR code generated
- [ ] Can scan with Expo Go

### Full Integration Tests
- [ ] Register new user (web)
- [ ] Login with credentials (web)
- [ ] Create room
- [ ] Copy invite link
- [ ] Join room in new tab/incognito
- [ ] Add YouTube track
- [ ] Play track (DJ)
- [ ] Verify sync across tabs (<500ms)
- [ ] Test pause, skip, seek
- [ ] Test throttled network (DevTools)

---

## Build for Deployment

### Backend
```bash
cd server
pnpm build  # If using TypeScript compilation
```
- [ ] No errors
- [ ] Output generated

### Web App
```bash
cd apps/web
pnpm build
```
- [ ] No errors
- [ ] `dist/` folder created
- [ ] Size reasonable (<3MB gzipped)
- [ ] Test: `pnpm preview`

### Mobile App
```bash
cd apps/mobile
eas build --platform android
eas build --platform ios  # (Mac only)
```
- [ ] Build complete
- [ ] APK/IPA generated

---

## Production Deployment

### Choose Deployment Platform

**Backend Options:**
- [ ] Docker + AWS ECS
- [ ] AWS EC2 + systemd
- [ ] Heroku (`git push heroku main`)
- [ ] Azure App Service
- [ ] DigitalOcean App Platform

**Web App Options:**
- [ ] Vercel (recommended)
- [ ] Netlify
- [ ] AWS S3 + CloudFront
- [ ] Azure Static Web Apps
- [ ] GitHub Pages

**Mobile Options:**
- [ ] Apple App Store
- [ ] Google Play Store
- [ ] Expo Update channel

### Pre-Deployment Checklist

**Security:**
- [ ] JWT secrets rotated and secured
- [ ] No secrets in `.env.example`
- [ ] CORS configured for production domain
- [ ] HTTPS enabled
- [ ] Rate limiting enabled
- [ ] Input validation on all endpoints

**Performance:**
- [ ] Database indexes created
- [ ] Redis/cache configured (optional)
- [ ] Compression enabled
- [ ] Static assets optimized
- [ ] CDN configured (optional)

**Monitoring:**
- [ ] Error tracking (Sentry, Rollbar)
- [ ] Performance monitoring (New Relic, DataDog)
- [ ] Logging configured
- [ ] Alerts configured
- [ ] Database backups enabled

---

## Deployment Commands

### Docker Deployment
```bash
# Build image
docker build -t groovesync:latest .

# Run container
docker run -d -p 4000:4000 \
  -e MONGODB_URI="mongodb+srv://..." \
  -e JWT_SECRET="..." \
  -e JWT_REFRESH_SECRET="..." \
  groovesync:latest
```
- [ ] Container running
- [ ] Health check passes
- [ ] Logs clean

### Kubernetes Deployment
```bash
# Apply manifests
kubectl apply -f k8s/

# Verify deployment
kubectl get pods
kubectl logs deployment/groovesync-server
```
- [ ] Pods running
- [ ] Service accessible
- [ ] No errors in logs

### Web App Deployment (Vercel Example)
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy from web app directory
cd apps/web
vercel --prod
```
- [ ] Build completes
- [ ] Deployed to production URL
- [ ] Test at public URL

---

## Post-Deployment Verification

### Health Checks
```bash
# Backend
curl https://api.yourdomain.com/health
# Should return: {"status":"ok"}

# Web App
curl https://yourdomain.com
# Should return: HTML page

# Mobile
Launch app from store or Expo
```
- [ ] All endpoints responding
- [ ] Status codes correct
- [ ] No errors in logs

### Smoke Tests
- [ ] Register new user
- [ ] Login
- [ ] Create room
- [ ] Join room
- [ ] Add track
- [ ] Play track
- [ ] Sync works (2+ devices)
- [ ] Mobile app connects

### Performance Validation
- [ ] Backend response time <200ms
- [ ] Web app loads <3s
- [ ] Mobile app connects <2s
- [ ] Sync drift <500ms

---

## Rollback Plan

### If Deployment Fails

**Docker:**
```bash
docker run -p 4000:4000 groovesync:v1.0.0  # Previous version
```
- [ ] Revert to known-good version
- [ ] Verify services come up
- [ ] Run smoke tests

**Git/CI-CD:**
```bash
git revert <commit-hash>
git push origin main
```
- [ ] CI/CD triggers
- [ ] Tests pass
- [ ] Deployment completes

**Kubernetes:**
```bash
kubectl rollout undo deployment/groovesync-server
kubectl rollout status deployment/groovesync-server
```
- [ ] Rollout completes
- [ ] Pods ready
- [ ] Service healthy

---

## Maintenance Tasks (Post-Deployment)

### Daily
- [ ] Check error logs
- [ ] Monitor uptime/alerts
- [ ] Review user feedback

### Weekly
- [ ] Database size check
- [ ] Performance metrics review
- [ ] Dependency security scan (`pnpm audit`)

### Monthly
- [ ] Update dependencies (`pnpm update`)
- [ ] Review and apply patches
- [ ] Performance optimization review

### Quarterly
- [ ] Security audit
- [ ] Load testing
- [ ] Disaster recovery drill
- [ ] Database optimization

---

## Quick Reference URLs

| Service | URL | Purpose |
|---------|-----|---------|
| Backend API | `http://localhost:4000` | REST API & Socket.io |
| Web App Dev | `http://localhost:5173` | Development server |
| Web App Build Test | `http://localhost:4173` | Production build preview |
| Mobile Dev | Expo QR | Development app |
| MongoDB Local | `mongodb://localhost:27017` | Local database |
| MongoDB Atlas | `mongodb+srv://...` | Cloud database |

---

## Emergency Contacts & Resources

- **MongoDB Docs**: https://docs.mongodb.com/
- **Socket.io Docs**: https://socket.io/docs/
- **Expo Docs**: https://docs.expo.dev/
- **GitHub Issues**: https://github.com/yourrepo/issues

---

## Sign-Off

- [ ] All checklist items verified
- [ ] All tests passing
- [ ] Deployment successful
- [ ] Monitoring active
- [ ] Team notified

**Deployed by:** ___________________  
**Date:** ___________________  
**Environment:** [ ] Development [ ] Staging [ ] Production
