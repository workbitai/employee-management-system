# ✅ Hostinger Deployment Checklist

Use this checklist to ensure everything is properly deployed.

---

## Pre-Deployment

- [ ] Hostinger VPS/Cloud account active
- [ ] Domain name configured and pointing to Hostinger server IP
- [ ] SSH access enabled and tested
- [ ] MongoDB Atlas account created (free tier is fine)
- [ ] MongoDB cluster created and connection string obtained
- [ ] Server IP added to MongoDB Atlas Network Access whitelist

---

## Server Setup

- [ ] Connected to server via SSH
- [ ] System updated (`sudo apt update && sudo apt upgrade`)
- [ ] Python 3.10+ installed (`python3 --version`)
- [ ] Node.js 18+ installed (`node --version`)
- [ ] Nginx installed (`nginx -v`)
- [ ] PM2 installed (`pm2 --version`)
- [ ] Build tools installed (`gcc --version`)

---

## Backend Setup

- [ ] Code uploaded to `/var/www/bitai/backend/`
- [ ] Virtual environment created (`python3 -m venv venv`)
- [ ] Dependencies installed (`pip install -r requirements.txt`)
- [ ] `.env` file created with all variables:
  - [ ] MONGO_URL (from MongoDB Atlas)
  - [ ] DB_NAME=bitai
  - [ ] SECRET_KEY (generated strong random key, 32+ chars)
  - [ ] CORS_ORIGINS (your frontend domain)
  - [ ] PORT=8000
- [ ] Backend tested locally (`uvicorn server:app --host 0.0.0.0 --port 8000`)
- [ ] PM2 process started (`pm2 start`)
- [ ] PM2 auto-start configured (`pm2 startup`)
- [ ] Backend logs checked (`pm2 logs bitai-backend`)
- [ ] Backend accessible: `curl http://localhost:8000/api/health`

---

## Frontend Setup

- [ ] Code uploaded to `/var/www/bitai/frontend/`
- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file or build-time variables set:
  - [ ] REACT_APP_BACKEND_URL (your backend URL)
- [ ] Production build created (`npm run build`)
- [ ] Build output in `/var/www/bitai/frontend/build/`

---

## Nginx Configuration

- [ ] Nginx config file created at `/etc/nginx/sites-available/bitai`
- [ ] Config includes:
  - [ ] Frontend serving from `/var/www/bitai/frontend/build`
  - [ ] `/api` proxy to `http://localhost:8000`
  - [ ] `/ws` proxy to `http://localhost:8000` (WebSocket)
  - [ ] `client_max_body_size 100M` (for file uploads)
- [ ] Site enabled (`sudo ln -s ...`)
- [ ] Nginx config tested (`sudo nginx -t`)
- [ ] Nginx restarted (`sudo systemctl restart nginx`)
- [ ] Nginx status checked (`sudo systemctl status nginx`)

---

## SSL/HTTPS Setup

- [ ] Certbot installed (`certbot --version`)
- [ ] SSL certificate obtained (`sudo certbot --nginx -d yourdomain.com`)
- [ ] Auto-renewal tested (`sudo certbot renew --dry-run`)
- [ ] Backend `.env` updated with HTTPS URLs in CORS_ORIGINS
- [ ] Backend restarted after CORS update (`pm2 restart bitai-backend`)

---

## File Permissions

- [ ] Ownership set: `sudo chown -R $USER:$USER /var/www/bitai`
- [ ] Permissions set: `sudo chmod -R 755 /var/www/bitai`
- [ ] Uploads directory exists: `/var/www/bitai/backend/uploads/`
- [ ] Uploads directory writable: `chmod -R 775 uploads/`

---

## Firewall

- [ ] UFW installed (`ufw --version`)
- [ ] Port 22 (SSH) allowed
- [ ] Port 80 (HTTP) allowed
- [ ] Port 443 (HTTPS) allowed
- [ ] Firewall enabled (`sudo ufw enable`)
- [ ] Firewall status checked (`sudo ufw status`)

---

## Testing

### Basic Functionality
- [ ] Frontend loads: `https://yourdomain.com`
- [ ] Login page displays
- [ ] User can log in
- [ ] Dashboard loads after login
- [ ] No console errors in browser

### API Endpoints
- [ ] Backend health check: `https://yourdomain.com/api/health`
- [ ] Login API works: `POST /api/auth/login`
- [ ] Protected routes require authentication
- [ ] CORS headers correct (check browser console)

### Features
- [ ] Timer starts and stops correctly
- [ ] Timer summary displays
- [ ] Bug reporting works
- [ ] File uploads work
- [ ] Notifications/WebSocket work (check browser Network tab → WS)
- [ ] Chat functionality works
- [ ] Dashboard charts display
- [ ] User management works (if CEO role)

---

## Monitoring & Maintenance

- [ ] PM2 monitoring set up (`pm2 monit`)
- [ ] Log rotation configured (optional)
- [ ] Backup strategy planned:
  - [ ] MongoDB backups scheduled
  - [ ] Code backups scheduled
  - [ ] .env files backed up securely
- [ ] Monitoring alerts configured (optional)
- [ ] Resource usage monitored (`htop`, `df -h`)

---

## Security

- [ ] SECRET_KEY is strong and unique (not default value)
- [ ] MongoDB Atlas access restricted to server IP
- [ ] Strong passwords for all accounts
- [ ] SSH keys configured (instead of password, optional)
- [ ] Firewall rules restrictive
- [ ] Nginx security headers added (optional)
- [ ] HTTPS enforced (redirect HTTP → HTTPS)

---

## Post-Deployment

- [ ] All features tested by different user roles
- [ ] Error handling verified
- [ ] Mobile responsiveness checked
- [ ] Performance tested (page load times)
- [ ] Documentation updated with live URLs
- [ ] Team members notified
- [ ] Monitoring dashboard set up (optional)

---

## Troubleshooting Notes

If something doesn't work, check:

1. **PM2 Logs**: `pm2 logs bitai-backend`
2. **Nginx Logs**: `sudo tail -f /var/log/nginx/error.log`
3. **Backend Status**: `pm2 status`
4. **MongoDB Connection**: Check MongoDB Atlas dashboard
5. **Firewall**: `sudo ufw status`
6. **Ports**: `sudo lsof -i :8000`
7. **Permissions**: `ls -la /var/www/bitai`

---

## Quick Health Check Commands

```bash
# Check all services
pm2 status
sudo systemctl status nginx
sudo systemctl status mongod  # if local MongoDB

# Test backend
curl http://localhost:8000/api/health

# Check disk space
df -h

# Check memory
free -h

# View recent logs
pm2 logs bitai-backend --lines 50
```

---

**All checked? Your application should be fully deployed and functional! 🎉**

