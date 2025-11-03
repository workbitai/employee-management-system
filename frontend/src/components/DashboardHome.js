import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Users, FolderKanban, CheckCircle, Clock, TrendingUp, AlertCircle } from 'lucide-react';
import ModuleDashboard from '@/components/ModuleDashboard';
import { safeGet } from '../api';

const DashboardHome = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [workHoursData, setWorkHoursData] = useState(null);
  const [loading, setLoading] = useState(true);
  const isCEO = user?.role === 'ceo';

  useEffect(() => {
    fetchStats();
    if (!isCEO) {
      fetchWorkHoursData();
    }
    // Auto-refresh stats every 30 seconds
    const interval = setInterval(() => {
      fetchStats();
      if (!isCEO) {
        fetchWorkHoursData();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [isCEO]);

  const fetchStats = async () => {
    try {
      const response = await safeGet('/api/dashboard/stats');
      setStats(response || {});
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      setStats({});
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkHoursData = async () => {
    try {
      const response = await safeGet('/api/dashboard/work-hours');
      setWorkHoursData(response || null);
    } catch (error) {
      console.error('Failed to fetch work hours data:', error);
      setWorkHoursData(null);
    }
  };

  // CEO Dashboard - Original View (unchanged)
  if (isCEO) {
    const getStatCards = () => {
      return [
        { label: 'Total Users', value: stats.total_users || 0, icon: Users, color: 'bg-blue-500' },
        { label: 'Total Projects', value: stats.total_projects || 0, icon: FolderKanban, color: 'bg-green-500' },
        { label: 'Active Projects', value: stats.active_projects || 0, icon: CheckCircle, color: 'bg-purple-500' },
        { label: 'Total Modules', value: stats.total_modules || 0, icon: Clock, color: 'bg-orange-500' },
      ];
    };

    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
        </div>
      );
    }

    return (
      <div className="space-y-6" data-testid="dashboard-home">
        {/* Welcome Message */}
        <div className="bg-gradient-to-r from-blue-900 to-blue-700 dark:from-blue-800 dark:to-blue-600 rounded-2xl p-8 text-white">
          <h2 className="text-3xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Welcome back, {user?.name}!
          </h2>
          <p className="text-blue-100 dark:text-blue-200">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {getStatCards().map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 card-hover"
                data-testid={`stat-card-${index}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`${stat.color} rounded-lg p-3`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                </div>
                <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">{stat.label}</h3>
                <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{stat.value}</p>
              </div>
            );
          })}
        </div>

        {/* Quick Info */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4" style={{ fontFamily: 'Space Grotesk' }}>
            Quick Info
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
              <span className="text-slate-600 dark:text-slate-300">Role</span>
              <span className="font-medium text-slate-900 dark:text-slate-100 capitalize">{user?.role?.replace('_', ' ')}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
              <span className="text-slate-600 dark:text-slate-300">Department</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{user?.department || 'N/A'}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
              <span className="text-slate-600 dark:text-slate-300">Email</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{user?.email}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Non-CEO Dashboard - New Work Hours View
  if (loading || !workHoursData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
      </div>
    );
  }

  const { summary, chart_data, calendar_data, month_name } = workHoursData;
  // Calculate max hours for chart scaling - use logged_total for display
  const maxLoggedValue = Math.max(...chart_data.map(d => Math.max(d.required || 0, d.logged_total || 0)), 0);
  const maxHours = Math.max(maxLoggedValue, 12); // Minimum 12 for better visualization

  // Get day labels for calendar
  const getDayLabels = () => {
    return ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  };

  // Get first day of month and number of days
  const getCalendarStartDate = () => {
    const date = new Date(workHoursData.year, workHoursData.month - 1, 1);
    return date.getDay(); // 0 = Sunday, 1 = Monday, etc.
  };

  const startDay = getCalendarStartDate();
  const daysInMonth = chart_data.length;

  return (
    <div className="space-y-6" data-testid="dashboard-home">
      {/* Welcome Message */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 rounded-2xl p-8 text-white">
        <h2 className="text-3xl font-bold mb-2" style={{ fontFamily: 'Space Grotesk' }}>
          Welcome back, {user?.name}!
        </h2>
        <p className="text-blue-100">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Required Hours */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-500 rounded-lg p-3">
              <Clock className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Required Hours</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{summary.required_hours}h</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{summary.working_days} working days</p>
        </div>

        {/* Completed Hours */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-500 rounded-lg p-3">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Completed Hours</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{summary.completed_hours}h</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{summary.completion_percentage}% complete</p>
          <div className="mt-3 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 transition-all"
              style={{ width: `${Math.min(summary.completion_percentage, 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Remaining Hours */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-500 rounded-lg p-3">
              <AlertCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Remaining Hours</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{summary.remaining_hours}h</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Keep going!</p>
        </div>

        {/* Overtime Hours */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-500 rounded-lg p-3">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Overtime Hours</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{summary.overtime_hours}h</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Extra work logged</p>
        </div>
      </div>

      {/* Chart and Calendar Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Work Hours Chart */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="h-5 w-5 text-blue-900 dark:text-blue-400" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
              Monthly Work Hours
            </h3>
          </div>
          <div className="relative h-64">
            {/* Chart */}
            {chart_data.length === 0 || maxHours === 0 ? (
              <div className="flex items-center justify-center h-full text-slate-400 dark:text-slate-500">
                <div className="text-center">
                  <TrendingUp className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No timer data available</p>
                  <p className="text-xs mt-1">Start a timer to see your work hours chart</p>
                </div>
              </div>
            ) : (
              <div className="relative h-full flex items-end justify-between gap-0.5 px-2" style={{ height: '200px' }}>
                {chart_data.map((day, index) => {
                  const requiredHours = day.required || 0;
                  const loggedHours = day.logged_total || 0; // Use total (approved + pending) for display
                  const requiredHeight = maxHours > 0 ? (requiredHours / maxHours) * 100 : 0;
                  const loggedHeight = maxHours > 0 ? (loggedHours / maxHours) * 100 : 0;
                  
                  return (
                    <div key={index} className="flex-1 flex flex-col items-center justify-end gap-1 relative" style={{ height: '200px' }}>
                      {/* Bars container - side by side */}
                      <div className="w-full flex items-end justify-center gap-1" style={{ height: '200px' }}>
                        {/* Required bar (blue) - show if it's a working day */}
                        <div
                          className={`rounded-t ${requiredHours > 0 ? 'bg-blue-300' : 'bg-transparent'}`}
                          style={{ 
                            width: '45%',
                            height: requiredHours > 0 ? `${Math.min(requiredHeight, 100)}%` : '0%',
                            minHeight: requiredHours > 0 ? '2px' : '0px',
                            maxHeight: '100%'
                          }}
                          title={`Day ${day.day}: Required ${requiredHours}h`}
                        ></div>
                        {/* Logged bar (green) - show if timer was tracked */}
                        <div
                          className={`rounded-t ${loggedHours > 0 ? 'bg-green-500' : 'bg-transparent'}`}
                          style={{ 
                            width: '45%',
                            height: loggedHours > 0 ? `${Math.min(loggedHeight, 100)}%` : '0%',
                            minHeight: loggedHours > 0 ? '2px' : '0px',
                            maxHeight: '100%'
                          }}
                          title={`Day ${day.day}: Logged ${loggedHours.toFixed(1)}h${day.pending > 0 ? ` (${day.logged.toFixed(1)}h approved, ${day.pending.toFixed(1)}h pending)` : ''}`}
                        ></div>
                      </div>
                      {/* Day number - show every 5th day or if there's data */}
                      {(day.day % 5 === 0 || loggedHours > 0 || requiredHours > 0) && (
                        <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">{day.day}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {/* Y-axis labels - only show if chart has data */}
            {chart_data.length > 0 && maxHours > 0 && (
              <>
                {/* Horizontal line at 9 hours */}
                {maxHours >= 9 && (
                  <div
                    className="absolute left-0 right-0 border-t border-dashed border-slate-300 dark:border-slate-600 z-0"
                    style={{ bottom: `${(9 / Math.max(maxHours, 12)) * 200}px` }}
                  ></div>
                )}
                {/* Y-axis labels */}
                <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-xs text-slate-500 dark:text-slate-400 pr-2 pointer-events-none">
                  {[12, 9, 6, 3, 0].filter(val => val <= maxHours).map((val) => (
                    <span key={val}>{val}</span>
                  ))}
                </div>
                {/* X-axis label */}
                <div className="absolute bottom-0 left-0 right-0 text-center text-xs text-slate-500 dark:text-slate-400 -mb-6">
                  Days
                </div>
              </>
            )}
          </div>
          {/* Legend */}
          <div className="flex gap-4 justify-center mt-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-300 rounded"></div>
              <span className="text-sm text-slate-600 dark:text-slate-300">Required</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span className="text-sm text-slate-600 dark:text-slate-300">Logged</span>
            </div>
          </div>
        </div>

        {/* Calendar */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2 mb-6">
            <Clock className="h-5 w-5 text-blue-900 dark:text-blue-400" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
              {month_name}
            </h3>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {/* Day headers */}
            {getDayLabels().map((day, index) => (
              <div key={index} className="text-center text-xs font-semibold text-slate-600 dark:text-slate-400 py-2">
                {day}
              </div>
            ))}
            {/* Empty cells for days before month starts */}
            {Array.from({ length: startDay }).map((_, index) => (
              <div key={`empty-${index}`} className="aspect-square"></div>
            ))}
            {/* Calendar days */}
            {Array.from({ length: daysInMonth }).map((_, index) => {
              const day = index + 1;
              const dayData = calendar_data[day] || { type: 'regular', hours: 0 };
              const bgColor =
                dayData.type === 'sunday'
                  ? 'bg-slate-200 dark:bg-slate-700'
                  : dayData.type === 'holiday'
                  ? 'bg-yellow-100 dark:bg-yellow-900/30'
                  : dayData.type === 'worked'
                  ? 'bg-green-100 dark:bg-green-900/30'
                  : 'bg-white dark:bg-slate-900/50';
              const textColor =
                dayData.type === 'sunday'
                  ? 'text-slate-600 dark:text-slate-400'
                  : dayData.type === 'holiday'
                  ? 'text-yellow-800 dark:text-yellow-300'
                  : dayData.type === 'worked'
                  ? 'text-green-800 dark:text-green-300'
                  : 'text-slate-900 dark:text-slate-100';

              return (
                <div
                  key={day}
                  className={`aspect-square border border-slate-200 dark:border-slate-700 rounded-lg p-1 flex flex-col items-center justify-center ${bgColor}`}
                >
                  <span className={`text-sm font-medium ${textColor}`}>{day}</span>
                  {dayData.hours > 0 && (
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{dayData.hours}h</span>
                  )}
                </div>
              );
            })}
          </div>
          {/* Legend */}
          <div className="flex gap-4 justify-center mt-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700 rounded"></div>
              <span className="text-xs text-slate-600 dark:text-slate-300">Worked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700 rounded"></div>
              <span className="text-xs text-slate-600 dark:text-slate-300">Holiday</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-slate-200 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded"></div>
              <span className="text-xs text-slate-600 dark:text-slate-300">Sunday</span>
            </div>
          </div>
        </div>
      </div>

      {/* Module Dashboard for Developers/Designers */}
      {['developer', 'designer', 'team_lead'].includes(user?.role) && (
        <ModuleDashboard />
      )}
    </div>
  );
};

export default DashboardHome;
