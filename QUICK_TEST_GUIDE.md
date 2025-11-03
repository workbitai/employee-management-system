# Quick Test Guide - Real-Time Messages & Desktop Notifications

## 🚀 Quick Start

### Step 1: Start the Application

```bash
# Terminal 1 - Backend
cd backend
python server.py

# Terminal 2 - Frontend
cd frontend
npm start
```

Wait for both to start, then proceed to testing.

---

## ✅ Test 1: Real-Time Messages (2 minutes)

### What You're Testing
Messages should appear **instantly** without reloading the page.

### Steps

1. **Open TWO browser windows side-by-side**
   - Window 1: Normal browser
   - Window 2: Incognito/Private window (or different browser)

2. **Login as different users**
   - Window 1: Login as User A (e.g., CEO)
   - Window 2: Login as User B (e.g., Developer)

3. **Navigate to Direct Messages**
   - Both windows: Click "Direct Messages" in sidebar

4. **Select each other**
   - Window 1 (User A): Click on User B in the user list
   - Window 2 (User B): Click on User A in the user list

5. **Send a message**
   - Window 1 (User A): Type "Hi from User A" and press Send

6. **✅ VERIFY**:
   - Window 2 (User B): Message appears **INSTANTLY** ✅
   - NO reload required ✅
   - NO delay ✅

7. **Send a reply**
   - Window 2 (User B): Type "Hi back from User B" and press Send

8. **✅ VERIFY**:
   - Window 1 (User A): Reply appears **INSTANTLY** ✅

### ✅ Expected Result
- Messages appear in **real-time** for both users
- **No page reload needed**
- Both users see their own sent messages immediately

### ❌ If It Doesn't Work
```javascript
// Open browser console (F12) and check:
// 1. Should see: "WebSocket connected"
// 2. Should see: "WebSocket message received: ..."
// 3. If not, backend might not be running
```

---

## ✅ Test 2: Desktop Notifications (2 minutes)

### What You're Testing
Notifications should appear on your desktop even when you're in another application.

### Steps

1. **Login to BitAI** (in your main browser window)

2. **Allow notifications when prompted**
   ```
   BitAI wants to show notifications
   [Block] [Allow] ← Click "Allow"
   ```

3. **Verify toggle is ON**
   - Click the bell icon 🔔 in top navigation
   - Check "Desktop Notifications" toggle
   - Should be ON (blue)

4. **Switch to another application**
   - Open Notepad, VS Code, Word, or any other app
   - Keep it in focus (active window)

5. **Have another user send you a message**
   - OR use your second browser window
   - OR ask a colleague to send you a message

6. **✅ VERIFY**:
   - Desktop notification appears on your screen ✅
   - Shows even though you're not in BitAI ✅
   - Notification format:
     ```
     BitAI
     💬 New Direct Message
     New message from [Name]
     ```

7. **Click the notification**

8. **✅ VERIFY**:
   - Browser window focuses ✅
   - Navigates to the chat automatically ✅

### ✅ Expected Result
- Notification appears **outside the browser**
- Appears even when working in **another app**
- Clicking opens BitAI and navigates to chat

### ❌ If It Doesn't Work

**Check Permission**:
```javascript
// In browser console:
Notification.permission
// Should return: "granted"
```

**If "denied"**:
1. Click lock icon in address bar
2. Find "Notifications"
3. Change from "Block" to "Allow"
4. Refresh page

**Check Toggle**:
1. Click bell icon 🔔
2. Ensure "Desktop Notifications" is ON

---

## ✅ Test 3: Group Chat Real-Time (2 minutes)

### What You're Testing
Group messages should appear instantly for all members.

### Steps

