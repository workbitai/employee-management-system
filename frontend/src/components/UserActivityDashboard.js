import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { 
  Users, 
  Clock, 
  LogIn, 
  LogOut, 
  Timer, 
  Calendar,
  Activity,
  TrendingUp,
  CheckCircle,
  XCircle,
  AlertCircle,
  Square
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { toISTTimeString } from '../utils/timezone';

const UserActivityDashboard = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userActivity, setUserActivity] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (user?.role === 'ceo') {
      fetchUsersSummary();
    }
  }, [user]);

  useEffect(() => {
    if (selectedUser) {
      fetchUserActivity(selectedUser.user_id, selectedDate);
    }
  }, [selectedUser, selectedDate]);

  const fetchUsersSummary = async () => {
    try {
      const response = await api.get('/api/users/activity/summary');
      setUsers(response.data);
    } catch (error) {
      toast.error('Failed to fetch users activity');
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh user summary every 30 seconds
  useEffect(() => {
    if (user?.role === 'ceo') {
      const interval = setInterval(() => {
        fetchUsersSummary();
      }, 30000); // Refresh every 30 seconds

      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchUserActivity = async (userId, date) => {
    try {
      const response = await api.get(`/api/users/${userId}/activity`, {
        params: { date }
      });
      setUserActivity(response.data);
    } catch (error) {
      toast.error('Failed to fetch user activity details');
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return 'N/A';
    // Use IST timezone utility
    return toISTTimeString(timestamp);
  };

  const formatDuration = (hours) => {
    if (!hours) return '0h 0m';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Present':
        return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'Absent':
        return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      default:
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const handleStopUserTimer = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to stop ${userName}'s active timer?`)) {
      return;
    }

    try {
      await api.put(`/api/users/${userId}/stop-timer`);
      toast.success(`${userName}'s timer has been stopped`);
      
      // Refresh the data
      fetchUsersSummary();
      if (selectedUser && selectedUser.user_id === userId) {
        fetchUserActivity(userId, selectedDate);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to stop timer');
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (user?.role !== 'ceo') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600">Access denied. CEO only.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            User Activity Dashboard
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Monitor user attendance and work hours
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-600" />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {users.length} Active Users
          </span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left Sidebar - Users List */}
        <div className="col-span-12 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">All Users</CardTitle>
              <CardDescription>
                <Input
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="mt-2"
                />
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[600px]">
                <div className="p-4 space-y-2">
                  {filteredUsers.map((u) => (
                    <button
                      key={u.user_id}
                      onClick={() => setSelectedUser(u)}
                      className={`w-full p-4 rounded-lg text-left transition-all ${
                        selectedUser?.user_id === u.user_id
                          ? 'bg-blue-100 dark:bg-blue-900/30 border-2 border-blue-500'
                          : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border-2 border-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {u.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                            {u.role.replace('_', ' ')}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {u.is_checked_in ? (
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                          ) : (
                            <div className="w-2 h-2 bg-gray-300 rounded-full" />
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          {u.total_hours_today > 0 ? `${formatDuration(u.total_hours_today)}` : 'No hours'}
                        </span>
                        <div className="flex items-center gap-2">
                          {u.active_tasks > 0 && (
                            <>
                              <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1">
                                <Timer className="h-3 w-3" />
                                {u.active_tasks} active
                              </span>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="h-6 px-2 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStopUserTimer(u.user_id, u.name);
                                }}
                                title="Stop user's timer"
                              >
                                <Square className="h-3 w-3" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel - User Details */}
        <div className="col-span-12 lg:col-span-8">
          {selectedUser ? (
            <div className="space-y-4">
              {/* User Header */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-xl">{selectedUser.name}</CardTitle>
                      <CardDescription className="capitalize">
                        {selectedUser.role.replace('_', ' ')} 
                        {selectedUser.department && ` • ${selectedUser.department}`}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-slate-400" />
                      <Input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                        className="w-40"
                      />
                    </div>
                  </div>
                </CardHeader>
              </Card>

              {userActivity && (
                <>
                  {/* Attendance Card */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Clock className="h-5 w-5 text-blue-600" />
                        Attendance
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                          <LogIn className="h-6 w-6 text-green-600 mx-auto mb-2" />
                          <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">Check In</div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {userActivity.attendance.check_in ? formatTime(userActivity.attendance.check_in) : 'Not checked in'}
                          </div>
                        </div>
                        <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          <LogOut className="h-6 w-6 text-red-600 mx-auto mb-2" />
                          <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">Check Out</div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {userActivity.attendance.check_out ? formatTime(userActivity.attendance.check_out) : 'Not checked out'}
                          </div>
                        </div>
                        <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                          <Clock className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                          <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">Status</div>
                          <div className={`font-semibold px-2 py-1 rounded inline-block ${getStatusColor(userActivity.attendance.status)}`}>
                            {userActivity.attendance.status}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Timer Summary Card */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-purple-600" />
                        Timer Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-4 gap-4 mb-4">
                        <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                          <div className="text-2xl font-bold text-purple-600">
                            {formatDuration(userActivity.timer_summary.total_hours)}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">Total Hours</div>
                        </div>
                        <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">
                            {userActivity.timer_summary.entries_count}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">Entries</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Time Entries Card */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Timer className="h-5 w-5 text-orange-600" />
                        Work Details
                      </CardTitle>
                      <CardDescription>
                        Tasks worked on {selectedDate === new Date().toISOString().split('T')[0] ? 'today' : `on ${selectedDate}`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {userActivity.time_entries.length > 0 ? (
                        <>
                          {/* Total Hours Summary */}
                          <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Clock className="h-5 w-5 text-blue-600" />
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                  Total Completed Hours:
                                </span>
                              </div>
                              <div className="text-2xl font-bold text-blue-600">
                                {formatDuration(userActivity.timer_summary.total_hours)}
                              </div>
                            </div>
                          </div>

                          <ScrollArea className="h-[400px]">
                            <div className="space-y-3">
                              {userActivity.time_entries.map((entry, index) => (
                                <div
                                  key={entry.id || index}
                                  className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                                >
                                  <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1">
                                      <div className="font-semibold text-lg text-slate-900 dark:text-slate-100 mb-2">
                                        {entry.task_name || 'Unnamed Task'}
                                      </div>
                                      
                                      {/* Project and Module */}
                                      {(entry.project_name || entry.module_name) && (
                                        <div className="flex flex-wrap gap-2 mb-2">
                                          {entry.project_name && (
                                            <span className="inline-flex items-center px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs font-medium">
                                              📁 Project: {entry.project_name}
                                            </span>
                                          )}
                                          {entry.module_name && (
                                            <span className="inline-flex items-center px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded text-xs font-medium">
                                              📦 Module: {entry.module_name}
                                            </span>
                                          )}
                                        </div>
                                      )}

                                      {/* Task Description */}
                                      {entry.description && (
                                        <div className="mt-2 p-2 bg-slate-100 dark:bg-slate-700 rounded text-sm text-slate-700 dark:text-slate-300 border-l-2 border-blue-400">
                                          <span className="font-medium text-slate-600 dark:text-slate-400">Description: </span>
                                          {entry.description}
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="text-right ml-4">
                                      <div className="font-bold text-2xl text-blue-600 mb-1">
                                        {formatDuration(entry.duration || 0)}
                                      </div>
                                      {entry.approval_status && (
                                        <div className="flex items-center gap-1 justify-end">
                                          {entry.approval_status === 'approved' && (
                                            <span className="text-xs text-green-600 flex items-center gap-1 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded">
                                              <CheckCircle className="h-3 w-3" />
                                              Approved
                                            </span>
                                          )}
                                          {entry.approval_status === 'pending' && (
                                            <span className="text-xs text-yellow-600 flex items-center gap-1 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded">
                                              <AlertCircle className="h-3 w-3" />
                                              Pending
                                            </span>
                                          )}
                                          {entry.approval_status === 'rejected' && (
                                            <span className="text-xs text-red-600 flex items-center gap-1 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">
                                              <XCircle className="h-3 w-3" />
                                              Rejected
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  
                                  {/* Time Details */}
                                  <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400 mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
                                    <div className="flex items-center gap-4">
                                      <span className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        Start: {formatTime(entry.start_time)}
                                      </span>
                                      {entry.end_time && (
                                        <>
                                          <span>•</span>
                                          <span className="flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            End: {formatTime(entry.end_time)}
                                          </span>
                                        </>
                                      )}
                                      <span>•</span>
                                      <span className="capitalize font-medium">{entry.status || 'completed'}</span>
                                    </div>
                                    {entry.status === 'running' && (
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        className="h-7 px-3"
                                        onClick={() => handleStopUserTimer(selectedUser.user_id, selectedUser.name)}
                                        title="Stop this timer"
                                      >
                                        <Square className="h-3 w-3 mr-1" />
                                        Stop Timer
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        </>
                      ) : (
                        <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                          <Timer className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p>No time entries for this date</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          ) : (
            <Card className="h-full">
              <CardContent className="flex items-center justify-center h-[600px]">
                <div className="text-center">
                  <Users className="h-16 w-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-500 dark:text-slate-400 text-lg">
                    Select a user to view their activity
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserActivityDashboard;

