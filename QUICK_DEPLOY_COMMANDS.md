# Quick Deployment Commands

## 🚀 Step-by-Step Commands

### 1️⃣ Push Backend to GitHub

```bash
# Navigate to backend folder
cd backend

# Check what will be committed (optional)
git status

# Add all files
git add .

# Commit with message
git commit -m "feat: Complete BitAI backend with all features

- User management and authentication
- Project and task management  
- Timer tracking with approval system
- Bug reporting system
- Chat and direct messaging
- Attendance tracking
- Payroll management
- User activity dashboard
- Real-time WebSocket notifications
- Desktop notification support
- Estimation requests workflow"

# Add your GitHub repository as remote
# (Replace YOUR_USERNAME with your actual GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/bitai-backend.git

# Push to GitHub
git push -u origin main
```

**If you get an error about branch name**, use:
```bash
git branch -M main
git push -u origin main
```

---

### 2️⃣ Create Frontend Production Build

```bash
# Navigate to frontend folder
cd ../frontend

# Install dependencies (if needed)
npm install

# Create production build
npm run build
```

**Wait for build to complete** (2-5 minutes)

---

### 3️⃣ Push Frontend to GitHub (Optional)

```bash
# Make sure you're in frontend folder
cd frontend

# Add all files
git add .

# Commit
git commit -m "feat: Complete BitAI frontend React application

- Responsive dashboard with dark mode
- Real-time messaging and notifications
- Desktop notification integration
- Timer tracking interface
- Project and task management
- Bug reporting system
- User activity monitoring (CEO)
- Attendance and payroll views
- Calendar and estimation requests
- WebSocket integration for live updates"

# Add remote (create repo on GitHub first)
git remote add origin https://github.com/YOUR_USERNAME/bitai-frontend.git

# Push
git push -u origin main
```

---

## 📋 Pre-Flight Checklist

### Before Pushing Backend:
- [ ] `.gitignore` file exists in backend folder
- [ ] `.env` file is listed in `.gitignore`
- [ ] No sensitive data in code (passwords, API keys, etc.)
- [ ] Created empty repository on GitHub
- [ ] Have GitHub username ready

### Before Building Frontend:
- [ ] Updated `REACT_APP_BACKEND_URL` in `.env` (if deploying)
- [ ] All dependencies installed (`npm install`)
- [ ] No compilation errors

---

## 🔧 Troubleshooting Commands

### If you need to remove git and start over:
```bash
# Remove git folder
rm -rf .git

# Start fresh
git init
git add .
git commit -m "Initial commit"
```

### If remote already exists:
```bash
# Remove old remote
git remote remove origin

# Add new remote
git remote add origin https://github.com/YOUR_USERNAME/bitai-backend.git

# Push
git push -u origin main
```

### If you get authentication errors:
```bash
# Use personal access token instead of password
# Or setup SSH keys

# For HTTPS with token:
git remote set-url origin https://YOUR_TOKEN@github.com/YOUR_USERNAME/bitai-backend.git
```

### If build fails:
```bash
# Clear everything and rebuild
rm -rf node_modules build package-lock.json
npm install
npm run build
```

---

## 🎯 Quick Deploy Checklist

1. **Backend**:
   ```bash
   cd backend
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/bitai-backend.git
   git push -u origin main
   ```

2. **Frontend Build**:
   ```bash
   cd frontend
   npm install
   npm run build
   ```

3. **Frontend to GitHub** (optional):
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/bitai-frontend.git
   git push -u origin main
   ```

---

## ✅ Verification

### Backend on GitHub:
1. Go to: `https://github.com/YOUR_USERNAME/bitai-backend`
2. Should see:
   - ✅ `server.py`
   - ✅ `requirements.txt`
   - ✅ `db.py`
   - ❌ `.env` (should NOT be visible)
   - ❌ `__pycache__` (should NOT be visible)
   - ❌ `venv/` (should NOT be visible)

### Frontend Build:
1. Check: `frontend/build/` folder exists
2. Inside build folder:
   - ✅ `index.html`
   - ✅ `static/` folder
   - ✅ `asset-manifest.json`

### Frontend on GitHub:
1. Go to: `https://github.com/YOUR_USERNAME/bitai-frontend`
2. Should see:
   - ✅ `src/` folder
   - ✅ `public/` folder
   - ✅ `package.json`
   - ❌ `node_modules/` (should NOT be visible)
   - ❌ `build/` (should NOT be visible)
   - ❌ `.env` (should NOT be visible)

---

## 🚀 What's Next?

After completing these steps:

1. **Deploy Backend** to:
   - Render.com (recommended)
   - Railway.app
   - Heroku
   - Your own server

2. **Deploy Frontend** to:
   - Netlify (recommended)
   - Vercel
   - GitHub Pages
   - Render.com

3. **Update** frontend `.env` with production backend URL

4. **Rebuild** frontend with production settings

5. **Deploy** the new build

---

**Ready to deploy! Run the commands above in order.** 🎉

