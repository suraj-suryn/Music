# GrooveSync Deployment Guide - Step-by-Step with Screenshots

**Version:** 1.0.0  
**Date:** June 17, 2026  
**Project:** GrooveSync - Synchronized Music Listening Platform

---

## 📖 How to Convert This to PDF

### Option 1: VS Code → PDF
1. Open `DEPLOYMENT_STEPS.md` in VS Code
2. Press `Ctrl+Shift+P` → Search "Markdown: Export to PDF"
3. Select and save as PDF

### Option 2: Online Converter
1. Copy content from this file
2. Go to https://markdown-to-pdf.com
3. Paste and generate PDF
4. Download

### Option 3: Pandoc (Advanced)
```bash
# Install Pandoc from https://pandoc.org/installing.html
pandoc DEPLOYMENT_STEPS.md -o DEPLOYMENT_STEPS.pdf
```

### Option 4: Print to PDF (Universal)
1. Open file in browser or editor
2. Press `Ctrl+P` to print
3. Select "Print to PDF"
4. Save

---

## 🚀 STEP 1: Prerequisites Verification

### What You Need
- Node.js 18+
- MongoDB 5.0+
- Git
- Terminal/PowerShell
- Text Editor (VS Code recommended)

### Execute These Commands

**Step 1.1: Check Node.js**
```bash
node --version
# Expected Output: v18.0.0 or higher
# Example: v18.19.0
```

**Screenshot:** Terminal showing `v18.19.0`

---

**Step 1.2: Check npm**
```bash
npm --version
# Expected Output: v9.0.0 or higher
# Example: v9.8.1
```

**Step 1.3: Check pnpm**
```bash
pnpm --version
# Expected Output: v11.7.0
# If not installed:
npm install -g pnpm@11.7.0
```

**Step 1.4: Check MongoDB**
```bash
mongosh --version
# Expected Output: 2.x.x or higher
# If not installed, download from https://www.mongodb.com/try/download/community
```

✅ **All prerequisites verified? Move to Step 2**

---

## 📁 STEP 2: Project Setup

### Step 2.1: Navigate to Project Directory

```bash
cd "C:\Users\u734719\OneDrive - Finastra\Self_Task\Git project\Music"
```

**Screenshot:** Terminal showing the Music directory

---

### Step 2.2: Verify Project Structure

```bash
dir
# Expected Output:
# Directory of C:\Users\u734719\OneDrive - Finastra\Self_Task\Git project\Music
# 
# apps/
# packages/
# server/
# pnpm-workspace.yaml
# turbo.json
# package.json
```

### Step 2.3: Install All Dependencies

```bash
pnpm install
```

**Expected Output:**
```
Progress: resolved 1207, reused 1143, added 977, done
Done in 3m 6.2s using pnpm v11.7.0
```

⏱️ **Takes about 3-5 minutes**

---

## 🗄️ STEP 3: Database Configuration

### Step 3.1: Start MongoDB Service (Windows)

```bash
# Open Administrator PowerShell and run:
net start MongoDB

# Expected Output:
# The MongoDB Service service is starting.
# The MongoDB Service service was started successfully.
```

**Screenshot:** PowerShell showing MongoDB started

---

### Step 3.2: Verify MongoDB Connection

```bash
mongosh
# Should open MongoDB shell
# Type: exit
# Press: Enter
```

**Screenshot:** MongoDB shell connection

---

### Step 3.3: Create Database (Automatic)

Mongoose will automatically create the `groovesync` database when the server starts.

✅ **Database ready? Move to Step 4**

---

## ⚙️ STEP 4: Environment Configuration

### Step 4.1: Navigate to Server Directory

```bash
cd server
```

### Step 4.2: Create .env File

```bash
# Copy the example file
copy .env.example .env

# Or create manually:
# Right-click > New > Text File > Rename to ".env"
```

### Step 4.3: Edit .env File

Open `server/.env` in VS Code or text editor and add:

```env
# ========== SERVER ==========
NODE_ENV=development
PORT=4000
CLIENT_URL=http://localhost:5173

# ========== DATABASE ==========
MONGODB_URI=mongodb://localhost:27017/groovesync

# ========== AUTHENTICATION ==========
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=abcd1234efgh5678ijkl9012mnop3456qrst
JWT_REFRESH_SECRET=zyxw9876tsrq5432ponm1098lkji6543hgfe

# ========== CORS ==========
CORS_ORIGIN=http://localhost:5173,http://localhost:3000
```

