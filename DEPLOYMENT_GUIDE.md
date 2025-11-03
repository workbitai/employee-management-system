# BitAI Software Deployment Guide

This guide will help you deploy your BitAI project to a production environment.

## Overview

Your application consists of:
- **Backend**: FastAPI (Python) - runs on port 8000
- **Frontend**: React.js - builds to static files
- **Database**: MongoDB
- **WebSockets**: Real-time notifications and chat

## Deployment Options

### Option 1: VPS/Cloud Server (Recommended)
- **Provider**: DigitalOcean, AWS, Azure, Google Cloud, Vultr, Linode
- **Server Requirements**: 
  - 2GB RAM minimum (4GB recommended)
  - Ubuntu 20.04/22.04 LTS
  - Python 3.10+
  - Node.js 18+

### Option 2: Platform as a Service (PaaS)
- **Backend**: Railway, Render, Fly.io, Heroku
- **Frontend**: Vercel, Netlify, Cloudflare Pages
- **Database**: MongoDB Atlas (cloud)

---

## Step-by-Step Deployment Guide

### Prerequisites

1. **MongoDB Setup**
   - Option A: MongoDB Atlas (free tier available) - Recommended
     - Sign up at https://www.mongodb.com/cloud/atlas
     - Create a free cluster
     - Get connection string (mongodb+srv://...)
   - Option B: Install MongoDB on your server

2. **Domain (Optional)**
   - Point domain to your server IP

---

## Method 1: Single Server Deployment (Full Stack)

### Server Setup (Ubuntu/Debian)

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Python and dependencies
sudo apt install python3.10 python3-pip python3-venv -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Nginx (for reverse proxy)
sudo apt install nginx -y

# Install PM2 (for process management)
sudo npm install -g pm2
```

### Step 1: Deploy Backend

```bash
# Create backend directory
cd /var/www
sudo mkdir -p bitai-backend
sudo chown $USER:$USER bitai-backend
cd bitai-backend

# Clone or upload your code
# (Upload your backend folder contents here)

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
nano .env
```

**Add to `.env` file:**
```env
MONGO_URL=mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
# OR for local MongoDB:
# MONGO_URL=mongodb://localhost:27017

DB_NAME=bitai
SECRET_KEY=your-super-secret-key-change-this-in-production-minimum-32-chars
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
PORT=8000
```

```bash
# Create systemd service
sudo nano /etc/systemd/system/bitai-backend.service
```

**Add this content:**
```ini
[Unit]
Description=BitAI Backend API
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/bitai-backend
Environment="PATH=/var/www/bitai-backend/venv/bin"
ExecStart=/var/www/bitai-backend/venv/bin/uvicorn server:app --host 0.0.0.0 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
# Start backend service
sudo systemctl daemon-reload
sudo systemctl enable bitai-backend
sudo systemctl start bitai-backend
sudo systemctl status bitai-backend
```

### Step 2: Deploy Frontend

```bash
# Create frontend directory
cd /var/www
sudo mkdir -p bitai-frontend
sudo chown $USER:$USER bitai-frontend
cd bitai-frontend

# Clone or upload your frontend code
# (Upload your frontend folder contents here)

# Install dependencies
npm install

# Update API URL in production
# Edit src/App.js - change API constant
```

**Update `frontend/src/App.js`:**
```javascript
// Change this line:
export const API = process.env.NODE_ENV === 'production' 
  ? 'https://yourdomain.com/api' 
  : 'http://localhost:8000/api';
```

```bash
# Build for production
npm run build

# Install serve to run the build
sudo npm install -g serve

# Create systemd service
sudo nano /etc/systemd/system/bitai-frontend.service
```

**Add this content:**
```ini
[Unit]
Description=BitAI Frontend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/bitai-frontend
ExecStart=/usr/bin/serve -s build -l 3000
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable bitai-frontend
sudo systemctl start bitai-frontend
```

### Step 3: Configure Nginx Reverse Proxy

```bash
sudo nano /etc/nginx/sites-available/bitai
```

**Add this configuration:**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket for notifications and chat
    location /ws {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # File uploads (increase size limit)
    client_max_body_size 100M;
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/bitai /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Step 4: SSL Certificate (HTTPS)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal is set up automatically
```

---

## Method 2: PaaS Deployment (Easier)

### Backend on Railway/Render

1. **Create account** at Railway.app or Render.com
2. **Connect GitHub repository** (or upload code)
3. **Set environment variables**:
   - `MONGO_URL`
   - `DB_NAME`
   - `SECRET_KEY`
   - `CORS_ORIGINS`
4. **Build command**: `pip install -r requirements.txt`
5. **Start command**: `uvicorn server:app --host 0.0.0.0 --port $PORT`

### Frontend on Vercel/Netlify

1. **Create account** at Vercel.com or Netlify.com
2. **Connect repository**
3. **Build settings**:
   - Build command: `npm run build`
   - Output directory: `build`
4. **Environment variables**:
   - `REACT_APP_API_URL` = Your backend URL

---

## Environment Variables Checklist

### Backend (.env)
```env
MONGO_URL=mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
DB_NAME=bitai
SECRET_KEY=generate-a-strong-random-secret-key-here-minimum-32-characters
CORS_ORIGINS=https://yourdomain.com
PORT=8000
```

### Frontend (in App.js or .env)
```env
REACT_APP_API_URL=https://yourdomain.com/api
```

---

## Post-Deployment Checklist

- [ ] MongoDB connection working
- [ ] Backend API accessible (test `/api/health` endpoint)
- [ ] Frontend loads correctly
- [ ] Login works
- [ ] WebSocket connections work (notifications, chat)
- [ ] File uploads work
- [ ] SSL certificate installed
- [ ] All environment variables set
- [ ] Error logs monitored

---

## Troubleshooting

### Backend not starting
- Check logs: `sudo journalctl -u bitai-backend -f`
- Verify MongoDB connection
- Check port 8000 is not in use

### Frontend not loading
- Check logs: `sudo journalctl -u bitai-frontend -f`
- Verify build completed: `ls -la /var/www/bitai-frontend/build`

### WebSocket not working
- Ensure Nginx configuration includes `/ws` location
- Check firewall allows WebSocket connections
- Verify backend is running on port 8000

### 502 Bad Gateway
- Backend not running: `sudo systemctl status bitai-backend`
- Port mismatch in Nginx config

---

## Monitoring & Maintenance

### View Logs
```bash
# Backend logs
sudo journalctl -u bitai-backend -f

# Frontend logs
sudo journalctl -u bitai-frontend -f

# Nginx logs
sudo tail -f /var/log/nginx/error.log
```

### Update Application
```bash
# Backend
cd /var/www/bitai-backend
git pull  # or upload new files
source venv/bin/activate
pip install -r requirements.txt
sudo systemctl restart bitai-backend

# Frontend
cd /var/www/bitai-frontend
git pull  # or upload new files
npm install
npm run build
sudo systemctl restart bitai-frontend
```

---

## Security Recommendations

1. **Change default SECRET_KEY** to a strong random string
2. **Use MongoDB Atlas** with IP whitelist and authentication
3. **Enable firewall**: `sudo ufw enable`
4. **Keep system updated**: `sudo apt update && sudo apt upgrade`
5. **Backup database regularly**
6. **Use strong passwords** for all accounts
7. **Monitor logs** for suspicious activity

---

## Support

If you encounter issues during deployment, check:
1. Server logs
2. Network connectivity
3. MongoDB connection
4. Environment variables
5. Firewall settings

