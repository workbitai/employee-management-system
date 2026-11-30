import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import {
  LayoutDashboard, Users, FolderKanban, Timer, FileText,
  Calendar, MessageSquare, Bug, DollarSign, Mail, LogOut, ChevronRight, Menu, X, CalendarDays, Clock, Activity, HardDrive,
  Key, Lock, Eye, EyeOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
import CeoAttendanceSummary from '@/components/CeoAttendanceSummary';
import { toast } from 'sonner';

const Dashboard = () => {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTimer, setActiveTimer] = useState(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [nickname, setNickname] = useState('');
  const [profileFile, setProfileFile] = useState(null);
  const [profilePreviewUrl, setProfilePreviewUrl] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  
  // Change Password state
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [pendingCheckout, setPendingCheckout] = useState(null); // Pending data store karne ke liye
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false); // Modal control ke liye
  const isCEOOrManager = ['ceo', 'manager'].includes(user?.role);
  const restrictedNavPaths = useState(() => new Set(['/calendar', '/bugs', '/attendance', '/dm', "/tasks", "/projects"]))[0];
  const ceoManagerHiddenPaths = useState(() => new Set(['/reports', '/timer-summary', '/estimation-requests']))[0];

  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/users', icon: Users, label: 'User Management', roles: ['ceo'] },
    { path: '/user-activity', icon: Activity, label: 'User Activity', roles: ['ceo'] },
    { path: '/attendance-summary', icon: CalendarDays, label: 'Attendance Summary', roles: ['ceo', 'manager'] },
    { path: '/calendar', icon: CalendarDays, label: 'Calendar', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/payroll', icon: DollarSign, label: 'Payroll', roles: ['ceo'] },
    { path: '/file-management', icon: HardDrive, label: 'File Storage', roles: ['ceo', 'manager'] },
    { path: '/estimation-requests', icon: Clock, label: 'Hour Requests', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer'] },
    { path: '/projects', icon: FolderKanban, label: 'Projects', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/bugs', icon: Bug, label: 'Bug Reports', roles: ['ceo', 'manager', 'developer', 'designer', 'qa_tester'] },
    { path: '/tasks', icon: Timer, label: 'Tasks', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/timer-summary', icon: Clock, label: 'Timer Summary', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
    { path: '/reports', icon: FileText, label: 'Daily Reports', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer'] },
    { path: '/attendance', icon: Calendar, label: 'Attendance', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },

    { path: '/dm', icon: Mail, label: 'Messages', roles: ['ceo', 'manager', 'team_lead', 'developer', 'designer', 'qa_tester'] },
  ];

  const filteredMenuItems = menuItems.filter(item =>
    item.roles.includes(user?.role) &&
    (isCEOOrManager
      ? !ceoManagerHiddenPaths.has(item.path)
      : restrictedNavPaths.has(item.path))
  );

  useEffect(() => {
    fetchActiveTimer();
  }, []);

  useEffect(() => {
    if (!user) return;
    if (!isCEOOrManager && location.pathname === '/') {
      navigate('/attendance', { replace: true });
    }
  }, [user, isCEOOrManager, location.pathname]);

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

  useEffect(() => {
    if (!profileDialogOpen) return;
    setNickname(user?.nickname || '');
    setProfileFile(null);
    setProfilePreviewUrl(null);
    setShowChangePassword(false);
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  }, [profileDialogOpen, user]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!newPassword) {
      toast.error('Please enter a new password');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setChangingPassword(true);
    try {
      await api.put('/api/users/me/password', {
        new_password: newPassword,
      });
      toast.success('Password changed successfully!');
      setNewPassword('');
      setConfirmPassword('');
      setShowChangePassword(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  const getProfilePhotoUrl = (filename) => {
    if (!filename) return null;
    const base = api.defaults.baseURL;
    return `${base}/api/users/profile-photo/${filename}`;
  };

  const displayName = user?.nickname?.trim() ? user.nickname : user?.name;

  const handleOpenProfileDialog = () => {
    setProfileDialogOpen(true);
  };
  // 1. Pending checkout check karne ka function
  const checkPendingCheckout = async () => {
    // 1. Sirf Date nikalna (Time nahi)
    const today = new Date().toISOString().split('T')[0]; // Format: 2026-03-14

    // 2. Check karna ki kya aaj ki date ke liye popup dikh chuka hai?
    if (localStorage.getItem(`checkout_alert_${today}`) === 'true') {
      return; // Aaj ke liye dikh chuka hai, kuch mat karo
    }

    try {
      const response = await api.get('/api/attendance/check-pending-checkout');
      if (response.data.has_pending) {
        setPendingCheckout(response.data);
        setCheckoutDialogOpen(true);

        // 3. Aaj ki date ke naam se key save kar do
        localStorage.setItem(`checkout_alert_${today}`, 'true');
      }
    } catch (error) {
      console.error('Error checking pending checkout:', error);
    }
  };
  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    return `${day}-${month}-${year}`; // DD-MM-YYYY format
  };

  // 2. Sirf ek baar (on mount) run hoga
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];

    // LocalStorage se purani sari keys hata do
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('checkout_alert_') && key !== `checkout_alert_${today}`) {
        localStorage.removeItem(key);
      }
    });

    if (user) checkPendingCheckout();
  }, [user]);
  const handleProfilePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileFile(file);
    const url = URL.createObjectURL(file);
    setProfilePreviewUrl(url);
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await api.put('/api/users/me', { nickname });

      if (profileFile) {
        const form = new FormData();
        form.append('file', profileFile);
        await api.post('/api/users/me/profile-photo', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      await refreshUser();
      toast.success('Profile updated');
      setProfileDialogOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden selection:bg-primary/20">

      {/* Decorative Background Elements */}
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background opacity-50 blur-3xl pointer-events-none"></div>

      {/* Floating Sidebar */}
      <aside
        className={`${sidebarOpen ? 'w-72 translate-x-0' : 'w-20  opacity-1'
          } transition-all duration-500 ease-in-out flex flex-col fixed md:relative z-30 h-full`}
      >
        <div className="h-full flex flex-col bg-card/50 backdrop-blur-xl border-r border-border shadow-2xl relative overflow-hidden">

          {/* Logo Area */}
          <div className={`relative ${sidebarOpen ? "py-6 px-6" : "py-6 px-4"}`}>
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>
            <div className="flex items-center gap-3">
              <div className={`bg-primary/10 transition-all duration-300 border border-primary/20 shadow-inner rounded-xl ${sidebarOpen ? "p-2" : "p-1"}`}>
                <img
                  src={`${process.env.PUBLIC_URL}/assets/bitai-logo.png`}
                  alt="BitAI"
                  className="h-8 w-auto object-contain mx-auto"
                />
              </div>
              {sidebarOpen && (
                <div>
                  <h2 className="font-display font-bold text-lg tracking-tight">BitAI Infotech</h2>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Workspace</p>
                </div>
              )

              }

            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-2 px-3 space-y-1 scrollbar-hide">
            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`
                    group w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 relative overflow-hidden
                    ${isActive
                      ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25 font-medium'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                    }
                  `}
                  data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                >
                  <Icon className={`h-5 w-5 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                  {sidebarOpen && (<span className="font-medium tracking-wide text-sm">{item.label}</span>)}
                  {isActive && sidebarOpen && (
                    <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-white animate-pulse shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* User Info Footer */}
          <div className="p-4 mt-auto border-t border-border/50 bg-muted/20">
            <button
              onClick={handleOpenProfileDialog}
              className="w-full flex items-center gap-3 mb-4 p-2 rounded-xl bg-background/50 border border-border/50 shadow-sm hover:bg-muted/40 transition-colors text-left"
              data-testid="open-profile-dialog"
              type="button"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center text-white text-sm font-bold shadow-md ring-2 ring-background overflow-hidden">
                {user?.profile_photo ? (
                  <img
                    src={getProfilePhotoUrl(user.profile_photo)}
                    alt={displayName || 'Profile'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  user?.name?.charAt(0).toUpperCase()
                )}
              </div>
              {sidebarOpen && (<div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{displayName}</p>
                {user?.nickname?.trim() && (
                  <p className="text-[11px] text-muted-foreground truncate">{user?.name}</p>
                )}
                <p className="text-xs text-muted-foreground capitalize truncate">{user?.role?.replace('_', ' ')}</p>
              </div>)}

            </button>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20 hover:border-destructive/30"
              data-testid="logout-button"
            >
              <LogOut className="h-4 w-4 mr-2 font-bolder" />
              {sidebarOpen && (<span className='font-bolder'>Sign Out</span>)}
            </Button>
          </div>
        </div>
      </aside>

      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              Profile Settings
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-2">
            {/* Profile Info & Avatar */}
            <div className="flex items-center gap-4 p-3 bg-muted/30 rounded-xl border border-border/60">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center overflow-hidden border-2 border-primary/20 shrink-0 shadow-sm">
                {profilePreviewUrl ? (
                  <img src={profilePreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : user?.profile_photo ? (
                  <img
                    src={getProfilePhotoUrl(user.profile_photo)}
                    alt={displayName || 'Profile'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xl font-bold text-white">{user?.name?.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-base font-semibold truncate">{user?.name}</div>
                <div className="text-xs text-muted-foreground capitalize font-medium">{user?.role?.replace('_', ' ')}</div>
                <div className="mt-2">
                  <Input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleProfilePhotoChange}
                    className="text-xs cursor-pointer file:cursor-pointer file:text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Edit Nickname Section */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Nickname</label>
              <Input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Enter nickname"
              />
              <p className="text-xs text-muted-foreground">This name will be visible to other team members.</p>
            </div>

            <div className="flex justify-end gap-2 pt-1 border-b border-border/50 pb-4">
              <Button variant="outline" onClick={() => setProfileDialogOpen(false)} disabled={savingProfile}>
                Cancel
              </Button>
              <Button onClick={handleSaveProfile} disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>

            {/* Change Password Collapsible Section */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">Security</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowChangePassword(!showChangePassword)}
                  className="text-xs text-primary hover:text-primary/80 font-medium"
                >
                  {showChangePassword ? 'Cancel Change Password' : 'Change Password'}
                </Button>
              </div>

              {showChangePassword && (
                <form onSubmit={handleChangePassword} className="space-y-3.5 p-4 bg-muted/40 rounded-xl border border-border animate-in fade-in slide-in-from-top-2 duration-200">
                  <p className="text-xs text-muted-foreground font-medium mb-1">Update your account password</p>
                  
                  {/* New Password */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">New Password *</label>
                    <div className="relative">
                      <Input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password (min 6 chars)"
                        className="pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm New Password */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Confirm New Password *</label>
                    <div className="relative">
                      <Input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      disabled={changingPassword}
                      className="w-full sm:w-auto"
                      size="sm"
                    >
                      <Lock className="h-3.5 w-3.5 mr-1.5" />
                      {changingPassword ? 'Updating Password...' : 'Update Password'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col h-full relative overflow-hidden">

        {/* Modern Header */}
        <header className="h-20 px-6 flex items-center justify-between z-20 shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2.5 hover:bg-muted rounded-xl transition-colors text-muted-foreground hover:text-foreground"
              data-testid="toggle-sidebar"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <div className="flex flex-col">
              <h1 className="text-xl font-display font-bold text-foreground tracking-tight">
                {filteredMenuItems.find(item => item.path === location.pathname)?.label || 'Dashboard'}
              </h1>
              <p className="text-xs text-muted-foreground hidden md:block">
                Manage your tasks and projects efficiently
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Global Timer */}
            {/* {isCEOOrManager && (
              <div className="hidden md:block">
                <GlobalTimer activeTimer={activeTimer} onTimerUpdate={fetchActiveTimer} />
              </div>
            )} */}

            <div className="flex items-center gap-2 p-1 bg-muted/50 rounded-full border border-border/50 backdrop-blur-sm">
              <ThemeToggle />
              <div className="w-px h-6 bg-border/50 mx-1"></div>
              <NotificationBell />
            </div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pt-0 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
          <div className="w-full h-full space-y-6 pb-10 animate-fade-in">
            <Routes>
              <Route path="/" element={<DashboardHome />} />
              {user?.role === 'ceo' && <Route path="/users" element={<UserManagement />} />}
              {user?.role === 'ceo' && <Route path="/payroll" element={<PayrollView />} />}
              {user?.role === 'ceo' && <Route path="/user-activity" element={<UserActivityDashboard />} />}
              {['ceo', 'manager'].includes(user?.role) && <Route path="/attendance-summary" element={<CeoAttendanceSummary />} />}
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
          </div>
        </main>
      </div>
      {/* Pending Checkout Alert Modal */}
      <Dialog open={checkoutDialogOpen} onOpenChange={setCheckoutDialogOpen}>
        <DialogContent className="sm:max-w-md border-t-4 border-t-yellow-500">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-yellow-600">
              <Clock className="h-5 w-5" />
              Missing Checkout Found
            </DialogTitle>
          </DialogHeader>

          <div className="py-4 space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              It looks like you forgot to check out on <strong>{formatDate(pendingCheckout?.date)}</strong>.
              Please contact your <strong>Admin or Manager</strong> to manually update your checkout time.
            </p>

            <div className="bg-muted/50 p-3 rounded-lg border border-border">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-foreground italic">Date: {formatDate(pendingCheckout?.date)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              variant="ghost"
              onClick={() => setCheckoutDialogOpen(false)}
            >
              Dismiss
            </Button>
            <Button
              variant="default"
              className="bg-yellow-600 hover:bg-yellow-700 text-white"
              onClick={() => {
                setCheckoutDialogOpen(false);
                // Manager ko message karne ke liye DM page par redirect
                navigate(`/dm?user=${pendingCheckout?.admin_id}`);
              }}
            >
              Contact Admin
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;

