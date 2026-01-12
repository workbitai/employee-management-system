/**
 * Browser Desktop Notification Service
 * Handles system-level notifications that appear outside the browser
 */

class NotificationService {
  constructor() {
    this.permission = 'default';
    this.notificationSound = null;
  }

  /**
   * Request permission for desktop notifications
   * Should be called on user interaction (e.g., login, button click)
   */
  async requestPermission() {
    if (!('Notification' in window)) {
      console.warn('This browser does not support desktop notifications');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      this.permission = permission;
      return permission === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  /**
   * Check if notifications are supported and permitted
   */
  isSupported() {
    return 'Notification' in window;
  }

  /**
   * Check current permission status
   */
  getPermission() {
    if (!this.isSupported()) return 'denied';
    return Notification.permission;
  }

  /**
   * Show a desktop notification
   * @param {string} title - Notification title
   * @param {Object} options - Notification options
   * @param {string} options.body - Notification body text
   * @param {string} options.icon - Icon URL
   * @param {string} options.tag - Unique tag to prevent duplicates
   * @param {boolean} options.requireInteraction - Keep notification until user interacts
   * @param {Function} options.onClick - Click handler
   * @param {Object} options.data - Additional data to pass to click handler
   */
  async show(title, options = {}) {
    // Check browser support
    if (!this.isSupported()) {
      console.warn('Desktop notifications not supported');
      return null;
    }

    // Check permission
    const permission = this.getPermission();
    if (permission === 'denied') {
      console.warn('Notification permission denied');
      return null;
    }

    // Request permission if not granted
    if (permission !== 'granted') {
      const granted = await this.requestPermission();
      if (!granted) {
        console.warn('User denied notification permission');
        return null;
      }
    }

    try {
      // Try to use local icon, fallback to no icon if not available
      let iconUrl = null;
      
      // Try different icon paths
      const possiblePaths = [
        `${window.location.origin}/assets/bitai-logo.png`,
        `${window.location.origin}/bitai-logo.png`,
        `${window.location.origin}/logo192.png`,
        `${window.location.origin}/favicon.ico`
      ];
      
      // Use the first path (we'll handle 404 gracefully)
      iconUrl = possiblePaths[0];
      
      console.log('🖼️ Notification icon URL:', iconUrl);
      
      // Default options - icon is optional, notification will work without it
      const defaultOptions = {
        body: options.body || '',
        tag: options.tag || `notification-${Date.now()}`,
        requireInteraction: options.requireInteraction || false,
        silent: options.silent || false,
        data: options.data || {},
        timestamp: Date.now(),
      };
      
      // Only add icon if explicitly provided or use a data URL as fallback
      if (options.icon) {
        defaultOptions.icon = options.icon;
      }
      // Don't add icon by default to avoid 404 errors
      // Notification will work without icon

      // Add image if provided
      if (options.image) {
        defaultOptions.image = options.image;
      }

      // Add actions if provided (for supported browsers)
      if (options.actions && Array.isArray(options.actions)) {
        defaultOptions.actions = options.actions;
      }

      // Create notification
      console.log('🔔 Creating Notification with:', { title, options: defaultOptions });
      const notification = new Notification(title, defaultOptions);
      console.log('✅ Notification object created:', notification);

      // Handle click event
      notification.onclick = (event) => {
        event.preventDefault();
        window.focus(); // Focus the browser window
        
        if (options.onClick) {
          options.onClick(event, notification);
        }
        
        notification.close();
      };

      // Handle close event
      notification.onclose = () => {
        if (options.onClose) {
          options.onClose();
        }
      };

      // Handle error event
      notification.onerror = (error) => {
        console.error('Notification error:', error);
        if (options.onError) {
          options.onError(error);
        }
      };

      // Auto-close after specified time (default: 10 seconds)
      if (options.autoClose !== false) {
        const timeout = options.timeout || 10000;
        setTimeout(() => {
          notification.close();
        }, timeout);
      }

      // Play sound if enabled
      if (options.sound && !options.silent) {
        this.playSound(options.sound);
      }

      return notification;
    } catch (error) {
      console.error('Error showing notification:', error);
      return null;
    }
  }

  /**
   * Play notification sound
   * @param {string} soundUrl - URL to sound file
   */
  playSound(soundUrl = '/assets/notification-sound.mp3') {
    try {
      if (!this.notificationSound) {
        this.notificationSound = new Audio(soundUrl);
        this.notificationSound.volume = 0.5;
      }
      this.notificationSound.play().catch(err => {
        console.warn('Could not play notification sound:', err);
      });
    } catch (error) {
      console.warn('Error playing notification sound:', error);
    }
  }

  /**
   * Show notification with icon based on notification type
   */
  showTypedNotification(notificationType, title, body, options = {}) {
    const icons = {
      dm: '💬',
      group_message: '👥',
      stream_message: '#️⃣',
      estimation_request: '⏰',
      estimation_approved: '✅',
      estimation_rejected: '❌',
      bug_report: '🐛',
      bug_assigned: '🐛',
      bug_solved: '✨',
      bug_updated: '🔄',
      task_assigned: '✔️',
      task_updated: '🔄',
      task_completed: '✅',
      project_assigned: '📁',
      project_created: '🆕',
      report_submitted: '📊',
      attendance_reminder: '⏰',
      default: '🔔',
    };

    const emoji = icons[notificationType] || icons.default;
    const formattedTitle = `${emoji} ${title}`;

    return this.show(formattedTitle, {
      ...options,
      body,
      tag: `${notificationType}-${Date.now()}`,
    });
  }

  /**
   * Clear all notifications with a specific tag
   */
  clearByTag(tag) {
    // Note: There's no standard API to clear notifications by tag
    // This is browser-dependent and may not work in all browsers
    console.log(`Attempting to clear notifications with tag: ${tag}`);
  }
}

// Create and export singleton instance
const notificationService = new NotificationService();

export default notificationService;