**Screenshot:** .env file open in VS Code

### Step 4.4: Generate Secure Secrets (Recommended)

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and paste as `JWT_SECRET` in .env

Repeat for `JWT_REFRESH_SECRET`

✅ **.env configured? Move to Step 5**

---

## 🔥 STEP 5: Start Backend Server

### Step 5.1: Open First Terminal

**In VS Code:**
1. Press `Ctrl + ~` (backtick key)
2. Terminal appears at bottom

**Or open separate PowerShell window**

### Step 5.2: Navigate to Server

```bash
cd server
```

**Screenshot:** Terminal in server directory

---

### Step 5.3: Start Dev Server

```bash
pnpm dev
```

**Expected Output:**
```
GrooveSync server running on http://localhost:4000
MongoDB connected to mongodb://localhost:27017/groovesync
Socket.io listening on port 4000
Press Ctrl+C to stop
```

**Screenshot:** Terminal showing "GrooveSync server running"

---

### Step 5.4: Verify Health Endpoint (In New PowerShell)

```bash
curl http://localhost:4000/health
# Or in PowerShell:
Invoke-WebRequest http://localhost:4000/health

# Expected Response:
# {"status":"ok"}
```

**Screenshot:** Terminal showing `{"status":"ok"}`

✅ **Backend running? Move to Step 6**

---

## 🎨 STEP 6: Start Web Application

### Step 6.1: Open Second Terminal

In VS Code: `Ctrl + Shift + ~` to open new terminal

### Step 6.2: Navigate to Web App

```bash
cd apps/web
# Or from project root:
cd apps\web
```

### Step 6.3: Start Vite Dev Server

```bash
pnpm dev
```

**Expected Output:**
```
  VITE v5.3.1  ready in 234 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h + enter to show help
```

**Screenshot:** Terminal showing Vite running on port 5173

---

### Step 6.4: Open in Browser

1. Click link: `http://localhost:5173/`
2. Or press `Ctrl+Click` on the URL
3. Or manually type in browser address bar

**Screenshot:** Browser showing GrooveSync login page

### Step 6.5: Verify Page Loaded

