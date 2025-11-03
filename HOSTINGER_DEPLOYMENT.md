# 🚀 Hostinger Deployment Guide for BitAI

This guide is specifically tailored for Hostinger VPS or Cloud hosting.

## Prerequisites

- Hostinger VPS or Cloud hosting account
- SSH access enabled
- Root or sudo access
- Domain pointed to your Hostinger server IP

---

## Step 1: Access Your Server via SSH

```bash
ssh root@your-server-ip
# Or
ssh username@your-server-ip
```

---

## Step 2: Initial Server Setup (One-time)

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Python 3.10+
sudo apt install python3.10 python3-pip python3-venv -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Nginx
sudo apt install nginx -y

# Install PM2 (process manager)
sudo npm install -g pm2

# Install build tools (for Python packages)
sudo apt install -y build-essential gcc

# Verify installations
python3 --version  # Should be 3.10+
node --version      # Should be 18+
nginx -v
```

---

## Step 3: Set Up MongoDB

### Option A: MongoDB Atlas (Recommended - Easier)

1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account → Create cluster (free tier)
3. Get connection string: `mongodb+srv://username:password@cluster.mongodb.net/`
4. Add your server IP to Network Access whitelist

### Option B: Install MongoDB on Hostinger Server

```bash
# Import MongoDB GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -

# Add MongoDB repository
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Install MongoDB
sudo apt update
sudo apt install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Test connection
mongo --eval "db.version()"
```

---

## Step 4: Deploy Backend

```bash
# Create application directory
sudo mkdir -p /var/www/bitai
cd /var/www/bitai

# Upload your backend folder to this directory
# (Use SFTP/FTP client like FileZilla, or git clone)

# Create virtual environment
cd backend
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install --upgrade pip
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
SECRET_KEY=<generate-your-secret-key-here-32-chars-minimum>
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
PORT=8000
```

**Generate SECRET_KEY:**
```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

```bash
# Test backend runs
uvicorn server:app --host 0.0.0.0 --port 8000
# (Press Ctrl+C after testing)

# Start with PM2 (production)
pm2 start "uvicorn server:app --host 0.0.0.0 --port 8000" --name bitai-backend
pm2 save
pm2 startup
# (Copy and run the command PM2 gives you)

# Check status
pm2 status
pm2 logs bitai-backend
```

---

## Step 5: Deploy Frontend

```bash
cd /var/www/bitai/frontend

# Install dependencies
npm install

# Update API URL in App.js for production
# Edit src/App.js if needed

# Build for production
npm run build

# Option 1: Serve with PM2
npm install -g serve
pm2 serve build 3000 --name bitai-frontend --spa
pm2 save

# Option 2: Serve with Nginx (recommended - see Step 6)
```

---

## Step 6: Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/bitai
```

