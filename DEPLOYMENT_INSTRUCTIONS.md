# Deployment Instructions - GitHub & Production Build

## 📦 Part 1: Push Backend to GitHub

### Step 1: Create .gitignore for Backend

First, let's ensure sensitive files are not pushed to GitHub.

**Create/Update** `backend/.gitignore`:

```
# Python
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
env/
venv/
ENV/
build/
develop-eggs/
dist/
downloads/
eggs/
.eggs/
lib/
lib64/
parts/
sdist/
var/
wheels/
*.egg-info/
.installed.cfg
*.egg

# Environment variables
.env
.env.local
.env.production

# Database
*.db
*.sqlite
*.sqlite3

# Uploads
uploads/
chat_files/

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
*.log
logs/

# Testing
.pytest_cache/
.coverage
htmlcov/

# Virtual Environment
venv/
ENV/
env/
```

---

### Step 2: Initialize Git Repository (if not already)

```bash
# Navigate to backend directory
cd backend

# Initialize git (if not already initialized)
git init

# Add all files (respecting .gitignore)
git add .

# Make first commit
git commit -m "Initial commit: BitAI backend with all features"
```

---

### Step 3: Create GitHub Repository

1. **Go to GitHub**: https://github.com
2. **Click** "New Repository" (+ icon in top right)
3. **Fill in details**:
   - Repository name: `bitai-backend`
   - Description: `BitAI Backend - FastAPI application with MongoDB`
   - Choose: **Private** (recommended) or Public
   - **Don't** initialize with README (you already have code)
4. **Click** "Create repository"

---

### Step 4: Push to GitHub

GitHub will show you commands. Use these:

```bash
# Add remote origin (replace with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/bitai-backend.git

# Push to main branch
git branch -M main
git push -u origin main
```

**If using SSH**:
```bash
git remote add origin git@github.com:YOUR_USERNAME/bitai-backend.git
git branch -M main
git push -u origin main
```

---

### Step 5: Verify Upload

1. Refresh your GitHub repository page
2. You should see all your backend files
3. **Verify** that `.env` is NOT visible (it should be ignored)

---

## 🏗️ Part 2: Create Frontend Production Build

### Step 1: Clean Previous Builds

```bash
# Navigate to frontend directory
cd frontend

# Remove old build (if exists)
rm -rf build
# On Windows PowerShell:
# Remove-Item -Recurse -Force build
```

---

### Step 2: Update Environment Variables (if needed)

**Check** `frontend/.env` (or create if missing):

```env
# Production Backend URL
REACT_APP_BACKEND_URL=https://your-backend-domain.com

# Or for testing locally:
# REACT_APP_BACKEND_URL=http://localhost:8000
```

**For Production**, update to your actual backend URL:
```env
REACT_APP_BACKEND_URL=https://bitai-backend.onrender.com
# or wherever your backend is hosted
```

---

### Step 3: Build Frontend

```bash
# Make sure you're in frontend directory
cd frontend

# Install dependencies (if needed)
npm install

# Create production build
npm run build
```

**This will**:
- ✅ Create optimized production bundle
- ✅ Minify JavaScript and CSS
- ✅ Generate `build/` folder
- ✅ Take 2-5 minutes to complete

**Expected Output**:
```
Creating an optimized production build...
Compiled successfully.

File sizes after gzip:

  181.23 kB  build/static/js/main.xxxxx.js
  13.1 kB    build/static/css/main.xxxxx.css

The project was built assuming it is hosted at /employee/reporting/.
You can control this with the homepage field in your package.json.

The build folder is ready to be deployed.
```

---

### Step 4: Verify Build

```bash
# Check build folder exists
ls build/

# You should see:
# - index.html
# - static/ folder
# - assets/ folder
# - asset-manifest.json
```

---

### Step 5: Test Build Locally (Optional)

```bash
# Install serve globally (if not already)
npm install -g serve

# Serve the build folder
serve -s build -p 3000

# Open browser to http://localhost:3000
```