**Expected:** Login page with:
- Email input field
- Password input field
- "Register" button
- Dark theme (background: #0f0f13)
- Purple accent color

✅ **Web app running? Move to Step 7**

---

## 📱 STEP 7: Start Mobile App

### Step 7.1: Open Third Terminal

In VS Code: `Ctrl + Shift + ~`

### Step 7.2: Navigate to Mobile Directory

```bash
cd apps/mobile
# Or from project root:
cd apps\mobile
```

### Step 7.3: Start Expo Server

```bash
pnpm start
```

**Expected Output:**
```
Starting Expo development server...
[Tunnel] Ready at https://u1234567890.exp.direct
[Local] Expo Go app:
  http://localhost:8081
Scan the QR code below:
  ▄▄▄▄▄▄▄▄▄▄▄
  █ ▀▄ ▀█▀█▀ █
  █  █ █▀ ▀ ▀█
  █▄▀▄▀▄ ▄ ▀ █
  ▄▄▄▄▄▄▄▄▄▄▄

Press a | Android
Press i | iOS Simulator (macOS only)
Press w | Web
Press r | Restart dev server
Press q | Quit
```

**Screenshot:** Terminal showing Expo QR code

---

### Step 7.4: Open Expo Go on Phone

1. Download "Expo Go" from App Store or Google Play
2. Open Expo Go app
3. Scan QR code from terminal
4. App loads (takes 10-30 seconds)

**Screenshot:** Phone with Expo Go running GrooveSync

✅ **All 3 services running? Move to Step 8**

---

## ✅ STEP 8: Testing

### Step 8.1: Register New User (Web)

**In browser** at `http://localhost:5173`:

1. Click "Register"
2. Fill form:
   - Email: `test@example.com`
   - Username: `testuser`
   - Password: `password123`
3. Click "Register" button
4. Wait for redirect

**Screenshot:** Registration form filled

---

### Step 8.2: Login

1. Fill login form:
   - Email: `test@example.com`
   - Password: `password123`
2. Click "Login"
3. Wait for redirect to Dashboard

**Expected:** Dashboard page showing:
- "Create Room" button
- "Join via Token" section
- Empty room list

**Screenshot:** Dashboard page

---

### Step 8.3: Create Room

1. Click "Create Room"
2. Enter room name: `Test Sync`
3. Click "Create"

**Expected:** Redirects to room page

**Screenshot:** Room creation form

---

### Step 8.4: Add YouTube Track

1. On room page, find "Add Track" form
2. Select "YouTube URL" tab
3. Paste URL: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`
4. Click "Add Track"

**Expected:** Track appears in queue

**Screenshot:** Track added to queue

---

### Step 8.5: Test Playback

1. Click "Play" button (DJ controls)

**Expected:** 
- YouTube player loads
- Audio plays
- Pause/Skip buttons available
- Position shows current time

**Screenshot:** Player with YouTube video playing

---

### Step 8.6: Multi-Device Sync Test

**Setup:**
- Web tab 1: `http://localhost:5173` (logged in)
- Web tab 2: `http://localhost:5173` (same user, incognito)
- Mobile: Expo Go (same user)

**Test:**
1. In Tab 1, click "Play"
2. **Check Tab 2**: Should start playing at ~same time
3. **Check Mobile**: Should start playing at ~same time
4. All should be within 500ms of each other

**Screenshot:** Multiple browser tabs with same video playing

✅ **All tests passing? Move to Production Deployment**

---

## 🚀 STEP 9: Production Build

### Step 9.1: Build Backend

```bash
cd server
pnpm build
```

**Expected Output:**
```
Successfully compiled 25 files with tsc
Output directory: dist/
```

---

### Step 9.2: Build Web App

```bash
cd apps/web
pnpm build
```

**Expected Output:**
```
vite v5.3.1 building for production...
✓ 1234 modules transformed
dist/index.html                 0.50 kB
dist/assets/main.xxxxx.js      125.45 kB
dist/assets/vendor.xxxxx.js    450.32 kB
dist/assets/styles.xxxxx.css    15.23 kB
```

**Screenshot:** Build output

---

### Step 9.3: Test Production Build

```bash
cd apps/web
pnpm preview
```

**Expected Output:**
```
  ➜  local:   http://localhost:4173/
```

Visit `http://localhost:4173` and verify it works

---

## 🐳 STEP 10: Docker Deployment

### Step 10.1: Install Docker

Download from https://www.docker.com/products/docker-desktop

### Step 10.2: Create Dockerfile (Already Included)

Check if `Dockerfile` exists in project root:

```bash
ls Dockerfile
# Or on Windows:
dir Dockerfile
```

### Step 10.3: Build Docker Image

```bash
docker build -t groovesync:latest .
```

**Expected Output:**
```
[1/2] FROM node:18-alpine
...
Successfully tagged groovesync:latest
```

**Screenshot:** Docker build output

---

### Step 10.4: Run Docker Container

```bash
docker run -d \
  -p 4000:4000 \
  -e MONGODB_URI="mongodb://host.docker.internal:27017/groovesync" \
  -e JWT_SECRET="your-secret-key" \
  -e JWT_REFRESH_SECRET="your-refresh-secret" \
  --name groovesync \
  groovesync:latest
```

**Or on Windows PowerShell:**
```powershell
docker run -d `
  -p 4000:4000 `
  -e MONGODB_URI="mongodb://host.docker.internal:27017/groovesync" `
  -e JWT_SECRET="your-secret-key" `
  -e JWT_REFRESH_SECRET="your-refresh-secret" `
  --name groovesync `
  groovesync:latest
```

---

### Step 10.5: Check Container Running

```bash
docker ps
# Should show groovesync container running

# Check logs
docker logs -f groovesync
# Should show: "GrooveSync server running on http://localhost:4000"
```

**Screenshot:** Docker ps output

---

## ☁️ STEP 11: Vercel Deployment (Web App)

### Step 11.1: Install Vercel CLI

```bash
npm install -g vercel
```

### Step 11.2: Login to Vercel

```bash
vercel login
# Opens browser for authentication
# Complete login flow
```

### Step 11.3: Deploy Web App

```bash
cd apps/web
vercel --prod
```

**Answer prompts:**
- Project name: `groovesync-web` (or your choice)
- Link to existing project: `No`
- Directory: `./` (default)
- Modify settings: `No`

**Expected Output:**
```
✓ Production URL: https://groovesync-web.vercel.app
```

**Screenshot:** Vercel deployment complete

---

## 🔄 STEP 12: Heroku Deployment (Backend)

### Step 12.1: Install Heroku CLI

Download from https://devcenter.heroku.com/articles/heroku-cli

### Step 12.2: Login to Heroku

```bash
heroku login
# Opens browser for authentication
```

### Step 12.3: Create App

```bash
heroku create groovesync-api
# Expected Output:
# Creating ⬢ groovesync-api... done
# https://groovesync-api.herokuapp.com/
```

---

### Step 12.4: Set Environment Variables

```bash
heroku config:set MONGODB_URI="mongodb+srv://user:pass@cluster.mongodb.net/groovesync"
heroku config:set JWT_SECRET="your-secret-key"
heroku config:set JWT_REFRESH_SECRET="your-refresh-secret"
```

### Step 12.5: Deploy

```bash
git push heroku main
# Deploys and shows build logs

# Verify
heroku logs --tail
# Should show: "GrooveSync server running"
```

**Screenshot:** Heroku deployment logs

---

## 📊 STEP 13: Monitoring

### Step 13.1: Check Backend Health

```bash
curl https://groovesync-api.herokuapp.com/health
# Or use browser:
# https://groovesync-api.herokuapp.com/health

# Expected Response:
# {"status":"ok"}
```

### Step 13.2: Check Web App

Visit: `https://groovesync-web.vercel.app`

**Expected:** Login page loads

### Step 13.3: Monitor Logs

**Backend (Heroku):**
```bash
heroku logs --tail
```

**Web (Vercel):** 
Visit Vercel dashboard for logs

---

## 🆘 STEP 14: Troubleshooting

### Issue 1: Port 4000 Already in Use

```bash
# Find process using port 4000
netstat -ano | findstr :4000
# Output shows PID in last column
# Example: TCP    127.0.0.1:4000         0.0.0.0:0    LISTENING    12345

# Kill process
taskkill /PID 12345 /F
# Expected Output:
# SUCCESS: The process with PID 12345 has been terminated.
```

**Screenshot:** Terminal showing port freed

---

### Issue 2: MongoDB Connection Error

**Error Message:**
```
MongooseError: Cannot connect to MongoDB at mongodb://localhost:27017
```

**Solution:**
```bash
# Start MongoDB
net start MongoDB
# Expected Output:
# The MongoDB Service service is starting.
# The MongoDB Service service was started successfully.
```

---

### Issue 3: Socket.io Not Connecting

**Error in Browser Console:**
```
WebSocket is closed before the connection is established
```

**Solution:**
1. Verify backend running: `http://localhost:4000/health`
2. Check CORS in `server/.env`
3. Hard refresh browser: `Ctrl+Shift+R`

---

### Issue 4: Mobile Won't Connect

**Problem:** Expo app can't reach backend

**Solution:**
1. Get your computer's IP:
```bash
ipconfig
# Look for IPv4 Address: 192.168.x.x
```

2. Update mobile app connection:
```typescript
// In apps/mobile/app.json or code
const SERVER_URL = 'http://192.168.x.x:4000'  // Use your IP
```

3. Restart Expo: `pnpm start`

---

## ✨ FINAL CHECKLIST

- [ ] Node.js 18+ installed
- [ ] MongoDB running
- [ ] `.env` file created
- [ ] `pnpm install` completed
- [ ] Backend running on port 4000
- [ ] Web app running on port 5173
- [ ] Mobile app scanned in Expo
- [ ] Can register new user
- [ ] Can login
- [ ] Can create room
- [ ] Can add track
- [ ] Sync works across devices
- [ ] Production build successful
- [ ] Docker image built (optional)
- [ ] Deployed to Vercel/Heroku (optional)
- [ ] Monitoring setup complete

---

## 📞 Quick Support

**Check Logs:**
```bash
# Backend (dev)
# Look at terminal output

# Web (dev)
# Check DevTools console (F12)

# Mobile
# Check Expo console output

# Production
# Docker: docker logs -f groovesync
# Heroku: heroku logs --tail
```

**Common Commands:**
```bash
# Stop all services
# Press Ctrl+C in each terminal

# Clear cache and reinstall
rm -rf node_modules pnpm-lock.yaml
pnpm install

# Check all running processes
netstat -ano | findstr :4000
netstat -ano | findstr :5173
netstat -ano | findstr :8081
```

---

**Deployment Complete! 🎉**

Your GrooveSync application is now deployed and ready to use.

**Next Steps:**
1. Share the Vercel URL with your team
2. Monitor error logs regularly
3. Plan feature updates
4. Scale if needed

---

**Version:** 1.0.0  
**Last Updated:** June 17, 2026
