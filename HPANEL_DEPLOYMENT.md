# hPanel Deployment Guide for BitAI

## Current Setup
- **Frontend**: https://bitaiinfotech.com/employee/reporting/
- **Backend**: https://bitai-backend.onrender.com
- **Company Website**: https://bitaiinfotech.com/

## Step 1: Build the Frontend for Production

Run this command in the frontend directory:

```bash
cd frontend
npm run build
```

This will create a `build` folder with all the production files.

## Step 2: Upload to hPanel

### Option A: Using File Manager
1. Log in to your hPanel account
2. Go to **File Manager**
3. Navigate to `public_html/employee/reporting/`
4. Upload ALL files from the `frontend/build` folder to this directory
5. Make sure the structure looks like:
   ```
   public_html/
   └── employee/
       └── reporting/
           ├── index.html
           ├── static/
           │   ├── css/
           │   ├── js/
           │   └── media/
           └── asset-manifest.json
   ```

### Option B: Using FTP
1. Connect to your server via FTP
2. Navigate to `public_html/employee/reporting/`
3. Upload all files from `frontend/build`

## Step 3: Configure .htaccess for React Router

Create or update `.htaccess` in `public_html/employee/reporting/`:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /employee/reporting/
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME} !-l
  RewriteRule . /employee/reporting/index.html [L]
</IfModule>
```

## Step 4: Verify Backend CORS

Your backend already has the correct CORS configuration:
```python
cors_origins = 'https://bitaiinfotech.com,http://localhost:3000'
```

## Step 5: Test the Deployment

1. Visit: https://bitaiinfotech.com/employee/reporting/
2. You should see the login page
3. Try logging in with your credentials
4. Check browser console (F12) for any errors

## Common Issues & Solutions

### Issue 1: "Something went wrong" or blank page
**Solution**: Check that all files are in the correct directory and .htaccess is configured

### Issue 2: 404 errors on refresh
**Solution**: Verify .htaccess file is present and mod_rewrite is enabled

### Issue 3: CORS errors
**Solution**: Ensure backend CORS_ORIGINS includes https://bitaiinfotech.com

### Issue 4: API calls failing
**Solution**: Check that REACT_APP_BACKEND_URL is set correctly in .env.production

## Verification Checklist

- [ ] Frontend build completed successfully
- [ ] All files uploaded to public_html/employee/reporting/
- [ ] .htaccess file created with correct RewriteBase
- [ ] https://bitaiinfotech.com/employee/reporting/ loads
- [ ] Login page appears correctly
- [ ] Can log in successfully
- [ ] No CORS errors in browser console
- [ ] Backend API calls work (check Network tab in DevTools)

## Quick Rebuild & Redeploy

Whenever you make changes:
```bash
cd frontend
npm run build
# Then upload the new build folder contents to hPanel
```
