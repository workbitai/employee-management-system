import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { LogIn, LogOut as LogOutIcon, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const AttendanceView = () => {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchAttendance();
    }
  }, [user]);

  const fetchAttendance = async () => {
    try {
      const response = await api.get('/api/attendance');
      setAttendance(response.data);
      
      // Get today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split('T')[0];
      
      // Find today's attendance record - handle both string and date object formats
      const todayRecord = response.data.find((att) => {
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
      toast.success(`Checked out successfully. Total: ${response.data.total_hours.toFixed(2)}h`);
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
          Attendance
        </h2>
        {user && (
          <div className="text-sm text-slate-600 dark:text-slate-400">
            Logged in as: <span className="font-semibold text-slate-900 dark:text-slate-100">{user.name}</span>
          </div>
        )}
      </div>

      {/* Check In/Out Card */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 rounded-2xl p-8 text-white">
        <h3 className="text-2xl font-bold mb-4">Today's Attendance</h3>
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
                  Check In: {new Date(todayAttendance.check_in).toLocaleTimeString()}
                </p>
                {todayAttendance.check_out && (
                  <>
                    <p className="text-sm">
                      Check Out: {new Date(todayAttendance.check_out).toLocaleTimeString()}
                    </p>
                    <p className="text-sm font-bold">
                      Total: {todayAttendance.total_hours.toFixed(2)}h
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="flex gap-3">
            {!todayAttendance && (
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

      {/* Attendance History */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-slate-900 dark:text-slate-100">Attendance History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-700/50">
              <tr>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Date</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Check In</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Check Out</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Total Hours</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Status</th>
              </tr>
            </thead>
            <tbody>
              {attendance.slice(0, 10).map((att) => (
                <tr key={att.id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30" data-testid={`attendance-${att.id}`}>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                      <span className="text-slate-900 dark:text-slate-100">
                        {new Date(att.date).toLocaleDateString()}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">
                    {new Date(att.check_in).toLocaleTimeString()}
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">
                    {att.check_out ? new Date(att.check_out).toLocaleTimeString() : '-'}
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">
                    {att.total_hours > 0 ? `${att.total_hours.toFixed(2)}h` : '-'}
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      att.status === 'present' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                    }`}>
                      {att.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;
