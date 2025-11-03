# ⚡ Quick Hostinger Setup (30 minutes)

## Prerequisites

1. Hostinger VPS or Cloud account with SSH access
2. Domain name pointed to Hostinger server IP
3. MongoDB Atlas account (free) - https://www.mongodb.com/cloud/atlas

---

## Fast Setup Steps

### 1. Connect to Server (2 min)

```bash
ssh root@your-server-ip
```

### 2. One-Time Server Setup (5 min)

Copy and paste this entire block:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install dependencies
sudo apt install -y python3.10 python3-pip python3-venv nodejs npm nginx build-essential gcc

# Install PM2
sudo npm install -g pm2

# Create app directory
sudo mkdir -p /var/www/bitai
sudo chown $USER:$USER /var/www/bitai
cd /var/www/bitai
```

### 3. Upload Your Code (5 min)

**Option A: Using SFTP (FileZilla/WinSCP)**
- Connect to your server
- Upload `backend/` folder to `/var/www/bitai/backend/`
- Upload `frontend/` folder to `/var/www/bitai/frontend/`

**Option B: Using Git**
```bash
cd /var/www/bitai
git clone https://your-repository-url.git .
```

### 4. Set Up MongoDB Atlas (3 min)

1. Go to https://www.mongodb.com/cloud/atlas
2. Create free cluster
3. Database Access → Create user (save password)
4. Network Access → Add IP: `0.0.0.0/0` (temporarily, restrict later)
5. Connect → Get connection string
6. Copy: `mongodb+srv://username:password@cluster.mongodb.net/`

### 5. Configure Backend (5 min)

```bash
cd /var/www/bitai/backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
nano .env
```

**Paste this (replace values):**
```env
MONGO_URL=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/?retryWrites=true&w=majority
DB_NAME=bitai
SECRET_KEY=<generate-with-command-below>
CORS_ORIGINS=https://yourdomain.com
PORT=8000
```

**Generate SECRET_KEY:**
```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
# Copy the output and paste in .env file
```

```bash
# Test backend
uvicorn server:app --host 0.0.0.0 --port 8000
# Press Ctrl+C after testing

# Start with PM2
pm2 start "uvicorn server:app --host 0.0.0.0 --port 8000" --name bitai-backend
pm2 save
pm2 startup
# Copy and run the command it shows
```

### 6. Build Frontend (3 min)

```bash
cd /var/www/bitai/frontend

# Install dependencies
npm install

# Build for production
npm run build
```

### 7. Configure Nginx (5 min)

```bash
sudo nano /etc/nginx/sites-available/bitai
```

**Paste this (replace `yourdomain.com`):**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    client_max_body_size 100M;

    location / {
        root /var/www/bitai/frontend/build;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location /ws {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/bitai /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

### 8. Enable SSL (2 min)

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

**Update backend .env after SSL:**
```bash
cd /var/www/bitai/backend
nano .env
# Change CORS_ORIGINS to: https://yourdomain.com
pm2 restart bitai-backend
```

---

## ✅ Done!

Your app should be live at: `https://yourdomain.com`

**Test:**
- Visit `https://yourdomain.com` → Should see login page
- Try logging in
- Check notifications work (WebSocket)

---

## Quick Commands Reference

```bash
# View logs
pm2 logs bitai-backend

# Restart
pm2 restart bitai-backend
sudo systemctl restart nginx

# Stop
pm2 stop bitai-backend

# Update code
cd /var/www/bitai
# (upload new files or git pull)
pm2 restart bitai-backend
```

---

**Need help?** See `HOSTINGER_DEPLOYMENT.md` for detailed troubleshooting.

