import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { safeGet } from '../api';
import { Users, FolderKanban, CheckCircle, Clock, TrendingUp, AlertCircle, Calendar } from 'lucide-react';
import ModuleDashboard from '@/components/ModuleDashboard';
import { formatTimeFromHours, formatTimeCompact } from '../utils/timeFormatter';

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
    const interval = setInterval(() => {
      fetchStats();
      if (!isCEO) {
        fetchWorkHoursData();
      }
    }, 10000);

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

  // CEO Dashboard
  if (isCEO) {
    const getStatCards = () => {
      return [
        { label: 'Total Users', value: stats.total_users || 0, icon: Users, color: 'text-blue-500 bg-blue-500/10' },
        { label: 'Total Projects', value: stats.total_projects || 0, icon: FolderKanban, color: 'text-emerald-500 bg-emerald-500/10' },
        { label: 'Active Projects', value: stats.active_projects || 0, icon: CheckCircle, color: 'text-violet-500 bg-violet-500/10' },
        { label: 'Total Modules', value: stats.total_modules || 0, icon: Clock, color: 'text-orange-500 bg-orange-500/10' },
      ];
    };

    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      );
    }

    return (
      <div className="space-y-6" data-testid="dashboard-home">
        {/* Welcome Message */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary to-violet-600 p-8 text-primary-foreground shadow-2xl">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"></div>
          <div className="relative z-10">
            <h2 className="text-3xl font-display font-bold mb-2">
              Welcome back, {user?.name}!
            </h2>
            <p className="text-primary-foreground/80 font-medium">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {getStatCards().map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className="glass-card rounded-2xl p-6"
                data-testid={`stat-card-${index}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`${stat.color} rounded-xl p-3`}>
                    <Icon className="h-6 w-6" />
                  </div>
                </div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">{stat.label}</h3>
                <p className="text-4xl font-display font-bold text-foreground">{stat.value}</p>
              </div>
            );
          })}
        </div>

        {/* Quick Info */}
        <div className="glass-card rounded-2xl p-8">
          <h3 className="text-xl font-display font-bold text-foreground mb-6">
            Quick Info
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
              <span className="text-muted-foreground font-medium">Role</span>
              <span className="font-semibold text-foreground capitalize bg-primary/10 px-3 py-1 rounded-lg text-primary">{user?.role?.replace('_', ' ')}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
              <span className="text-muted-foreground font-medium">Department</span>
              <span className="font-semibold text-foreground">{user?.department || 'N/A'}</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
              <span className="text-muted-foreground font-medium">Email</span>
              <span className="font-semibold text-foreground">{user?.email}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Non-CEO Dashboard
  if (loading || !workHoursData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const { summary, calendar_data, month_name } = workHoursData;

  const getDayLabels = () => ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const getCalendarStartDate = () => {
    const date = new Date(workHoursData.year, workHoursData.month - 1, 1);
    return date.getDay();
  };

  const startDay = getCalendarStartDate();
  const daysInMonth = Object.keys(calendar_data).length;

  const liveCompletedHours = summary.completed_hours || 0;
  const liveCompletionPercentage = summary.required_hours > 0
    ? (liveCompletedHours / summary.required_hours * 100)
    : 0;

  return (
    <div className="space-y-8" data-testid="dashboard-home">
      {/* Welcome Message */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary to-violet-600 p-8 text-primary-foreground shadow-xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"></div>
        <div className="relative z-10">
          <h2 className="text-3xl font-display font-bold mb-2">
            Welcome back, {user?.name}!
          </h2>
          <p className="text-primary-foreground/80 font-medium">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {/* Prominent Progress Card */}
        <div className="rounded-2xl p-1 bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-xl">
          <div className="h-full rounded-xl bg-background/90 backdrop-blur-sm p-5 flex flex-col items-center justify-center text-center">
            <div className="mb-2 p-3 bg-violet-100 dark:bg-violet-900/30 rounded-full text-violet-600 dark:text-violet-300">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="text-5xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-br from-violet-600 to-fuchsia-600 dark:from-violet-400 dark:to-fuchsia-400">
              {summary.required_hours > 0 ? ((liveCompletedHours / summary.required_hours) * 100).toFixed(0) : 0}%
            </div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mt-2">Daily Goal</div>
            <div className="mt-1 text-sm font-medium text-foreground">
              {formatTimeCompact(liveCompletedHours)} / {formatTimeCompact(summary.required_hours)}
            </div>
          </div>
        </div>

        {/* Required Hours */}
        <div className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-500/10 text-blue-500 rounded-xl p-3">
              <Clock className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-muted-foreground mb-1">Required Hours</h3>
          <p className="text-3xl font-display font-bold text-foreground">{formatTimeCompact(summary.required_hours)}</p>
          <p className="text-xs text-muted-foreground mt-1">{summary.working_days} working days</p>
        </div>

        {/* Completed Hours */}
        <div className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-emerald-500/10 text-emerald-500 rounded-xl p-3">
              <CheckCircle className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-muted-foreground mb-1">Completed Hours</h3>
          <p className="text-3xl font-display font-bold text-foreground">{formatTimeCompact(liveCompletedHours)}</p>
          <div className="mt-4 h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-1000 ease-in-out"
              style={{ width: `${Math.min(liveCompletionPercentage, 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Remaining Hours */}
        <div className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-500/10 text-orange-500 rounded-xl p-3">
              <AlertCircle className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-muted-foreground mb-1">Remaining Hours</h3>
          <p className="text-3xl font-display font-bold text-foreground">{formatTimeCompact(summary.remaining_hours)}</p>
          <p className="text-xs text-muted-foreground mt-1">Keep pushing!</p>
        </div>

        {/* Overtime Hours */}
        <div className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-500/10 text-purple-500 rounded-xl p-3">
              <TrendingUp className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-muted-foreground mb-1">Overtime Hours</h3>
          <p className="text-3xl font-display font-bold text-foreground">{formatTimeCompact(summary.overtime_hours)}</p>
          <p className="text-xs text-muted-foreground mt-1">Extra effort</p>
        </div>
      </div>

      {/* Calendar - Improved Design */}
      <div className="max-w-5xl mx-auto">
        <div className="glass-card rounded-3xl p-8 border border-border/50">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Calendar className="h-6 w-6" />
            </div>
            <h3 className="text-2xl font-display font-bold text-foreground">
              {month_name}
            </h3>
          </div>

          <div className="grid grid-cols-7 gap-2 md:gap-3">
            {getDayLabels().map((day, index) => (
              <div
                key={index}
                className="text-center text-sm font-semibold text-muted-foreground py-2"
              >
                {day}
              </div>
            ))}

            {Array.from({ length: startDay }).map((_, index) => (
              <div key={`empty-${index}`} className="aspect-square"></div>
            ))}

            {Array.from({ length: daysInMonth }).map((_, index) => {
              const day = index + 1;
              const dayData = calendar_data[day] || { type: 'regular', hours: 0 };

              const today = new Date().getDate();
              const isToday = day === today && workHoursData.month === new Date().getMonth() + 1;
              const displayHours = dayData.hours;

              let bgColorClass = 'bg-card hover:bg-muted/50 border-transparent';
              let textClass = 'text-foreground';

              if (isToday) {
                bgColorClass = 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 ring-2 ring-primary ring-offset-2 ring-offset-background';
                textClass = 'text-primary-foreground';
              } else if (dayData.type === 'sunday') {
                bgColorClass = 'bg-secondary/50 text-muted-foreground';
                textClass = 'text-muted-foreground';
              } else if (dayData.type === 'holiday') {
                bgColorClass = 'bg-yellow-500/10 border-yellow-500/20 text-yellow-600 dark:text-yellow-400';
                textClass = 'text-yellow-700 dark:text-yellow-300';
              } else if (displayHours > 0) {
                bgColorClass = 'bg-emerald-500/10 border-emerald-500/20';
                textClass = 'text-foreground';
              }

              return (
                <div
                  key={day}
                  className={`aspect-square border rounded-xl p-1 flex flex-col items-center justify-center transition-all duration-300 hover:scale-105 cursor-default ${bgColorClass}`}
                >
                  <span className={`text-sm md:text-base font-bold ${textClass}`}>
                    {day}
                  </span>
                  {displayHours > 0 && !isToday && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                      {formatTimeCompact(displayHours)}
                    </span>
                  )}
                  {displayHours > 0 && isToday && (
                    <span className="text-[10px] font-bold text-primary-foreground/90 mt-1">
                      {formatTimeCompact(displayHours)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-6 justify-center mt-8 pt-6 border-t border-border/50">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-emerald-500/20 border border-emerald-500/30"></div>
              <span className="text-xs font-medium text-muted-foreground">Work Logged</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-yellow-500/20 border border-yellow-500/30"></div>
              <span className="text-xs font-medium text-muted-foreground">Holidays</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-secondary"></div>
              <span className="text-xs font-medium text-muted-foreground">Weekends</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-primary border border-primary"></div>
              <span className="text-xs font-medium text-muted-foreground">Today</span>
            </div>
          </div>
        </div>
      </div>

      {['developer', 'designer', 'team_lead'].includes(user?.role) && (
        <ModuleDashboard />
      )}
    </div>
  );
};

export default DashboardHome;

