import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { 
  LayoutDashboard, Users, FolderKanban, Timer, FileText, 
  Calendar, MessageSquare, Bug, DollarSign, Mail, LogOut, ChevronRight, Menu, X, CalendarDays, Clock, Activity, HardDrive
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import GlobalTimer from '@/components/GlobalTimer';
import NotificationBell from '@/components/NotificationBell';
import ThemeToggle from '@/components/ThemeToggle';
import DashboardHome from '@/components/DashboardHome';
import UserManagement from '@/components/UserManagement';
import ProjectManagement from '@/components/ProjectManagement';
import TasksView from '@/components/TasksView';
import DailyReports from '@/components/DailyReports';
import AttendanceView from '@/components/AttendanceView';
import BugsView from '@/components/BugsView';
import PayrollView from '@/components/PayrollView';
import DirectMessagesView from '@/components/DirectMessagesView';
import CalendarView from '@/components/CalendarView';
import EstimationRequestsView from '@/components/EstimationRequestsView';
import TimerSummaryView from '@/components/TimerSummaryView';
import UserActivityDashboard from '@/components/UserActivityDashboard';
import FileManagement from '@/components/FileManagement';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTimer, setActiveTimer] = useState(null);

  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/users', icon: Users, label: 'User Management', roles: ['ceo'] },
    { path: '/user-activity', icon: Activity, label: 'User Activity', roles: ['ceo'] },
    { path: '/calendar', icon: CalendarDays, label: 'Calendar', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/payroll', icon: DollarSign, label: 'Payroll', roles: ['ceo'] },
    { path: '/file-management', icon: HardDrive, label: 'File Storage', roles: ['ceo', 'manager'] },
    { path: '/estimation-requests', icon: Clock, label: 'Hour Requests', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer'] },
    { path: '/projects', icon: FolderKanban, label: 'Projects', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/bugs', icon: Bug, label: 'Bug Reports', roles: ['ceo', 'manager', 'developer', 'designer', 'qa_tester'] },
    { path: '/tasks', icon: Timer, label: 'My Tasks', roles: ['developer', 'designer', 'team_lead'] },
    { path: '/timer-summary', icon: Clock, label: 'Timer Summary', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/reports', icon: FileText, label: 'Daily Reports', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer'] },
    { path: '/attendance', icon: Calendar, label: 'Attendance', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/dm', icon: Mail, label: 'Messages', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
  ];

  const filteredMenuItems = menuItems.filter(item => 
    item.roles.includes(user?.role)
  );

  useEffect(() => {
    fetchActiveTimer();
  }, []);

  const fetchActiveTimer = async () => {
    try {
      const response = await api.get('/api/timelogs/active');
      const timer = response.data;
      // Auto-stop protection: if a running timer started on a previous day, stop it on login
      if (timer && timer.start_time) {
        const start = new Date(timer.start_time);
        const now = new Date();
        const startedOnDifferentDay = start.toDateString() !== now.toDateString();
        if (startedOnDifferentDay) {
          try {
            await api.put(`/api/timelogs/${timer.id}/stop`);
          } catch (e) {
            // Non-blocking: even if stop fails, still set current state below
            console.error('Auto-stop at login failed:', e);
          }
          // Re-fetch to reflect the stopped state
          const refreshed = await api.get(`/api/timelogs/active`);
          setActiveTimer(refreshed.data);
          return;
        }
      }
      setActiveTimer(timer);
    } catch (error) {
      console.error('Failed to fetch active timer:', error);
    }
  };

  const handleLogout = async () => {
    try {
      // Call backend to auto-stop timers
      await api.post('/api/auth/logout');
      logout();
      navigate('/login');
    } catch (error) {
      // Still logout even if API call fails
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0'} bg-blue-900 text-white transition-all duration-300 overflow-hidden flex flex-col`}>
        {/* Logo */}
        <div className="p-6 border-b border-blue-800">
          <img src={`${process.env.PUBLIC_URL}/assets/bitai-logo.png`} alt="BitAI" className="h-10 w-auto object-contain" />
          <p className="text-xs text-blue-200 mt-2">Building the Future</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <div className="space-y-1">
            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                    isActive 
                      ? 'bg-white dark:bg-blue-800 text-blue-900 dark:text-white shadow-lg' 
                      : 'text-blue-100 hover:bg-blue-800 dark:hover:bg-blue-800'
                  }`}
                  data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="font-medium">{item.label}</span>
                  {isActive && <ChevronRight className="h-4 w-4 ml-auto" />}
                </button>
              );
            })}
          </div>
        </nav>

        {/* User Info */}
        <div className="p-4 border-t border-blue-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-blue-800 flex items-center justify-center text-lg font-bold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{user?.name}</p>
              <p className="text-xs text-blue-200 capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="w-full text-white border-blue-700 hover:bg-blue-800"
            data-testid="logout-button"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                data-testid="toggle-sidebar"
              >
                {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
                {filteredMenuItems.find(item => item.path === location.pathname)?.label || 'Dashboard'}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {/* Theme Toggle */}
              <ThemeToggle />
              
              {/* Notification Bell */}
              <NotificationBell />
              
              {/* Global Timer */}
              <GlobalTimer activeTimer={activeTimer} onTimerUpdate={fetchActiveTimer} />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50 dark:bg-slate-950">
          <Routes>
            <Route path="/" element={<DashboardHome />} />
            {user?.role === 'ceo' && <Route path="/users" element={<UserManagement />} />}
            {user?.role === 'ceo' && <Route path="/payroll" element={<PayrollView />} />}
            {user?.role === 'ceo' && <Route path="/user-activity" element={<UserActivityDashboard />} />}
            {['ceo', 'manager'].includes(user?.role) && <Route path="/file-management" element={<FileManagement />} />}
            <Route path="/calendar" element={<CalendarView />} />
            <Route path="/estimation-requests" element={<EstimationRequestsView />} />
            <Route path="/projects" element={<ProjectManagement />} />
            <Route path="/bugs" element={<BugsView />} />
            <Route path="/tasks" element={<TasksView />} />
            <Route path="/timer-summary" element={<TimerSummaryView />} />
            <Route path="/reports" element={<DailyReports />} />
            <Route path="/attendance" element={<AttendanceView />} />
            <Route path="/dm" element={<DirectMessagesView />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