**Add this configuration:**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Increase upload size for file uploads
    client_max_body_size 100M;

    # Frontend - React App
    location / {
        root /var/www/bitai/frontend/build;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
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
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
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
        proxy_read_timeout 86400;
        proxy_send_timeout 86400;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/bitai /etc/nginx/sites-enabled/

# Remove default site (optional)
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx

# Check status
sudo systemctl status nginx
```

---

## Step 7: Set Up SSL (HTTPS)

Hostinger often provides free SSL. Check your hosting panel, or use Let's Encrypt:

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal is set up automatically
# Test renewal: sudo certbot renew --dry-run
```

**After SSL, update `.env`:**
```env
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

**Restart backend:**
```bash
pm2 restart bitai-backend
```

---

## Step 8: Configure Firewall

```bash
# Allow SSH, HTTP, HTTPS
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status
```

---

## Step 9: Set Up File Permissions

```bash
# Set ownership
sudo chown -R $USER:$USER /var/www/bitai

# Set proper permissions
sudo chmod -R 755 /var/www/bitai

# Uploads directory needs write permissions
sudo chmod -R 775 /var/www/bitai/backend/uploads
```

---

## Step 10: Configure File Uploads Directory

```bash
# Create uploads directory if it doesn't exist
mkdir -p /var/www/bitai/backend/uploads/chat_files

# Set permissions
sudo chmod -R 775 /var/www/bitai/backend/uploads
```

---

## Hostinger-Specific Tips

1. **Check Hostinger Panel:**
   - Domain DNS settings
   - SSL certificate status
   - Server resources (RAM/CPU)

2. **Resource Monitoring:**
   ```bash
   # Check server resources
   htop
   df -h  # Disk space
   free -h  # Memory
   ```

3. **PM2 Management:**
   ```bash
   pm2 list              # View all processes
   pm2 logs              # View logs
   pm2 restart all       # Restart all
   pm2 stop bitai-backend
   pm2 delete bitai-backend
   ```

4. **Backup Strategy:**
   - Regular MongoDB backups
   - Backup `/var/www/bitai` directory
   - Backup `.env` files securely

---

## Troubleshooting

### Port 8000 already in use
```bash
# Find what's using port 8000
sudo lsof -i :8000
# Kill if needed
pm2 delete bitai-backend
```

### Cannot connect to MongoDB
- Check MongoDB Atlas network access (whitelist your server IP)
- Verify connection string is correct
- Check MongoDB logs: `sudo journalctl -u mongod -f`

### 502 Bad Gateway
- Check if backend is running: `pm2 status`
- Check backend logs: `pm2 logs bitai-backend`
- Verify Nginx can reach backend: `curl http://localhost:8000/api/health`

### WebSocket not working
- Ensure `/ws` location is in Nginx config
- Check backend is running on port 8000
- Verify firewall allows WebSocket connections

### File uploads fail
- Check uploads directory permissions
- Verify Nginx `client_max_body_size` is set correctly
- Check disk space: `df -h`

---

## Post-Deployment Checklist

- [ ] Backend accessible: `https://yourdomain.com/api/health`
- [ ] Frontend loads correctly
- [ ] Login works
- [ ] Timer functionality works
- [ ] Notifications/WebSocket work
- [ ] File uploads work
- [ ] SSL certificate active
- [ ] PM2 auto-restart on reboot
- [ ] MongoDB backups configured
- [ ] Error logs monitored

---

## Daily Operations

### View Logs
```bash
# Backend logs
pm2 logs bitai-backend

# Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# System logs
sudo journalctl -u nginx -f
```

### Update Application
```bash
cd /var/www/bitai

# Update backend
cd backend
source venv/bin/activate
git pull  # or upload new files
pip install -r requirements.txt
pm2 restart bitai-backend

# Update frontend
cd ../frontend
git pull  # or upload new files
npm install
npm run build
pm2 restart bitai-frontend  # if using PM2
# OR just restart Nginx if using Nginx to serve
sudo systemctl restart nginx
```

### Restart Services
```bash
# Restart all PM2 processes
pm2 restart all

# Restart Nginx
sudo systemctl restart nginx

# Restart MongoDB (if local)
sudo systemctl restart mongod
```

---

## Security Recommendations

1. **Change default SECRET_KEY** - Generate strong random key
2. **Use MongoDB Atlas** with IP whitelisting
3. **Keep system updated**: `sudo apt update && sudo apt upgrade`
4. **Use strong passwords** for all accounts
5. **Enable firewall**: `sudo ufw enable`
6. **Regular backups** of database and code
7. **Monitor logs** regularly
8. **Limit SSH access** to specific IPs if possible

---

## Support & Help

If you encounter issues:
1. Check PM2 logs: `pm2 logs`
2. Check Nginx logs: `sudo tail -f /var/log/nginx/error.log`
3. Verify all environment variables are set
4. Check MongoDB connection
5. Verify domain DNS is pointing correctly
6. Contact Hostinger support if server issues

---

## Quick Reference Commands

```bash
# Start services
pm2 start all
sudo systemctl start nginx

# Stop services
pm2 stop all
sudo systemctl stop nginx

# View status
pm2 status
sudo systemctl status nginx

# View logs
pm2 logs
sudo journalctl -u nginx -f

# Restart
pm2 restart all
sudo systemctl restart nginx
```

---

**Your application should now be live at: `https://yourdomain.com`**

Good luck with your deployment! 🚀