---

## 🚀 Part 3: Push Frontend to GitHub (Optional)

If you want to push frontend to GitHub as well:

### Create .gitignore for Frontend

**Create/Update** `frontend/.gitignore`:

```
# Dependencies
node_modules/
/.pnp
.pnp.js

# Testing
/coverage

# Production
/build

# Misc
.DS_Store
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db
```

### Push Frontend

```bash
cd frontend

# Initialize git
git init

# Add files
git add .

# Commit
git commit -m "Initial commit: BitAI frontend React app"

# Add remote (create repo on GitHub first)
git remote add origin https://github.com/YOUR_USERNAME/bitai-frontend.git

# Push
git branch -M main
git push -u origin main
```

---

## 📋 Complete Checklist

### Backend to GitHub
- [ ] Created `backend/.gitignore`
- [ ] Verified `.env` is in .gitignore
- [ ] Created GitHub repository
- [ ] Pushed backend code
- [ ] Verified sensitive files not uploaded

### Frontend Build
- [ ] Updated `.env` with production backend URL
- [ ] Ran `npm install`
- [ ] Ran `npm run build`
- [ ] Verified `build/` folder created
- [ ] Tested build locally (optional)

### Frontend to GitHub (Optional)
- [ ] Created `frontend/.gitignore`
- [ ] Created GitHub repository
- [ ] Pushed frontend code
- [ ] Build folder NOT pushed (in .gitignore)

---

## ⚠️ Important Notes

### 1. Environment Variables
**Never commit** `.env` files to GitHub!

Your `.env` should contain:
```env
MONGO_URL=mongodb+srv://...
SECRET_KEY=your-secret-key
CORS_ORIGINS=https://your-frontend.com
```

### 2. Build Folder
The `build/` folder should be in `.gitignore` for the repo, but you'll need it for deployment.

### 3. Backend Deployment
After pushing to GitHub, you can deploy backend to:
- **Render.com** (recommended)
- **Heroku**
- **Railway.app**
- **DigitalOcean**
- **AWS/GCP/Azure**

### 4. Frontend Deployment
Deploy the `build/` folder to:
- **Netlify** (recommended for React)
- **Vercel**
- **GitHub Pages**
- **Render.com**
- **AWS S3 + CloudFront**

---

## 🔍 Common Issues

### Issue: "Build fails"

**Solution**:
```bash
# Clear cache
npm cache clean --force

# Delete node_modules
rm -rf node_modules package-lock.json

# Reinstall
npm install

# Build again
npm run build
```

### Issue: "Can't push to GitHub - authentication failed"

**Solutions**:
1. **Use Personal Access Token** instead of password
2. **Setup SSH keys**: https://docs.github.com/en/authentication
3. **Use GitHub Desktop** app

### Issue: ".env variables not working in build"

**Solution**: Make sure variables start with `REACT_APP_`
```env
# Correct
REACT_APP_BACKEND_URL=https://...

# Wrong (won't work)
BACKEND_URL=https://...
```

---

## 📝 Quick Commands Reference

### Backend
```bash
cd backend
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/bitai-backend.git
git push -u origin main
```

### Frontend Build
```bash
cd frontend
npm install
npm run build
```

### Frontend to GitHub
```bash
cd frontend
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/bitai-frontend.git
git push -u origin main
```

---

## 🎯 Next Steps

After completing this:

1. **Deploy Backend** to hosting service
2. **Update frontend** `.env` with deployed backend URL
3. **Rebuild frontend** with production URL
4. **Deploy frontend** build folder
5. **Test** the live application

---

## 📚 Additional Resources

- **GitHub Basics**: https://docs.github.com/en/get-started
- **Create React App Deployment**: https://create-react-app.dev/docs/deployment/
- **Environment Variables**: https://create-react-app.dev/docs/adding-custom-environment-variables/

---

**You're ready to deploy! Follow the steps above and your application will be on GitHub and production-ready!** 🚀

