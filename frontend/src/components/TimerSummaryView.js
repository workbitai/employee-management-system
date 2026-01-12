import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Clock, Calendar, TrendingUp, List, Play, Edit2, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { toISTTimeString } from '../utils/timezone';
import { formatTimeFromHours, formatTotalTime, calculateTotalTime } from '../utils/timeFormatter';
import { useServerTime } from '../hooks/useServerTime';

const TimerSummaryView = () => {
  const { user } = useAuth();
  const { getServerTime, getServerDate, isReady } = useServerTime(); // Use server time to handle system time changes
  const [selectedDate, setSelectedDate] = useState(() => {
    // Always use client date initially, will update when server time is ready
    return new Date().toISOString().split('T')[0];
  });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingEntry, setEditingEntry] = useState(null);
  const [editTaskName, setEditTaskName] = useState('');
  const [editTaskDescription, setEditTaskDescription] = useState('');
  const [showEditDialog, setShowEditDialog] = useState(false);
  
  // Timer start interface state
  const [projects, setProjects] = useState([]);
  const [myModules, setMyModules] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedModule, setSelectedModule] = useState('');
  const [taskName, setTaskName] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [startingTimer, setStartingTimer] = useState(false);
  const [activeTimer, setActiveTimer] = useState(null);
  
  // Client-side real-time timer calculation
  const [liveTimerDurations, setLiveTimerDurations] = useState({});

  // Update selectedDate to server date when server time is ready
  useEffect(() => {
    if (isReady && getServerDate) {
      const serverDate = getServerDate();
      if (serverDate) {
        setSelectedDate(serverDate);
      }
    }
  }, [isReady, getServerDate]);

  useEffect(() => {
    if (selectedDate) {
      fetchDailySummary();
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchMyModules();
    fetchActiveTimer();
    
    // Poll for active timer every 10 seconds (reduced frequency)
    const timerPoll = setInterval(() => {
      fetchActiveTimer();
    }, 10000);
    
    return () => clearInterval(timerPoll);
  }, []);

  // Client-side real-time timer update (smooth, every second, no API calls)
  useEffect(() => {
    if (!summary || !isReady || !getServerDate) return;
    
    const serverDate = getServerDate();
    if (!serverDate) return;
    
    const isToday = selectedDate === serverDate;
    if (!isToday) return;
    
    // Find running timers in summary
    const runningTimers = [];
    summary.task_summary?.forEach(task => {
      task.entries?.forEach(entry => {
        if (entry.status === 'running' && entry.start_time) {
          runningTimers.push({
            id: entry.id,
            startTime: new Date(entry.start_time)
          });
        }
      });
    });
    
    if (runningTimers.length === 0) {
      setLiveTimerDurations({});
      return;
    }
    
    // Calculate duration every second using SERVER TIME (smooth and independent of system time changes)
    const updateDurations = () => {
      if (!isReady || !getServerTime) return;
      const now = getServerTime(); // Use server time instead of client time
      const newDurations = {};
      
      runningTimers.forEach(timer => {
        const elapsedMs = now - timer.startTime;
        const elapsedHours = elapsedMs / (1000 * 60 * 60);
        newDurations[timer.id] = elapsedHours;
      });
      
      setLiveTimerDurations(newDurations);
    };
    
    // Update immediately
    updateDurations();
    
    // Then update every second for smooth real-time display
    const interval = setInterval(updateDurations, 1000);
    
    return () => clearInterval(interval);
  }, [summary, selectedDate, getServerTime, isReady]);

  // Background sync every 30 seconds (lightweight, just to ensure accuracy)
  useEffect(() => {
    if (!isReady || !getServerDate) return;
    
    const serverDate = getServerDate();
    if (!serverDate) return;
    
    const isToday = selectedDate === serverDate;
    
    if (isToday && activeTimer) {
      const syncInterval = setInterval(() => {
        fetchDailySummary(); // Background sync
      }, 30000); // Every 30 seconds
      
      return () => clearInterval(syncInterval);
    }
  }, [selectedDate, activeTimer]);
  
  // Refresh when active timer state changes
  useEffect(() => {
    if (activeTimer) {
      fetchDailySummary();
    }
  }, [activeTimer?.id]);

  useEffect(() => {
    if (selectedProject && projects.length > 0) {
      const project = projects.find(p => p.id === selectedProject);
      if (project) {
        setMyModules(project.modules || []);
      }
    }
  }, [selectedProject, projects]);

  const fetchMyModules = async () => {
    try {
      const response = await api.get('/api/modules/my-modules');
      const modules = response.data;
      
      // Group modules by project
      const projectsMap = {};
      modules.forEach(module => {
        if (!projectsMap[module.project_id]) {
          projectsMap[module.project_id] = {
            id: module.project_id,
            name: module.project_name,
            modules: []
          };
        }
        projectsMap[module.project_id].modules.push(module);
      });
      setProjects(Object.values(projectsMap));
    } catch (error) {
      console.error('Failed to fetch modules:', error);
    }
  };

  const fetchActiveTimer = async () => {
    try {
      const response = await api.get('/api/timelogs/active');
      setActiveTimer(response.data);
    } catch (error) {
      console.error('Failed to fetch active timer:', error);
      setActiveTimer(null);
    }
  };

  const fetchDailySummary = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/timelogs/daily-summary/${selectedDate}`);
      setSummary(response.data);
    } catch (error) {
      toast.error('Failed to fetch timer summary');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Use centralized time formatter - format as H:M:S
  const formatDuration = (hours) => {
    return formatTimeFromHours(hours, true); // H:M:S format
  };

  const getApprovalStatusColor = (status, timerStatus) => {
    // Special handling for running timers
    if (timerStatus === 'running') {
      return 'text-blue-600 bg-blue-50 animate-pulse';
    }
    
    switch (status) {
      case 'approved':
        return 'text-green-600 bg-green-50';
      case 'rejected':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-yellow-600 bg-yellow-50';
    }
  };

  const getApprovalStatusText = (status, timerStatus) => {
    if (timerStatus === 'running') {
      return 'running ⏱️';
    }
    return status;
  };

  const isToday = (dateString) => {
    const today = new Date().toISOString().split('T')[0];
    return selectedDate === today;
  };

  const handleEditEntry = (entry) => {
    if (!isToday()) {
      toast.error('You can only edit today\'s tasks');
      return;
    }
    setEditingEntry(entry);
    setEditTaskName(entry.task_name || '');
    setEditTaskDescription(entry.task_description || '');
    setShowEditDialog(true);
  };

  const handleSaveEdit = async () => {
    if (!editTaskName.trim()) {
      toast.error('Task name is required');
      return;
    }

    try {
      await api.put(`/api/timelogs/${editingEntry.id}`, {
        task_name: editTaskName.trim(),
        task_description: editTaskDescription.trim(),
      });
      
      toast.success('Task updated successfully');
      setShowEditDialog(false);
      setEditingEntry(null);
      setEditTaskName('');
      setEditTaskDescription('');
      fetchDailySummary();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update task');
    }
  };

  const handleCancelEdit = () => {
    setShowEditDialog(false);
    setEditingEntry(null);
    setEditTaskName('');
    setEditTaskDescription('');
  };

  const handleNewTimerStart = async () => {
    const isQATester = user?.role === 'qa_tester';
    const isCEO = user?.role === 'ceo';
    const isManager = user?.role === 'manager';
    const skipProjectModule = isQATester || isCEO || isManager;

    // Validate inputs
    if (!taskName.trim()) {
      toast.error('Please enter task name');
      return;
    }

    if (!skipProjectModule && (!selectedProject || !selectedModule)) {
      toast.error('Please select project and module');
      return;
    }

    setStartingTimer(true);

    try {
      if (skipProjectModule) {
        // QA/CEO/Manager: Start timer without project/module
        await api.post('/api/timelogs/start', {
          task_name: taskName,
          task_description: taskDescription,
        });

        toast.success('Timer started');
        setTaskName('');
        setTaskDescription('');
        fetchActiveTimer();
        fetchDailySummary();
      } else {
        // Regular users: Check module hours and create task
        const moduleData = myModules.find(m => m.id === selectedModule);
        if (!moduleData) {
          toast.error('Selected module not found');
          return;
        }

        // Check if module has remaining hours
        const checkResponse = await api.get(`/api/modules/${selectedModule}/can-start-timer`);
        if (!checkResponse.data.can_start) {
          toast.error(`Cannot start timer: ${checkResponse.data.reason}`);
          return;
        }

        // Create task
        const taskResponse = await api.post('/api/tasks', {
          module_id: selectedModule,
          title: taskName,
          description: taskDescription,
          assigned_to: user.id,
          estimated_hours: 0,
          status: 'in_progress',
          priority: 'medium'
        });

        // Start timer
        await api.post('/api/timelogs/start', {
          project_id: selectedProject,
          module_id: selectedModule,
          task_id: taskResponse.data.id,
        });

        toast.success('Timer started');
        setTaskName('');
        setTaskDescription('');
        setSelectedProject('');
        setSelectedModule('');
        fetchActiveTimer();
        fetchDailySummary();
      }
    } catch (error) {
      const errorMessage = error.response?.data?.detail || 'Failed to start timer';
      
      // Check if error is about lunch break
      if (errorMessage.includes('Lunch Break') || errorMessage.includes('🍽️')) {
        toast.error(errorMessage, {
          duration: 8000,
          style: {
            background: '#FFF3CD',
            color: '#856404',
            border: '2px solid #FFC107',
            fontSize: '15px',
            fontWeight: '500'
          }
        });
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setStartingTimer(false);
    }
  };

  const handleSwitchModule = async () => {
    if (!selectedProject || !selectedModule) {
      toast.error('Please select project and module');
      return;
    }

    if (!activeTimer) {
      toast.error('No active timer to switch');
      return;
    }

    setStartingTimer(true);

    try {
      // Check if new module has remaining hours
      const moduleData = myModules.find(m => m.id === selectedModule);
      if (!moduleData) {
        toast.error('Selected module not found');
        return;
      }

      const checkResponse = await api.get(`/api/modules/${selectedModule}/can-start-timer`);
      if (!checkResponse.data.can_start) {
        toast.error(`Cannot switch: ${checkResponse.data.reason}`);
        return;
      }

      // Create task for new module
      const taskResponse = await api.post('/api/tasks', {
        module_id: selectedModule,
        title: taskName || 'Switched task',
        description: taskDescription || 'Switched from another module',
        assigned_to: user.id,
        estimated_hours: 0,
        status: 'in_progress',
        priority: 'medium'
      });

      // Switch the running timer to new module/project/task (without stopping)
      await api.put(`/api/timelogs/${activeTimer.id}/switch-module`, {
        project_id: selectedProject,
        module_id: selectedModule,
        task_id: taskResponse.data.id,
        task_name: taskName || 'Switched task',
        task_description: taskDescription || 'Switched from another module'
      });

      toast.success('Switched to new module - Timer continues running');
      setTaskName('');
      setTaskDescription('');
      setSelectedProject('');
      setSelectedModule('');
      fetchActiveTimer();
      fetchDailySummary();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to switch module');
    } finally {
      setStartingTimer(false);
    }
  };

  const handleStartTimer = async (taskData) => {
    const isQATester = user?.role === 'qa_tester';
    const isCEO = user?.role === 'ceo';
    const isManager = user?.role === 'manager';
    const skipProjectModule = isQATester || isCEO || isManager;

    // For QA/CEO/Manager, they can start timer without task/module
    if (!skipProjectModule && (!taskData.task_id || taskData.task_id === 'no-task' || !taskData.module_id)) {
      toast.error('Cannot start timer: Task or module information missing');
      return;
    }

    try {
      // Check if there's already an active timer and stop it first
      const activeTimerResponse = await api.get(`/api/timelogs/active`);
      if (activeTimerResponse.data) {
        // Stop the current running timer
        await api.put(`/api/timelogs/${activeTimerResponse.data.id}/stop`);
        toast.info('Previous timer stopped automatically');
      }

      if (skipProjectModule) {
        // QA Testers, CEO, and Managers: Start timer without project/module/task
        // Use task_name and task_description from previous entries if available
        let taskName = taskData.task_name && taskData.task_name !== 'No Task Specified' 
          ? taskData.task_name 
          : (isManager ? 'Management Work' : 'QA Testing');
        
        // Try to get task_name from entries if task_name is 'No Task Specified'
        if (taskName === 'QA Testing' && taskData.entries && taskData.entries.length > 0) {
          const entryWithName = taskData.entries.find(e => e.task_name) || taskData.entries[0];
          if (entryWithName?.task_name) {
            taskName = entryWithName.task_name;
          }
        }
        
        const taskDescription = taskData.entries && taskData.entries[0]?.task_description || '';

        await api.post(`/api/timelogs/start`, {
          task_name: taskName,
          task_description: taskDescription,
        });

        toast.success('Timer started');
        window.location.reload();
      } else {
        // Regular users: Require module check
        const checkResponse = await api.get(`/api/modules/${taskData.module_id}/can-start-timer`);
        if (!checkResponse.data.can_start) {
          toast.error(`Cannot start timer: ${checkResponse.data.reason}`);
          return;
        }

        // Create a NEW task with same details
        const taskResponse = await api.post('/api/tasks', {
          module_id: taskData.module_id,
          title: taskData.task_name,
          description: taskData.entries && taskData.entries[0]?.task_description || '',
          assigned_to: user.id,
          estimated_hours: 0,
          status: 'in_progress',
          priority: 'medium'
        });

        // Start timer with the NEW task
        await api.post(`/api/timelogs/start`, {
          project_id: taskData.project_id,
          module_id: taskData.module_id,
          task_id: taskResponse.data.id,
        });

        toast.success('New task started with timer');
        window.location.reload();
      }
    } catch (error) {
      const errorMessage = error.response?.data?.detail || 'Failed to start timer';
      
      // Check if error is about lunch break
      if (errorMessage.includes('Lunch Break') || errorMessage.includes('🍽️')) {
        toast.error(errorMessage, {
          duration: 8000,
          style: {
            background: '#FFF3CD',
            color: '#856404',
            border: '2px solid #FFC107',
            fontSize: '15px',
            fontWeight: '500'
          }
        });
      } else {
        toast.error(errorMessage);
      }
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
    <div className="space-y-6" data-testid="timer-summary-view">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
          Timer Summary
        </h2>
      </div>

      {/* Date Selector */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Label>Select Date</Label>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              max={isReady && getServerDate ? getServerDate() : new Date().toISOString().split('T')[0]}
              data-testid="date-selector"
            />
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                const date = new Date(selectedDate);
                date.setDate(date.getDate() - 1);
                setSelectedDate(date.toISOString().split('T')[0]);
              }}
              data-testid="prev-day"
            >
              ← Previous Day
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (isReady && getServerDate) {
                  setSelectedDate(getServerDate());
                } else {
                  setSelectedDate(new Date().toISOString().split('T')[0]);
                }
              }}
              data-testid="today"
            >
              Today
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const date = new Date(selectedDate);
                const today = isReady && getServerDate 
                  ? new Date(getServerDate()) 
                  : new Date();
                if (date < today) {
                  date.setDate(date.getDate() + 1);
                  setSelectedDate(date.toISOString().split('T')[0]);
                }
              }}
              disabled={isReady && getServerDate ? selectedDate === getServerDate() : false}
              data-testid="next-day"
            >
              Next Day →
            </Button>
          </div>
        </div>
      </div>

      {summary && (
        <>
          {/* Timer Start Interface */}
          <div className="bg-gradient-to-br from-blue-900 to-blue-800 rounded-xl p-6 text-white shadow-lg">
            <h3 className="text-lg font-bold mb-4">
              {activeTimer ? 'Switch Module/Project' : 'Start New Timer'}
            </h3>
            
            {user?.role !== 'qa_tester' && user?.role !== 'ceo' && user?.role !== 'manager' && (
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <Label className="text-blue-100 mb-2">Project *</Label>
                  <Select value={selectedProject || ''} onValueChange={(val) => {
                    setSelectedProject(val);
                    setSelectedModule('');
                  }}>
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select a project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects && projects.length > 0 ? (
                        projects.map((project) => (
                          <SelectItem key={project.id} value={String(project.id)}>
                            {project.name} ({project.modules?.length || 0} modules)
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-projects" disabled>No projects available</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-blue-100 mb-2">Module *</Label>
                  <Select 
                    value={selectedModule || ''} 
                    onValueChange={setSelectedModule}
                    disabled={!selectedProject}
                  >
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select a module" />
                    </SelectTrigger>
                    <SelectContent>
                      {myModules && myModules.length > 0 ? (
                        myModules.map((module) => (
                          <SelectItem key={module.id} value={String(module.id)}>
                            {module.name} (Remaining: {module.remaining_hours?.toFixed(1) || 0}h)
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-modules" disabled>No modules available</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 mb-4">
              <div>
                <Label className="text-blue-100 mb-2">Task Name *</Label>
                <Input
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="Enter task name"
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                />
              </div>

              <div>
                <Label className="text-blue-100 mb-2">Description</Label>
                <Textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Enter task description"
                  rows={2}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                />
              </div>
            </div>

            <div className="flex gap-2">
              {activeTimer ? (
                <Button
                  onClick={handleSwitchModule}
                  disabled={startingTimer || !selectedProject || !selectedModule}
                  className="bg-white hover:bg-white/90 text-blue-900 font-semibold"
                >
                  <Play className="h-4 w-4 mr-2" />
                  {startingTimer ? 'Switching...' : 'Switch Module'}
                </Button>
              ) : (
                <Button
                  onClick={handleNewTimerStart}
                  disabled={startingTimer}
                  className="bg-white hover:bg-white/90 text-blue-900 font-semibold"
                >
                  <Play className="h-4 w-4 mr-2" />
                  {startingTimer ? 'Starting...' : 'Start Timer'}
                </Button>
              )}
            </div>
          </div>

          {/* Task-wise Breakdown */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
              <List className="h-5 w-5 text-blue-900 dark:text-blue-400" />
              Task-wise Breakdown
            </h3>

            {summary.task_summary.length === 0 ? (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                No timer entries for this date
              </div>
            ) : (
              <div className="space-y-4">
                {summary.task_summary.map((taskData, index) => (
                  <div
                    key={index}
                    className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600"
                    data-testid={`task-summary-${index}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-900 dark:text-slate-100">{taskData.task_name}</h4>
                        {taskData.project_name && (
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            Project: {taskData.project_name}
                            {taskData.module_name && ` → ${taskData.module_name}`}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-900 dark:text-blue-400">
                            {formatTotalTime(taskData.entries || [], liveTimerDurations, true)}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {taskData.entries.length} {taskData.entries.length === 1 ? 'entry' : 'entries'}
                          </div>
                        </div>
                        <Button
                          onClick={() => handleStartTimer(taskData)}
                          className="bg-blue-900 hover:bg-blue-800 text-white"
                          size="sm"
                          disabled={
                            (user?.role !== 'qa_tester' && user?.role !== 'ceo' && user?.role !== 'manager') &&
                            (!taskData.task_id || taskData.task_id === 'no-task' || !taskData.module_id)
                          }
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Start Timer
                        </Button>
                      </div>
                    </div>

                    {/* Timer Entries */}
                    <div className="space-y-2">
                      {taskData.entries.map((entry, entryIndex) => (
                        <div
                          key={entryIndex}
                          className="flex items-start justify-between text-sm p-3 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-600"
                          data-testid={`entry-${index}-${entryIndex}`}
                        >
                          <div className="flex items-center gap-3">
                            <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                            <span className="text-slate-600 dark:text-slate-300">
                              {entry.start_time ? `${toISTTimeString(entry.start_time)} IST` : 'N/A'}
                              {entry.end_time && ` - ${toISTTimeString(entry.end_time)} IST`}
                            </span>
                          </div>
                          {/* Task and description for CEO visibility */}
                          <div className="flex-1 px-3">
                            {entry.task_name && (
                              <div className="font-medium text-slate-900 dark:text-slate-100 truncate" title={entry.task_name}>
                                {entry.task_name}
                              </div>
                            )}
                            {entry.task_description && (
                              <div className="text-slate-600 dark:text-slate-300 line-clamp-2" title={entry.task_description}>
                                {entry.task_description}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {formatTimeFromHours(
                                entry.status === 'running' && liveTimerDurations[entry.id] !== undefined
                                  ? liveTimerDurations[entry.id]
                                  : (entry.duration || 0),
                                true
                              )}
                            </span>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${getApprovalStatusColor(entry.approval_status, entry.status)}`}>
                              {getApprovalStatusText(entry.approval_status, entry.status)}
                            </span>
                            {isToday() && entry.status !== 'running' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEditEntry(entry)}
                                className="h-8 w-8 p-0"
                                title="Edit task"
                                data-testid={`edit-entry-${entry.id}`}
                              >
                                <Edit2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
              <TrendingUp className="h-8 w-8 text-blue-900 dark:text-blue-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{summary.task_summary.length}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Tasks Worked On</div>
            </div>
            
            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
              <Clock className="h-8 w-8 text-green-600 dark:text-green-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {summary.task_summary.reduce((sum, t) => sum + t.entries.length, 0)}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Total Entries</div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
              <Calendar className="h-8 w-8 text-purple-600 dark:text-purple-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {summary.total_hours > 0 ? ((summary.total_hours / 9) * 100).toFixed(0) : 0}%
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">
                {formatTimeFromHours(summary.total_hours || 0, true)} / 9:00:00
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Task Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>
              Update the task name and description for this timer entry.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div>
              <Label htmlFor="edit-task-name">Task Name *</Label>
              <Input
                id="edit-task-name"
                value={editTaskName}
                onChange={(e) => setEditTaskName(e.target.value)}
                placeholder="Enter task name"
                className="mt-1"
                data-testid="edit-task-name-input"
              />
            </div>

            <div>
              <Label htmlFor="edit-task-description">Task Description</Label>
              <Textarea
                id="edit-task-description"
                value={editTaskDescription}
                onChange={(e) => setEditTaskDescription(e.target.value)}
                placeholder="Enter task description"
                rows={4}
                className="mt-1"
                data-testid="edit-task-description-input"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={handleCancelEdit}
                data-testid="cancel-edit-button"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button
                onClick={handleSaveEdit}
                className="bg-blue-600 hover:bg-blue-700"
                data-testid="save-edit-button"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TimerSummaryView;
