import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import notificationService from '../utils/notificationService';
import { Bell, TestTube, Check, X, Info } from 'lucide-react';
import { toast } from 'sonner';

/**
 * NotificationTest Component
 * A test page for desktop notifications
 * Add this route to test notifications without needing another user
 */
const NotificationTest = () => {
  const [permission, setPermission] = useState(notificationService.getPermission());

  const requestPermission = async () => {
    const granted = await notificationService.requestPermission();
    setPermission(notificationService.getPermission());
    if (granted) {
      toast.success('Notification permission granted!');
    } else {
      toast.error('Notification permission denied');
    }
  };

  const testNotification = (type, title, message) => {
    notificationService.showTypedNotification(type, title, message, {
      timeout: 10000,
      onClick: () => {
        console.log('Notification clicked!');
        toast.info('Notification was clicked!');
      }
    });
    toast.info('Desktop notification sent! Check your system notifications.');
  };

  const testGenericNotification = () => {
    notificationService.show('🔔 Generic Test Notification', {
      body: 'This is a generic test notification from BitAI',
      icon: '/assets/bitai-logo.png',
      timeout: 10000,
      onClick: () => {
        console.log('Generic notification clicked!');
      }
    });
    toast.info('Desktop notification sent!');
  };

  const notificationTests = [
    {
      type: 'dm',
      title: 'New Direct Message',
      message: 'John Doe sent you a message: "Hey, are you available for a quick call?"',
      color: 'bg-blue-500'
    },
    {
      type: 'group_message',
      title: 'New Group Message',
      message: 'New message in #general: "Meeting starts in 5 minutes"',
      color: 'bg-purple-500'
    },
    {
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: 'You have been assigned: "Implement desktop notifications"',
      color: 'bg-green-500'
    },
    {
      type: 'bug_report',
      title: 'New Bug Report',
      message: 'Bug #123: "Login page not loading on mobile devices"',
      color: 'bg-red-500'
    },
    {
      type: 'estimation_request',
      title: 'New Estimation Request',
      message: 'Please provide estimation for: "Mobile app development"',
      color: 'bg-yellow-500'
    },
    {
      type: 'project_assigned',
      title: 'Project Assigned',
      message: 'You have been assigned to project: "BitAI Enhancement Phase 2"',
      color: 'bg-indigo-500'
    },
  ];

  const getPermissionBadge = () => {
    switch (permission) {
      case 'granted':
        return (
          <div className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full">
            <Check className="h-4 w-4" />
            <span className="text-sm font-medium">Granted</span>
          </div>
        );
      case 'denied':
        return (
          <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1 rounded-full">
            <X className="h-4 w-4" />
            <span className="text-sm font-medium">Denied</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-2 text-gray-600 bg-gray-50 px-3 py-1 rounded-full">
            <Info className="h-4 w-4" />
            <span className="text-sm font-medium">Not Requested</span>
          </div>
        );
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-3 mb-2">
          <TestTube className="h-8 w-8 text-blue-600" />
          Desktop Notification Test
        </h1>
        <p className="text-gray-600">
          Test desktop notifications without needing another user. Switch to another application to see notifications appear.
        </p>
      </div>

      {/* Permission Status */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Permission Status</span>
            {getPermissionBadge()}
          </CardTitle>
          <CardDescription>
            Desktop notifications require browser permission
          </CardDescription>
        </CardHeader>
        <CardContent>
          {permission !== 'granted' && (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Click the button below to request notification permission from your browser.
              </p>
              <Button onClick={requestPermission} className="w-full sm:w-auto">
                <Bell className="h-4 w-4 mr-2" />
                Request Permission
              </Button>
            </div>
          )}
          {permission === 'granted' && (
            <div className="space-y-3">
              <p className="text-sm text-green-600 font-medium">
                ✅ Permission granted! You can now test notifications.
              </p>
              <p className="text-sm text-gray-600">
                <strong>Tip:</strong> Switch to another application (like Notepad or VS Code) and click a test button below. The notification will appear on your screen!
              </p>
            </div>
          )}
          {permission === 'denied' && (
            <div className="space-y-3">
              <p className="text-sm text-red-600 font-medium">
                ❌ Permission denied. To enable:
              </p>
              <ol className="text-sm text-gray-600 list-decimal list-inside space-y-1">
                <li>Click the lock icon in your browser's address bar</li>
                <li>Find "Notifications" in the permissions list</li>
                <li>Change from "Block" to "Allow"</li>
                <li>Refresh this page</li>
              </ol>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generic Test */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Generic Notification</CardTitle>
          <CardDescription>Test a basic desktop notification</CardDescription>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={testGenericNotification}
            disabled={permission !== 'granted'}
            variant="outline"
            className="w-full"
          >
            <Bell className="h-4 w-4 mr-2" />
            Test Generic Notification
          </Button>
        </CardContent>
      </Card>

      {/* Typed Notification Tests */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Types</CardTitle>
          <CardDescription>
            Test different notification types with realistic messages
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {notificationTests.map((test, index) => (
              <Button
                key={index}
                onClick={() => testNotification(test.type, test.title, test.message)}
                disabled={permission !== 'granted'}
                variant="outline"
                className="h-auto py-3 px-4 justify-start text-left"
              >
                <div className="flex items-start gap-3 w-full">
                  <div className={`w-2 h-2 rounded-full ${test.color} mt-1.5 flex-shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm">{test.title}</div>
                    <div className="text-xs text-gray-500 truncate">{test.message}</div>
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Instructions */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
          <Info className="h-5 w-5" />
          How to Test
        </h3>
        <ol className="text-sm text-blue-800 list-decimal list-inside space-y-1">
          <li>Ensure permission is granted (see status above)</li>
          <li>Switch to another application (e.g., Notepad, VS Code, etc.)</li>
          <li>Click one of the test buttons above</li>
          <li>A desktop notification should appear on your screen</li>
          <li>Click the notification to see it focus the browser</li>
        </ol>
      </div>

      {/* Browser Support Info */}
      <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <h3 className="font-semibold text-gray-900 mb-2">Browser Support</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-600" />
            <span>Chrome 22+</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-600" />
            <span>Firefox 22+</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-600" />
            <span>Safari 7+</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-600" />
            <span>Edge 14+</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationTest;

