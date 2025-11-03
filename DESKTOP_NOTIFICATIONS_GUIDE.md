# Desktop Notifications Guide

## Overview

BitAI now supports **desktop notifications** that appear outside the browser, similar to WhatsApp, Slack, and other messaging apps. These notifications will alert users even when they are working in other applications or browser tabs.

## Features

✅ **System-level notifications** - Appear even when user is in another app or tab  
✅ **Click-to-navigate** - Clicking a notification focuses the app and navigates to the relevant section  
✅ **User-controlled** - Users can enable/disable notifications via a toggle  
✅ **Smart display** - Shows notifications when tab is inactive  
✅ **Auto-dismiss** - Notifications auto-close after 10 seconds  
✅ **Rich content** - Includes icons, titles, and message bodies  
✅ **Multiple types** - Supports all notification types (DM, tasks, bugs, etc.)  

## How It Works

### 1. Permission Request

When a user logs in, the app automatically requests permission to show desktop notifications. The browser will show a permission prompt:

```
BitAI wants to show notifications
[Block] [Allow]
```

### 2. Notification Display

When a new notification arrives via WebSocket:

1. **In-app toast** - Shows in the bottom corner (always)
2. **Desktop notification** - Shows as system notification (when tab is inactive or always, configurable)

### 3. User Interaction

Users can:
- **Click the notification** → Opens BitAI and navigates to the relevant page
- **Dismiss the notification** → Closes the notification
- **Toggle notifications** → Enable/disable via the notification bell menu

## Implementation Details

### Files Modified

1. **`frontend/src/utils/notificationService.js`** (NEW)
   - Handles browser Notification API
   - Manages permissions
   - Shows typed notifications with icons

2. **`frontend/src/components/NotificationBell.js`** (UPDATED)
   - Integrated desktop notification service
   - Added permission request on mount
   - Added toggle for enabling/disabling
   - Shows desktop notifications on WebSocket messages

### Key Functions

#### `notificationService.requestPermission()`
Requests browser permission for notifications.

#### `notificationService.show(title, options)`
Shows a generic desktop notification.

#### `notificationService.showTypedNotification(type, title, body, options)`
Shows a notification with type-specific icon and formatting.

### Notification Types Supported

| Type | Icon | Title |
|------|------|-------|
| `dm` | 💬 | New Direct Message |
| `group_message` | 👥 | New Group Message |
| `stream_message` | #️⃣ | New Stream Message |
| `estimation_request` | ⏰ | New Estimation Request |
| `estimation_approved` | ✅ | Estimation Approved |
| `estimation_rejected` | ❌ | Estimation Rejected |
| `bug_report` | 🐛 | New Bug Report |
| `bug_assigned` | 🐛 | Bug Assigned to You |
| `bug_solved` | ✨ | Bug Solved |
| `task_assigned` | ✔️ | New Task Assigned |
| `task_updated` | 🔄 | Task Updated |
| `project_assigned` | 📁 | Project Assigned |
| `attendance_reminder` | ⏰ | Attendance Reminder |

## Usage for Users

### Enabling Desktop Notifications

1. Log in to BitAI
2. Browser will prompt for notification permission → Click **Allow**
3. Desktop notifications are now enabled

### Managing Notifications

1. Click the **bell icon** in the top navigation
2. Toggle **Desktop Notifications** switch
3. When enabled: notifications appear even when tab is inactive
4. When disabled: only in-app toasts appear

### Troubleshooting

#### Notifications Not Appearing?

**Check Permission Status:**
1. Click the lock icon in browser address bar
2. Find "Notifications" permission
3. Ensure it's set to "Allow"

**Check Browser Support:**
- Desktop notifications work in:
  - ✅ Chrome/Edge (Windows, Mac, Linux)
  - ✅ Firefox (Windows, Mac, Linux)
  - ✅ Safari (Mac only)
  - ❌ Mobile browsers (limited support)

