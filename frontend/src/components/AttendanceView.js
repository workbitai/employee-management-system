import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { LogIn, LogOut as LogOutIcon, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { toISTTimeString, toISTDateString } from '../utils/timezone';
import { formatTimeHHMM } from '../utils/timeFormatter';
import { useServerTime } from '../hooks/useServerTime';

const AttendanceView = () => {
  const { user } = useAuth();
  const { getServerDate } = useServerTime(); // Use server time to handle system time changes
  const [attendance, setAttendance] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]); // For manager view: map user IDs to names
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const serverDate = getServerDate ? getServerDate() : new Date().toISOString().split('T')[0];
    return serverDate.slice(0, 7); // YYYY-MM format
  });
  const [selectedDate, setSelectedDate] = useState(() => {
    return getServerDate ? getServerDate() : new Date().toISOString().split('T')[0]; // YYYY-MM-DD format - defaults to today (server time)
  });
  const [viewMode, setViewMode] = useState('day'); // 'month' or 'day' - default to 'day' for CEO/Manager
  const isCEOOrManager = user?.role === 'manager' || user?.role === 'ceo';

  useEffect(() => {
    if (user) {
      fetchAttendance();
      // Fetch users list if manager/CEO to show names in history
      if (isCEOOrManager) {
        fetchUsers();
      }
    }
  }, [user, selectedMonth, selectedDate, viewMode]);

  const fetchAttendance = async () => {
    try {
      // For CEO/Manager, fetch all users' attendance for selected month or date
      // For regular users, fetch only their own attendance
      const params = {};
      if (isCEOOrManager) {
        if (viewMode === 'day' && selectedDate) {
          params.date = selectedDate; // Send specific date for filtering (YYYY-MM-DD)
        } else {
          params.month = selectedMonth; // Send month for filtering (YYYY-MM)
        }
        params.all_users = true; // Flag to get all users
      }
      
      const response = await api.get('/api/attendance', { params });
      setAttendance(response.data);
      
      // Get today's date in YYYY-MM-DD format using SERVER DATE (independent of system time changes)
      const today = getServerDate();
      
      // Find today's attendance record - ONLY for the current logged-in user
      // This ensures managers don't see other users' check-in/out buttons
      const todayRecord = response.data.find((att) => {
        // First check if this attendance belongs to the current user
        if (att.user_id !== user.id) {
          return false;
        }
        
        let attDateStr;
        if (typeof att.date === 'string') {
          // If date is a string, take just the date part
          attDateStr = att.date.split('T')[0];
        } else if (att.date instanceof Date || (att.date && typeof att.date.toISOString === 'function')) {
          // If it's a Date object or has toISOString method
          attDateStr = new Date(att.date).toISOString().split('T')[0];
        } else {
          // Fallback: try to parse as ISO string
          attDateStr = new Date(att.date).toISOString().split('T')[0];
        }
        return attDateStr === today;
      });
      
      setTodayAttendance(todayRecord);
    } catch (error) {
      toast.error('Failed to fetch attendance');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const getUserName = (userId) => {
    const foundUser = users.find(u => u.id === userId);
    return foundUser ? foundUser.name : 'Unknown User';
  };

  const handleCheckIn = async () => {
    try {
      await api.post('/api/attendance/checkin');
      toast.success('Checked in successfully');
      fetchAttendance();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to check in');
    }
  };

  const handleCheckOut = async () => {
    try {
      const response = await api.put('/api/attendance/checkout');
      toast.success(`Checked out successfully. Total: ${formatTimeHHMM(response.data.total_hours)}`);
      fetchAttendance();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to check out');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="attendance-view">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
          Attendance {isCEOOrManager && '- All Users'}
        </h2>
        {user && (
          <div className="flex items-center gap-4">
            {/* View Mode & Filter Selector for CEO/Manager */}
            {isCEOOrManager && (
              <div className="flex items-center gap-3">
                {/* View Mode Toggle */}
                <div className="flex gap-1 bg-slate-100 dark:bg-slate-700 p-1 rounded">
                  <button
                    onClick={() => { setViewMode('month'); setSelectedDate(''); }}
                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                      viewMode === 'month' 
                        ? 'bg-blue-900 text-white' 
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Month View
                  </button>
                  <button
                    onClick={() => { setViewMode('day'); if (!selectedDate) setSelectedDate(getServerDate()); }}
                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                      viewMode === 'day' 
                        ? 'bg-blue-900 text-white' 
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    Day View
                  </button>
                </div>
                
                {/* Month Selector */}
                {viewMode === 'month' && (
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-slate-600 dark:text-slate-400">Month:</label>
                    <input
                      type="month"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      max={getServerDate().slice(0, 7)}
                      className="px-3 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                )}
                
                {/* Date Selector */}
                {viewMode === 'day' && (
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-slate-600 dark:text-slate-400">Date:</label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      max={getServerDate()}
                      className="px-3 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                )}
              </div>
            )}
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Logged in as: <span className="font-semibold text-slate-900 dark:text-slate-100">{user.name}</span>
            </div>
          </div>
        )}
      </div>

      {/* Check In/Out Card - ONLY shows logged-in user's attendance */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 rounded-2xl p-8 text-white">
        <h3 className="text-2xl font-bold mb-4">
          {user?.role === 'manager' || user?.role === 'ceo' ? 'Your Attendance Today' : 'Today\'s Attendance'}
        </h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 mb-2">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
            {todayAttendance && (
              <div className="space-y-1">
                <p className="text-sm">
                  Check In: {toISTTimeString(todayAttendance.check_in)} IST
                </p>
                {todayAttendance.check_out && (
                  <p className="text-sm">
                    Check Out: {toISTTimeString(todayAttendance.check_out)} IST
                  </p>
                )}
                <p className="text-sm font-bold">
                  Total: {formatTimeHHMM(todayAttendance.total_hours || 0)}
                </p>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            {(!todayAttendance || todayAttendance.check_out) && (
              <Button
                onClick={handleCheckIn}
                className="bg-white dark:bg-slate-800 text-blue-900 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                size="lg"
                data-testid="checkin-button"
              >
                <LogIn className="h-5 w-5 mr-2" />
                Check In
              </Button>
            )}
            {todayAttendance && !todayAttendance.check_out && (
              <Button
                onClick={handleCheckOut}
                className="bg-white dark:bg-slate-800 text-blue-900 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                size="lg"
                data-testid="checkout-button"
              >
                <LogOutIcon className="h-5 w-5 mr-2" />
                Check Out
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Summary Cards for CEO/Manager */}
      {isCEOOrManager && (
        <div className={`grid ${viewMode === 'day' ? 'grid-cols-1 md:grid-cols-5' : 'grid-cols-1 md:grid-cols-4'} gap-4`}>
          {viewMode === 'day' && (
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="text-sm text-slate-600 dark:text-slate-400">Absent Users</div>
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {attendance.filter(a => a.status === 'absent').length}
              </div>
            </div>
          )}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              {viewMode === 'day' ? 'Users Present' : 'Total Records'}
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{attendance.length}</div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-600 dark:text-slate-400">Checked In</div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {attendance.filter(a => a.check_in).length}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-600 dark:text-slate-400">Checked Out</div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {attendance.filter(a => a.check_out).length}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              {viewMode === 'day' ? 'Total Hours' : 'Avg Hours/Day'}
            </div>
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {attendance.length > 0 
                ? viewMode === 'day'
                  ? `${attendance.reduce((sum, a) => sum + (a.total_hours || 0), 0).toFixed(1)}h`
                  : `${(attendance.reduce((sum, a) => sum + (a.total_hours || 0), 0) / attendance.filter(a => a.total_hours > 0).length || 0).toFixed(1)}h`
                : '0.0h'}
            </div>
          </div>
        </div>
      )}

      {/* Attendance History */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-slate-100">
            {isCEOOrManager 
              ? viewMode === 'day'
                ? `All Users Attendance - ${new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`
                : `All Users Attendance - ${new Date(selectedMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
              : 'Attendance History'}
          </h3>
          {isCEOOrManager && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {viewMode === 'day'
                ? `Showing ${attendance.length} user(s) attendance for ${new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`
                : `Showing ${attendance.length} attendance records for selected month (sorted by date - newest first)`}
            </p>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-700/50">
              <tr>
                {(user?.role === 'manager' || user?.role === 'ceo') && (
                  <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Employee</th>
                )}
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Date</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Check In</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Check Out</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Total Hours</th>
                {(user?.role === 'manager' || user?.role === 'ceo') && (
                  <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Active</th>
                )}
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Status</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                // Sort attendance for day view: absent users first, then present users
                const displayAttendance = isCEOOrManager && viewMode === 'day' && users.length > 0
                  ? [...attendance].sort((a, b) => {
                      // Absent users come first
                      if (a.status === 'absent' && b.status !== 'absent') return -1;
                      if (a.status !== 'absent' && b.status === 'absent') return 1;
                      
                      // Within same status, sort by user name
                      const nameA = getUserName(a.user_id).toLowerCase();
                      const nameB = getUserName(b.user_id).toLowerCase();
                      return nameA.localeCompare(nameB);
                    })
                  : attendance;
                
                return displayAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={isCEOOrManager ? 7 : 5} className="p-8 text-center text-slate-500 dark:text-slate-400">
                      {isCEOOrManager 
                        ? viewMode === 'day' 
                          ? `No attendance records found for ${new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`
                          : 'No attendance records found for selected month'
                        : 'No attendance records found for this period'}
                    </td>
                  </tr>
                ) : (
                  displayAttendance.map((att) => (
                <tr 
                  key={att.id} 
                  className={`border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30 ${
                    att.status === 'absent' ? 'bg-red-50/50 dark:bg-red-900/10' : ''
                  }`}
                  data-testid={`attendance-${att.id}`}
                >
                  {(user?.role === 'manager' || user?.role === 'ceo') && (
                    <td className="p-4">
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {getUserName(att.user_id)}
                      </span>
                    </td>
                  )}
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                      <span className="text-slate-900 dark:text-slate-100">
                        {new Date(att.date).toLocaleDateString()}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">
                    {att.status === 'absent' ? '-' : (att.check_in ? `${toISTTimeString(att.check_in)} IST` : '-')}
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">
                    {att.status === 'absent' ? '-' : (att.check_out ? `${toISTTimeString(att.check_out)} IST` : '-')}
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">
                    {att.status === 'absent' ? '-' : (att.total_hours > 0 ? formatTimeHHMM(att.total_hours) : '-')}
                  </td>
                  {(user?.role === 'manager' || user?.role === 'ceo') && (
                    <td className="p-4">
                      {att.status === 'absent' ? (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          Inactive
                        </span>
                      ) : att.check_in && !att.check_out ? (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                          Active
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          Inactive
                        </span>
                      )}
                    </td>
                  )}
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      att.status === 'present' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                    }`}>
                      {att.status}
                    </span>
                  </td>
                </tr>
                  ))
                );
              })()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;
