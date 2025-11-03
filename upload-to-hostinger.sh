#!/bin/bash
# Script to prepare files for Hostinger upload via SFTP/FTP

echo "Preparing BitAI for Hostinger upload..."

# Create upload directory
mkdir -p hostinger-upload
cd hostinger-upload

# Copy backend
echo "Copying backend..."
cp -r ../backend .
# Remove venv if exists
rm -rf backend/venv
rm -rf backend/__pycache__
rm -rf backend/*.pyc

# Copy frontend
echo "Copying frontend..."
cp -r ../frontend .
# Remove node_modules
rm -rf frontend/node_modules
rm -rf frontend/build

# Copy environment example
echo "Creating .env.example..."
cat > backend/.env.example << EOF
MONGO_URL=mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
DB_NAME=bitai
SECRET_KEY=your-secret-key-here-minimum-32-characters
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
PORT=8000
EOF

# Create deployment instructions
cat > DEPLOY_INSTRUCTIONS.txt << EOF
HOSTINGER DEPLOYMENT INSTRUCTIONS
==================================

1. Upload contents of this folder to /var/www/bitai/ on your Hostinger server

2. SSH into your server and run:
   cd /var/www/bitai

3. Set up backend:
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env
   nano .env  # Edit with your MongoDB URL and SECRET_KEY
   pm2 start "uvicorn server:app --host 0.0.0.0 --port 8000" --name bitai-backend
   pm2 save

4. Set up frontend:
   cd ../frontend
   npm install
   npm run build

5. Configure Nginx (see HOSTINGER_DEPLOYMENT.md)

6. Set up SSL with Let's Encrypt:
   sudo certbot --nginx -d yourdomain.com

See HOSTINGER_DEPLOYMENT.md for detailed instructions.
EOF

echo "✅ Files prepared in 'hostinger-upload' directory"
echo "📁 Upload the contents to your Hostinger server"
echo "📖 See DEPLOY_INSTRUCTIONS.txt and HOSTINGER_DEPLOYMENT.md"