**Check Toggle:**
- Make sure the toggle in the notification bell menu is enabled

#### Notifications Appearing When Tab is Active?

By default, notifications appear regardless of tab state. To change this behavior:

In `NotificationBell.js`, line 175:
```javascript
// Current: Always show
const shouldShow = document.hidden || true;

// Change to: Only show when tab is inactive
const shouldShow = document.hidden;
```

## Configuration Options

### Timeout Duration

Change auto-dismiss timeout (default: 10 seconds):

```javascript
notificationService.showTypedNotification(
  type,
  title,
  message,
  {
    timeout: 15000, // 15 seconds
    // ... other options
  }
);
```

### Require User Interaction

Keep notification visible until user clicks:

```javascript
{
  requireInteraction: true,
  autoClose: false,
}
```

### Custom Icons

Use custom notification icon:

```javascript
{
  icon: '/path/to/custom-icon.png',
  badge: '/path/to/badge.png',
}
```

## Browser Compatibility

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome 22+ | ✅ Full | Recommended |
| Firefox 22+ | ✅ Full | |
| Safari 7+ | ✅ Full | macOS only |
| Edge 14+ | ✅ Full | |
| Opera 25+ | ✅ Full | |
| Mobile Chrome | ⚠️ Limited | Android only |
| Mobile Safari | ❌ None | iOS restrictions |

## Security & Privacy

- **Permission Required**: Users must explicitly grant permission
- **User Control**: Users can disable notifications anytime
- **No Data Collection**: Notifications don't track user interaction
- **HTTPS Required**: Desktop notifications only work on HTTPS (or localhost)

## Testing

### Test Desktop Notifications

1. Open BitAI in one tab
2. Switch to another application (e.g., Notepad, VS Code)
3. Have another user send you a message
4. Desktop notification should appear

### Test Without Another User

Add a test button to trigger notifications:

```javascript
// Add to NotificationBell.js for testing
const testNotification = () => {
  notificationService.show(
    '🔔 Test Notification',
    {
      body: 'This is a test notification from BitAI',
      onClick: () => {
        window.focus();
        console.log('Notification clicked!');
      }
    }
  );
};
```

## Future Enhancements

Potential improvements:

1. **Sound Alerts** - Add notification sounds
2. **Custom Sounds** - Per notification type
3. **Do Not Disturb** - Quiet hours feature
4. **Notification Grouping** - Group multiple notifications
5. **Action Buttons** - Quick actions in notifications (browser support limited)
6. **Notification History** - View dismissed notifications

## API Reference

### NotificationService Methods

#### `requestPermission()`
```javascript
await notificationService.requestPermission();
// Returns: true if granted, false otherwise
```

#### `show(title, options)`
```javascript
notificationService.show('Title', {
  body: 'Message body',
  icon: '/icon.png',
  tag: 'unique-id',
  onClick: (event) => { /* handler */ },
  timeout: 10000,
});
```

#### `showTypedNotification(type, title, body, options)`
```javascript
notificationService.showTypedNotification(
  'dm',
  'New Message',
  'You have a new direct message',
  { timeout: 15000 }
);
```

#### `isSupported()`
```javascript
if (notificationService.isSupported()) {
  // Browser supports notifications
}
```

#### `getPermission()`
```javascript
const permission = notificationService.getPermission();
// Returns: 'granted', 'denied', or 'default'
```

## Deployment Notes

### Production Requirements

1. **HTTPS Required** - Desktop notifications require secure context
2. **Valid SSL Certificate** - Self-signed certificates may not work
3. **Domain Restrictions** - Some browsers restrict notifications on certain domains

### Environment Variables

No additional environment variables needed. The notification service works with existing WebSocket configuration.

## Support

For issues or questions:
1. Check browser console for errors
2. Verify HTTPS connection
3. Confirm WebSocket connection is active
4. Test with different browsers

---

**Last Updated**: November 3, 2025  
**Version**: 1.0.0

