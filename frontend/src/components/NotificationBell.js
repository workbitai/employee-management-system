import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useWebSocket } from '@/context/WebSocketContext';
import { useNavigate } from 'react-router-dom';
import api, { safeGet } from '../api';
import { Bell, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { toast } from 'sonner';
import notificationService from '../utils/notificationService';

const NotificationBell = () => {
  const { user } = useAuth();
  const { messages: wsMessages } = useWebSocket();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]); // always use [] as default
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [desktopNotificationsEnabled, setDesktopNotificationsEnabled] = useState(() => {
    // Load preference from localStorage, default to true
    const saved = localStorage.getItem('desktopNotificationsEnabled');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const fetchNotifications = useCallback(async () => {
    try {
      const list = await safeGet('/api/notifications');
      // Handle both array response and object with items property
      if (Array.isArray(list)) {
        setNotifications(list);
      } else if (Array.isArray(list?.items)) {
        setNotifications(list.items);
      } else {
        setNotifications([]);
      }
    } catch (error) {
      if (error?.response?.status !== 404) {
        console.error('Failed to fetch notifications', error);
      }
      setNotifications([]); // fallback on error
    }
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const countData = await safeGet('/api/notifications/unread-count');
      setUnreadCount(Number(countData?.count) || 0);
    } catch (error) {
      if (error?.response?.status !== 404) {
        console.error('Failed to fetch unread count', error);
      }
      setUnreadCount(0); // fallback on error
    }
  }, []);
  const params = new URLSearchParams();
  const handleNotificationClick = useCallback(async (notification) => {
    setOpen(false);

    // Mark as read first (non-blocking)
    if (!notification.is_read) {
      handleMarkAsRead(notification.id).catch(err => console.error('Failed to mark as read:', err));
    }

    // Navigation handling
    const notificationType = notification.notification_type;
    const referenceId = notification.reference_id;

    switch (notificationType) {
      case 'estimation_request':
      case 'estimation_approved':
      case 'estimation_rejected':
        navigate('/estimation-requests');
        break;
      case 'dm':
        if (notification.sender_id) {
          if (referenceId) {
            navigate(`/dm?user=${notification.sender_id}&msg=${referenceId}`);
          } else {
            navigate(`/dm?user=${notification.sender_id}`);
          }
        } else {
          navigate('/dm');
        }
        break;
      // case 'group_message':
      //   if (referenceId) {
      //     navigate(`/chat?group=${referenceId}`);
      //   } else {
      //     navigate('/chat');
      //   }
      //   break;
      // case 'stream_message':
      //   if (referenceId) {
      //     navigate(`/chat?stream=${referenceId}`);
      //   } else {
      //     navigate('/chat');
      //   }
      //   break;
      case 'group_message':
      case 'stream_message':
        if (referenceId) {
          // Important: tab=groups add kar rahe hain taaki component groups tab pe switch kare
          navigate(`/dm?group=${referenceId}&tab=groups`);
          // Agar alag route chahiye to: navigate(`/chat?group=${referenceId}`);
        } else {
          navigate('/dm?tab=groups');
        }
        break;
      case 'bug_report':
      case 'bug_assigned':
      case 'bug_solved':
      case 'bug_updated':
        navigate('/bugs');
        break;
      case 'task_assigned':
      case 'task_updated':
      case 'task_completed':
        navigate('/tasks');
        break;
      case 'project_assigned':
      case 'project_created':
        navigate('/projects');
        break;
      case 'report_submitted':
      case 'daily_report':
        navigate('/reports');
        break;
      case 'attendance_reminder':
        navigate('/attendance');
        break;
      case 'attendance_update':
        navigate('/attendance');
        break;
      default:
        console.log('Unknown notification type:', notificationType);
        break;
    }
  }, [navigate]);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      fetchUnreadCount();
      // Request desktop notification permission on component mount
      requestNotificationPermission();

      // Auto-poll notifications every 10 seconds to ensure prompt header updates
      const interval = setInterval(() => {
        fetchNotifications();
        fetchUnreadCount();
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [user, fetchNotifications, fetchUnreadCount]);

  const requestNotificationPermission = async () => {
    if (notificationService.getPermission() === 'default') {
      await notificationService.requestPermission();
    }
  };

  useEffect(() => {
    if (wsMessages.length > 0) {
      const latestMessage = wsMessages[wsMessages.length - 1];
      if (latestMessage.type === 'notification' && latestMessage.notification) {
        const notification = latestMessage.notification;
        setNotifications((prev) => {
          const isDuplicate = prev.some(n => n.id === notification.id);
          if (isDuplicate) return prev;
          return [notification, ...prev];
        });
        setUnreadCount((prev) => prev + 1);

        // Show in-app toast notification
        toast.info(notification.message, {
          action: {
            label: 'View',
            onClick: () => handleNotificationClick(notification)
          }
        });

        // Show desktop notification (works even when tab is not focused)
        showDesktopNotification(notification);

        fetchNotifications();
        fetchUnreadCount();
      }
    }
  }, [wsMessages, handleNotificationClick, fetchNotifications, fetchUnreadCount]);

  // const showDesktopNotification = (notification) => {
  //   console.log('🔔 showDesktopNotification called:', {
  //     notification,
  //     enabled: desktopNotificationsEnabled,
  //     permission: Notification.permission
  //   });

  //   // Check if desktop notifications are enabled by user
  //   if (!desktopNotificationsEnabled) {
  //     console.log('❌ Desktop notifications disabled by user');
  //     return;
  //   }

  //   // Check browser permission
  //   if (Notification.permission !== 'granted') {
  //     console.log('❌ Browser notification permission not granted:', Notification.permission);
  //     return;
  //   }

  //   // Always show desktop notifications (even when tab is active for testing)
  //   const shouldShow = true; // Always show for testing
  //   console.log('📊 Should show notification:', shouldShow);

  //   if (shouldShow) {
  //     const notificationTitle = getNotificationTitle(notification.notification_type);
  //     console.log('✅ Showing desktop notification:', notificationTitle);

  //     try {
  //       notificationService.showTypedNotification(
  //         notification.notification_type,
  //         notificationTitle,
  //         notification.message,
  //         {
  //           requireInteraction: false,
  //           timeout: 10000, // Auto-close after 10 seconds
  //           onClick: (event) => {
  //             // Focus window and navigate when notification is clicked
  //             window.focus();
  //             handleNotificationClick(notification);
  //           },
  //           data: {
  //             notificationId: notification.id,
  //             type: notification.notification_type,
  //             referenceId: notification.reference_id
  //           }
  //         }
  //       );
  //     } catch (error) {
  //       console.error('❌ Error showing desktop notification:', error);
  //     }
  //   }
  // };



  const showDesktopNotification = (notification) => {
    console.log('🔔 showDesktopNotification called:', {
      notification,
      enabled: desktopNotificationsEnabled,
      permission: Notification.permission
    });

    if (!desktopNotificationsEnabled) {
      console.log('❌ Desktop notifications disabled by user');
      return;
    }

    if (Notification.permission !== 'granted') {
      console.log('❌ Browser notification permission not granted:', Notification.permission);
      return;
    }

    const shouldShow = true;

    if (shouldShow) {
      const notificationTitle = getNotificationTitle(notification.notification_type);
      console.log('✅ Showing desktop notification:', notificationTitle);

      try {
        notificationService.showTypedNotification(
          notification.notification_type,
          notificationTitle,
          notification.message,
          {
            requireInteraction: false,
            timeout: 10000, 
            onClick: (event) => {
              // 🎯 1. Electron को बोलेंगे कि ऐप को बैकग्राउंड से स्क्रीन के सामने लाए
              if (window.electronAPI && window.electronAPI.focusApp) {
                window.electronAPI.focusApp();
              } else {
                window.focus(); // वेब ब्राउज़र बैकअप के लिए
              }

              // 🎯 2. अब रिएक्ट राउटर का इस्तेमाल करके सही पेज पर रीडायरेक्ट करें
              handleNotificationClick(notification);
            },
            data: {
              notificationId: notification.id,
              type: notification.notification_type,
              referenceId: notification.reference_id
            }
          }
        );
      } catch (error) {
        console.error('❌ Error showing desktop notification:', error);
      }
    }
  };




  
  const toggleDesktopNotifications = async () => {
    if (!desktopNotificationsEnabled) {
      // Enabling - request permission
      const granted = await notificationService.requestPermission();
      if (granted) {
        setDesktopNotificationsEnabled(true);
        localStorage.setItem('desktopNotificationsEnabled', 'true');
        toast.success('Desktop notifications enabled');
      } else {
        toast.error('Desktop notifications permission denied. Please allow notifications in your browser settings.');
      }
    } else {
      // Disabling
      setDesktopNotificationsEnabled(false);
      localStorage.setItem('desktopNotificationsEnabled', 'false');
      toast.info('Desktop notifications disabled');
    }
  };

  const getNotificationTitle = (type) => {
    switch (type) {
      case 'dm':
        return 'New Direct Message';
      case 'group_message':
        return 'New Group Message';
      case 'stream_message':
        return 'New Stream Message';
      case 'estimation_request':
        return 'New Estimation Request';
      case 'estimation_approved':
        return 'Estimation Approved';
      case 'estimation_rejected':
        return 'Estimation Rejected';
      case 'bug_report':
        return 'New Bug Report';
      case 'bug_assigned':
        return 'Bug Assigned to You';
      case 'bug_solved':
        return 'Bug Solved';
      case 'bug_updated':
        return 'Bug Updated';
      case 'task_assigned':
        return 'New Task Assigned';
      case 'task_updated':
        return 'Task Updated';
      case 'task_completed':
        return 'Task Completed';
      case 'project_assigned':
        return 'Project Assigned';
      case 'project_created':
        return 'New Project Created';
      case 'report_submitted':
        return 'Report Submitted';
      case 'daily_report':
        return 'New Daily Report';
      case 'attendance_reminder':
        return 'Attendance Reminder';
      case 'attendance_update':
        return 'Attendance Reminder';
      default:
        return 'BitAI Notification';
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await api.put(`/api/notifications/${notificationId}/read`);
      setNotifications((prev) => prev.map((n) => n.id === notificationId ? { ...n, is_read: true } : n));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      fetchNotifications();
      fetchUnreadCount();
    } catch (error) {
      if (error?.response?.status !== 404) {
        console.error('Failed to mark as read', error);
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/api/notifications/mark-all-read');
      fetchNotifications();
      fetchUnreadCount();
    } catch (error) {
      if (error?.response?.status !== 404) {
        console.error('Failed to mark all as read', error);
      }
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'dm':
        return '💬';
      case 'group_message':
        return '👥';
      case 'stream_message':
        return '#️⃣';
      case 'estimation_request':
      case 'estimation_approved':
      case 'estimation_rejected':
        return '⏰';
      case 'bug_report':
      case 'bug_solved':
        return '🐛';
      case 'task_assigned':
      case 'task_updated':
        return '✔️';
      case 'project_assigned':
        return '📁';
      case 'attendance_update':
        return '⏰';
      case 'report_submitted':
      case 'daily_report':
        return '📝';
      default:
        return '🔔';
    }
  };

  // For display: always use array-safe checks
  const displayCount = Number.isFinite(unreadCount) ? unreadCount : (Array.isArray(notifications) ? notifications.length : 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="relative"
          data-testid="notification-bell"
        >
          <Bell className="h-5 w-5" />
          {displayCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
              {displayCount > 9 ? '9+' : displayCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-bold text-slate-900">Notifications</h3>
          {displayCount > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleMarkAllRead}
              className="text-xs"
              data-testid="mark-all-read"
            >
              Mark all read
            </Button>
          )}
        </div>
        <div className="flex items-center justify-between p-3 border-b bg-slate-50">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-slate-600" />
            <span className="text-sm text-slate-700">Desktop Notifications</span>
          </div>
          <Switch
            checked={desktopNotificationsEnabled}
            onCheckedChange={toggleDesktopNotifications}
            className="data-[state=checked]:bg-blue-600"
          />
        </div>
        <ScrollArea className="h-96">
          <div className="p-2">
            {(!notifications || notifications.length === 0) ? (
              <div className="text-center py-8 text-slate-500">
                <Bell className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No notifications</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <button
                  key={notif.id}
                  onClick={() => {
                    handleNotificationClick(notif);
                  }}
                  className={`w-full text-left p-3 rounded-lg hover:bg-slate-100 transition-colors mb-1 cursor-pointer ${!notif.is_read ? 'bg-blue-50 border-l-2 border-blue-600' : 'hover:bg-slate-50'
                    }`}
                  data-testid={`notification-${notif.id}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl flex-shrink-0">{getNotificationIcon(notif.notification_type)}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${!notif.is_read ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                        {notif.message}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(notif.created_at).toLocaleString()}
                      </p>
                    </div>
                    {!notif.is_read && (
                      <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1"></div>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
