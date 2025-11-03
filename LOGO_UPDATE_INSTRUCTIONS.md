# Logo Update Instructions

## New BitAI Infotech Logo

You have provided the new company logo that needs to be used in the application.

## File Location

The logo should be placed at:
```
frontend/public/assets/bitai-logo.png
```

## Steps to Update Logo

1. **Replace the existing logo file:**
   - Navigate to `frontend/public/assets/` directory
   - Replace `bitai-logo.png` with your new logo file
   - Make sure the file is named exactly `bitai-logo.png`

2. **Logo Requirements:**
   - Format: PNG (recommended) or SVG
   - The logo should have a transparent or appropriate background
   - Recommended size: 200x200px or higher for better quality
   - The logo will be displayed at various sizes:
     - Sidebar: ~40px height
     - Login page: ~64px height

## Current Logo Usage

The logo is currently used in:
- **Sidebar** (`frontend/src/pages/Dashboard.js`): Top of sidebar navigation
- **Login Page** (`frontend/src/pages/LoginPage.js`): Top center of login form

## Logo Styling

Current styling applies:
- **Sidebar**: `brightness-0 invert` classes (makes logo white on dark blue background)
- **Login Page**: Normal display

If your new logo needs different styling:
- **For sidebar**: You may need to adjust the CSS classes in `Dashboard.js` line 86
- **For login**: The logo should display naturally

## Testing

After replacing the logo:
1. Clear browser cache (Ctrl+Shift+R or Cmd+Shift+R)
2. Refresh the application
3. Check both sidebar and login page to ensure logo displays correctly
4. Test in both light and dark modes

## Notes

- If your logo is in a different format (SVG, JPG), you'll need to update the file extensions in:
  - `frontend/src/pages/Dashboard.js` (line 86)
  - `frontend/src/pages/LoginPage.js` (line 46)
- For SVG format, you may want to remove the `brightness-0 invert` classes if you want the logo to display in its original colors

---

**Your new logo file should replace:** `frontend/public/assets/bitai-logo.png`

