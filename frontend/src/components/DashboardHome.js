import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Users, FolderKanban, CheckCircle, Clock, TrendingUp, AlertCircle, Calendar } from 'lucide-react';
import ModuleDashboard from '@/components/ModuleDashboard';
import { safeGet } from '../api';
import { formatTimeFromHours, formatTimeCompact } from '../utils/timeFormatter';

const DashboardHome = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [workHoursData, setWorkHoursData] = useState(null);
  const [loading, setLoading] = useState(true);
  const isCEO = user?.role === 'ceo';

  // Use centralized time formatter - format as H:M:S
  const formatHoursMinutes = (decimalHours) => {
    return formatTimeFromHours(decimalHours, true); // H:M:S format
  };

  useEffect(() => {
    fetchStats();
    if (!isCEO) {
      fetchWorkHoursData();
    }
    // Auto-refresh every 10 seconds for real-time updates (backend includes running timer)
    const interval = setInterval(() => {
      fetchStats();
      if (!isCEO) {
        fetchWorkHoursData();
      }
    }, 10000);  // Refresh every 10 seconds for smooth updates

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

  const { summary, calendar_data, month_name } = workHoursData;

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
  const daysInMonth = Object.keys(calendar_data).length;
  
  // Backend already includes running timer in completed_hours - use it directly
  const liveCompletedHours = summary.completed_hours || 0;
  const liveCompletionPercentage = summary.required_hours > 0 
    ? (liveCompletedHours / summary.required_hours * 100)
    : 0;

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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {/* % of 9-Hour Day - PROMINENT DISPLAY */}
        <div className="bg-gradient-to-br from-purple-600 to-purple-800 rounded-xl p-6 shadow-lg text-white flex flex-col items-center justify-center">
          <Calendar className="h-10 w-10 mb-3 opacity-90" />
          <div className="text-5xl font-bold mb-2">
            {summary.required_hours > 0 ? ((liveCompletedHours / summary.required_hours) * 100).toFixed(0) : 0}%
          </div>
          <div className="text-sm font-medium opacity-90">Of 9-hour Day</div>
          <div className="mt-3 text-xs opacity-75">
            {formatTimeCompact(liveCompletedHours)} / {formatTimeCompact(summary.required_hours)}
          </div>
        </div>
        
        {/* Required Hours */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-500 rounded-lg p-3">
              <Clock className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Required Hours</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{formatTimeCompact(summary.required_hours)}</p>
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
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{formatTimeCompact(liveCompletedHours)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{liveCompletionPercentage.toFixed(1)}% complete</p>
          <div className="mt-3 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 transition-all"
              style={{ width: `${Math.min(liveCompletionPercentage, 100)}%` }}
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
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{formatTimeCompact(summary.remaining_hours)}</p>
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
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{formatTimeCompact(summary.overtime_hours)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Extra work logged</p>
        </div>
      </div>

      {/* Calendar - Improved Design */}
      <div className="max-w-4xl mx-auto">
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 md:p-8 shadow-lg border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Calendar className="h-5 w-5 md:h-6 md:w-6 text-blue-900 dark:text-blue-400" />
            <h3 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
              {month_name}
            </h3>
          </div>
          
          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1.5 md:gap-2">
            {/* Day headers */}
            {getDayLabels().map((day, index) => (
              <div 
                key={index} 
                className="text-center text-xs md:text-sm font-semibold text-slate-600 dark:text-slate-400 py-2 px-1"
              >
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
              
              const today = new Date().getDate();
              const isToday = day === today && workHoursData.month === new Date().getMonth() + 1;
              const displayHours = dayData.hours;
              
              const dayPercentage = displayHours > 0 ? ((displayHours / 9) * 100).toFixed(0) : 0;
              
              // Better color scheme
              let bgColor, borderColor, textColor;
              
              if (isToday) {
                bgColor = 'bg-blue-500 dark:bg-blue-600';
                borderColor = 'border-blue-600 dark:border-blue-700';
                textColor = 'text-white';
              } else if (dayData.type === 'sunday') {
                bgColor = 'bg-slate-100 dark:bg-slate-700';
                borderColor = 'border-slate-300 dark:border-slate-600';
                textColor = 'text-slate-600 dark:text-slate-400';
              } else if (dayData.type === 'holiday') {
                bgColor = 'bg-yellow-100 dark:bg-yellow-900/30';
                borderColor = 'border-yellow-300 dark:border-yellow-700';
                textColor = 'text-yellow-800 dark:text-yellow-300';
              } else if (displayHours > 0) {
                bgColor = 'bg-green-50 dark:bg-green-900/20';
                borderColor = 'border-green-300 dark:border-green-700';
                textColor = 'text-slate-900 dark:text-slate-100';
              } else {
                bgColor = 'bg-white dark:bg-slate-900/50';
                borderColor = 'border-slate-200 dark:border-slate-700';
                textColor = 'text-slate-700 dark:text-slate-300';
              }

              return (
                <div
                  key={day}
                  className={`aspect-square border-2 ${borderColor} rounded-lg p-1.5 md:p-2 flex flex-col items-center justify-center ${bgColor} hover:shadow-md hover:scale-105 transition-all cursor-pointer relative`}
                  title={displayHours > 0 ? `${formatTimeCompact(displayHours)} (${dayPercentage}% of 9h)` : dayData.type === 'holiday' ? 'Holiday' : dayData.type === 'sunday' ? 'Sunday' : 'No work logged'}
                >
                  <span className={`text-sm md:text-base font-bold ${textColor}`}>
                    {day}
                  </span>
                  {displayHours > 0 && !isToday && (
                    <span className="text-[10px] md:text-xs font-semibold text-green-600 dark:text-green-400 mt-0.5">
                      {formatTimeCompact(displayHours)}
                    </span>
                  )}
                  {isToday && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-600 rounded-full"></span>
                  )}
                </div>
              );
            })}
          </div>
          
          {/* Legend */}
          <div className="flex flex-wrap gap-4 md:gap-6 justify-center mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 md:w-5 md:h-5 bg-green-50 dark:bg-green-900/20 border-2 border-green-300 dark:border-green-700 rounded"></div>
              <span className="text-xs md:text-sm font-medium text-slate-700 dark:text-slate-300">Work Days</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 md:w-5 md:h-5 bg-yellow-100 dark:bg-yellow-900/30 border-2 border-yellow-300 dark:border-yellow-700 rounded"></div>
              <span className="text-xs md:text-sm font-medium text-slate-700 dark:text-slate-300">Holidays</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 md:w-5 md:h-5 bg-slate-100 dark:bg-slate-700 border-2 border-slate-300 dark:border-slate-600 rounded"></div>
              <span className="text-xs md:text-sm font-medium text-slate-700 dark:text-slate-300">Sundays</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 md:w-5 md:h-5 bg-blue-500 dark:bg-blue-600 border-2 border-blue-600 dark:border-blue-700 rounded"></div>
              <span className="text-xs md:text-sm font-medium text-blue-600 dark:text-blue-400">Today</span>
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
