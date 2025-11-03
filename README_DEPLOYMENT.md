# 🚀 BitAI Deployment Guide

## Quick Links

- **[Quick Start Guide](./DEPLOYMENT_QUICK_START.md)** - Get deployed in 15 minutes
- **[Full Deployment Guide](./DEPLOYMENT_GUIDE.md)** - Complete step-by-step instructions

## 📋 Pre-Deployment Checklist

Before going live, ensure:

- [x] MongoDB database set up (Atlas or self-hosted)
- [ ] Strong SECRET_KEY generated (32+ characters)
- [ ] Environment variables configured
- [ ] Domain name ready (optional)
- [ ] SSL certificate planned

---

## 🎯 Three Deployment Options

### Option 1: PaaS (Easiest - Recommended for Beginners)
✅ **Backend**: Railway.app / Render.com  
✅ **Frontend**: Vercel.com / Netlify.com  
✅ **Database**: MongoDB Atlas  
⏱️ **Time**: 15-20 minutes

### Option 2: Single Server (VPS)
✅ **Provider**: DigitalOcean, AWS, Azure  
⏱️ **Time**: 1-2 hours  
💰 **Cost**: $5-10/month

### Option 3: Docker (Advanced)
✅ Use provided `docker-compose.yml`  
⏱️ **Time**: 30 minutes

---

## 📝 Required Environment Variables

### Backend (`backend/.env`)
```bash
MONGO_URL=mongodb+srv://user:pass@cluster.mongodb.net/?retryWrites=true&w=majority
DB_NAME=bitai
SECRET_KEY=<generate-strong-random-key-32-chars-minimum>
CORS_ORIGINS=https://your-frontend-domain.com
PORT=8000
```

### Frontend (Build-time)
```bash
REACT_APP_BACKEND_URL=https://your-backend-domain.com
```

---

## 🔧 Quick Commands

### Generate SECRET_KEY
```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Test Backend Locally
```bash
cd backend
source venv/bin/activate
uvicorn server:app --host 0.0.0.0 --port 8000
```

### Build Frontend
```bash
cd frontend
npm install
npm run build
```

### Docker Deployment
```bash
docker-compose up -d
```

---

## 🆘 Need Help?

1. Check the detailed guides in repository
2. Verify all environment variables are set
3. Check server logs for errors
4. Ensure MongoDB is accessible from your server

---

**Ready to deploy?** Start with [DEPLOYMENT_QUICK_START.md](./DEPLOYMENT_QUICK_START.md)