1. **Create a stream** (if you don't have one)
   - Go to Chat
   - Click + button
   - Create a stream with multiple members

2. **Open TWO browser windows**
   - Both logged in as different users
   - Both users should be members of the stream

3. **Open the same stream in both windows**

4. **User A sends a message**

5. **✅ VERIFY**:
   - User B sees the message **INSTANTLY** ✅
   - No reload needed ✅

6. **User B sends a reply**

7. **✅ VERIFY**:
   - User A sees the reply **INSTANTLY** ✅

### ✅ Expected Result
- All stream members see messages in real-time
- Works just like Slack/Discord
- No page refresh ever needed

---

## 🎯 Quick Checklist

After testing, you should have verified:

- [ ] ✅ Direct messages appear instantly
- [ ] ✅ Both sender and receiver see messages without reload
- [ ] ✅ Group/stream messages appear instantly
- [ ] ✅ Desktop notifications show when in another app
- [ ] ✅ Clicking notification navigates to chat
- [ ] ✅ Toggle can enable/disable notifications
- [ ] ✅ No console errors in browser (F12)
- [ ] ✅ Backend shows "WebSocket connected" logs

---

## 🐛 Common Issues & Solutions

### Issue: "WebSocket not connecting"

**Solution**:
```bash
# Check backend is running:
# Should see output like:
# INFO:     Application startup complete.
# INFO:     Uvicorn running on http://...

# If not running:
cd backend
python server.py
```

---

### Issue: "Messages not appearing"

**Solution 1**: Check browser console (F12)
```javascript
// Should see:
"WebSocket connected"
"WebSocket message received: ..."

// If not, refresh the page
```

**Solution 2**: Check if logged in
- WebSocket only connects when logged in
- Try logging out and back in

---

### Issue: "Desktop notifications not showing"

**Solution 1**: Check permission
```javascript
// Browser console:
Notification.permission
// Should be "granted", not "denied"
```

**Solution 2**: Check toggle
- Click bell icon 🔔
- Ensure toggle is ON (blue color)

**Solution 3**: Test basic notification
```javascript
// Browser console:
new Notification("Test", { body: "Testing" });
// Should show a notification
```

---

### Issue: "Notification appears twice"

**This is expected!**
- You receive ONE desktop notification (when tab is inactive)
- You see ONE in-app toast (when tab is active)
- This is normal behavior, not a bug

---

## 📊 What to Look For

### ✅ **Good Signs**

1. **Browser Console**:
   ```
   WebSocket connected
   WebSocket message received: {type: "dm_message", ...}
   ```

2. **Messages Behavior**:
   - Appear instantly after sending
   - No "loading" or delay
   - No need to click refresh

3. **Notifications**:
   - Pop up on desktop/taskbar
   - Show even when in VS Code/other apps
   - Clicking navigates correctly

### ❌ **Bad Signs**

1. **Browser Console**:
   ```
   WebSocket error: ...
   WebSocket disconnected
   Failed to fetch notifications
   ```

2. **Messages Behavior**:
   - Have to reload page to see messages
   - Long delay before messages appear
   - Messages don't appear at all

3. **Notifications**:
   - Nothing happens when message arrives
   - Only see in-app toast, no desktop popup
   - Permission shows as "denied"

---

## 💡 Pro Tips

### Tip 1: Use Two Browsers
- Chrome for User A
- Firefox for User B
- Easier than managing incognito windows

### Tip 2: Check Console Logs
- Press F12 to open developer tools
- Check "Console" tab
- Look for "WebSocket" messages
- Helps diagnose issues quickly

### Tip 3: Test on Different Tabs
- Open chat in one tab
- Switch to another tab (same browser)
- Send message from another user
- Desktop notification should appear

### Tip 4: Clear Browser Cache
If things aren't working:
1. Press Ctrl+Shift+Delete
2. Clear cache and cookies
3. Refresh page
4. Login again

---

## 🎉 Success Criteria

**You're done when:**
1. ✅ Messages appear instantly in chat without reload
2. ✅ Desktop notifications show when in another app
3. ✅ Clicking notifications navigates to the chat
4. ✅ No console errors
5. ✅ Both DM and group chats work in real-time

**Total testing time: ~5-10 minutes**

---

## 📞 Need Help?

**Check these files for details:**
- `REALTIME_MESSAGES_FIX.md` - Complete technical details
- `NOTIFICATION_QUICK_START.md` - Desktop notification setup
- `DESKTOP_NOTIFICATIONS_GUIDE.md` - Full notification guide

**Common Questions:**

**Q: Do I need to change any settings?**
A: No! Just allow browser notifications when prompted.

**Q: Will this work on mobile?**
A: Desktop notifications have limited mobile support. In-app real-time messages work everywhere.

**Q: Do I need to rebuild the frontend?**
A: Only if deploying to production. For development, just `npm start`.

---

**Happy Testing!** 🚀

