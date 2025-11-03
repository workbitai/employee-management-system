# Quick Deployment Guide - BitAI

## Fastest Way: Using Railway & Vercel (Free Tier Available)

### 🚀 Backend (Railway.app - 5 minutes)

1. **Go to** https://railway.app and sign up
2. **New Project** → Deploy from GitHub or upload code
3. **Select** your backend folder
4. **Add Environment Variables**:
   ```
   MONGO_URL=mongodb+srv://your-atlas-connection-string
   DB_NAME=bitai
   SECRET_KEY=your-secret-key-minimum-32-chars
   CORS_ORIGINS=https://your-frontend-url.vercel.app
   ```
5. **Railway auto-detects** FastAPI and starts it
6. **Copy your backend URL** (e.g., `https://your-app.railway.app`)

### 🎨 Frontend (Vercel.com - 5 minutes)

1. **Go to** https://vercel.com and sign up
2. **New Project** → Import from GitHub or upload
3. **Select** your frontend folder
4. **Add Environment Variable**:
   ```
   REACT_APP_API_URL=https://your-backend-url.railway.app/api
   ```
5. **Update `frontend/src/App.js`**:
   ```javascript
   export const API = process.env.REACT_APP_API_URL || 
                     'https://your-backend-url.railway.app/api';
   ```
6. **Deploy** - Vercel auto-builds and deploys

### 🗄️ Database (MongoDB Atlas - 3 minutes)

1. **Go to** https://www.mongodb.com/cloud/atlas
2. **Create Free Account** → Build a Database → Free tier
3. **Create Cluster** → Choose region
4. **Database Access** → Add user (save username/password)
5. **Network Access** → Add IP: `0.0.0.0/0` (allow all for now, restrict later)
6. **Connect** → Get connection string → Replace `<password>` with your password
7. **Copy connection string** → Use in Railway `.env`

---

## Alternative: Single Server Deployment

### Using DigitalOcean/Vultr ($5-10/month)

1. **Create Ubuntu 22.04 Droplet**
2. **Run these commands**:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install dependencies
sudo apt install -y python3 python3-pip python3-venv nodejs npm nginx git

# Clone or upload your project
cd /opt
sudo mkdir bitai && cd bitai

# Backend setup
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Create .env file
nano .env
# (Add your MONGO_URL, SECRET_KEY, etc.)

# Run with PM2
sudo npm install -g pm2
pm2 start "uvicorn server:app --host 0.0.0.0 --port 8000" --name bitai-backend
pm2 save
pm2 startup

# Frontend setup
cd ../frontend
npm install
npm run build
pm2 serve build 3000 --name bitai-frontend --spa
pm2 save

# Configure Nginx (see full deployment guide)
sudo nano /etc/nginx/sites-available/bitai
# (Add nginx config from full guide)

# Enable site
sudo ln -s /etc/nginx/sites-available/bitai /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl restart nginx

# SSL with Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## Docker Deployment (Advanced)

See `docker-compose.yml` in root directory for containerized deployment.

---

## Checklist Before Going Live

- [ ] MongoDB Atlas cluster created and connection string ready
- [ ] SECRET_KEY changed to a strong random string (min 32 chars)
- [ ] CORS_ORIGINS set to your frontend domain
- [ ] Backend deployed and accessible
- [ ] Frontend API URL updated to backend URL
- [ ] Test login works
- [ ] Test timer functionality
- [ ] Test notifications/chat (WebSocket)
- [ ] SSL/HTTPS enabled
- [ ] Firewall configured (if using VPS)

---

**Need Help?** Check `DEPLOYMENT_GUIDE.md` for detailed instructions.

