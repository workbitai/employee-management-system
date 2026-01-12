import { useState, useEffect, useRef } from 'react';
import { Play, Square, Timer as TimerIcon, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import api from '../api';
import { useAuth } from '@/context/AuthContext';
import { formatTimeFromSeconds } from '../utils/timeFormatter';
import { useServerTime } from '../hooks/useServerTime';

const GlobalTimer = ({ activeTimer, onTimerUpdate }) => {
  const { user } = useAuth();
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [dailyTotalTime, setDailyTotalTime] = useState(0); // Total time for today
  const [stoppedTimersTotal, setStoppedTimersTotal] = useState(0); // Only stopped timers (from API)
  const [showStartDialog, setShowStartDialog] = useState(false);
  const isQATester = user?.role === 'qa_tester';
  const isCEO = user?.role === 'ceo';
  const isManager = user?.role === 'manager';
  const skipProjectModule = isQATester || isCEO || isManager; // QA testers, CEO, and Managers skip project/module selection
  const [step, setStep] = useState(skipProjectModule ? 3 : 1); // Skip to step 3 (task creation) if CEO, Manager, or QA
  const [projects, setProjects] = useState([]);
  const [myModules, setMyModules] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedModule, setSelectedModule] = useState(null);
  const [taskName, setTaskName] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const intervalRef = useRef(null);
  const dailyIntervalRef = useRef(null);
  // Use server time hook to make timer independent of system time changes
  const { getServerTime, getServerDate } = useServerTime();

  useEffect(() => {
    if (activeTimer) {
      setIsRunning(activeTimer.status === 'running');
      
      if (activeTimer.status === 'paused') {
        // When paused, show the stored duration (don't calculate from start_time)
        const pausedDuration = activeTimer.duration || 0;
        setElapsedTime(Math.floor(pausedDuration * 3600)); // Convert hours to seconds
      } else if (activeTimer.status === 'running') {
        // When running, calculate current elapsed time using SERVER TIME
        const startTime = new Date(activeTimer.start_time).getTime();
        const now = getServerTime();
        const currentElapsed = Math.floor((now - startTime) / 1000);
        
        // Add any previously accumulated duration (from pause/resume cycles)
        const previousDuration = activeTimer.duration || 0;
        setElapsedTime(currentElapsed + Math.floor(previousDuration * 3600));
      }
    } else {
      setIsRunning(false);
      setElapsedTime(0);
    }
  }, [activeTimer]);

  useEffect(() => {
    if (isRunning && activeTimer) {
      // Recalculate elapsed time from start_time every second using SERVER TIME
      intervalRef.current = setInterval(() => {
        const startTime = new Date(activeTimer.start_time).getTime();
        const now = getServerTime();
        const currentElapsed = Math.floor((now - startTime) / 1000);
        
        // Add any previously accumulated duration (from pause/resume cycles)
        const previousDuration = activeTimer.duration || 0;
        setElapsedTime(currentElapsed + Math.floor(previousDuration * 3600));
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, activeTimer]);

  useEffect(() => {
    if (showStartDialog && !skipProjectModule) {
      fetchMyModules();
    }
  }, [showStartDialog, skipProjectModule]);

  // Fetch today's total time on component mount and when timer updates
  useEffect(() => {
    fetchTodaysTotalTime();
    
    // If timer is running, refresh Today's Total every 5 seconds to stay in sync
    if (isRunning) {
      const interval = setInterval(() => {
        fetchTodaysTotalTime();
      }, 5000); // Every 5 seconds
      
      return () => clearInterval(interval);
    }
  }, [activeTimer, isRunning]);

  // Calculate today's total every second: stopped timers + current running timer
  useEffect(() => {
    if (!isRunning || !activeTimer) {
      // No timer running - show only stopped timers total
      setDailyTotalTime(stoppedTimersTotal);
      return;
    }

    // Calculate current timer elapsed time using SERVER TIME and update every second
    const updateTotal = () => {
      const startTime = new Date(activeTimer.start_time).getTime();
      const now = getServerTime(); // Use server time instead of client time
      const currentTimerSeconds = Math.floor((now - startTime) / 1000);
      
      // Add any previously accumulated duration (from pause/resume)
      const previousDuration = activeTimer.duration || 0;
      const currentTimerTotal = currentTimerSeconds + Math.floor(previousDuration * 3600);
      
      // Today's Total = Stopped timers + Current running timer
      const total = stoppedTimersTotal + currentTimerTotal;
      setDailyTotalTime(total);
    };

    // Update immediately
    updateTotal();

    // Then update every second
    const interval = setInterval(updateTotal, 1000);

    return () => clearInterval(interval);
  }, [stoppedTimersTotal, isRunning, activeTimer]);

  // Handle visibility change (when user switches tabs or apps)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && isRunning) {
        // User came back to the tab - refresh timer from server
        if (onTimerUpdate) {
          onTimerUpdate();
        }
        fetchTodaysTotalTime();
      }
    };

    const handleWindowFocus = () => {
      if (isRunning) {
        // User focused the window - refresh timer from server
        if (onTimerUpdate) {
          onTimerUpdate();
        }
        fetchTodaysTotalTime();
      }
    };

    // Add event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);

    // Cleanup
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [isRunning, onTimerUpdate]);

  // Periodic sync with server (every 30 seconds) to keep timer accurate
  useEffect(() => {
    if (isRunning) {
      const syncInterval = setInterval(() => {
        if (onTimerUpdate) {
          onTimerUpdate(); // Refresh from server
        }
        fetchTodaysTotalTime();
      }, 30000); // Sync every 30 seconds

      return () => clearInterval(syncInterval);
    }
  }, [isRunning, onTimerUpdate]);

  const fetchTodaysTotalTime = async () => {
    try {
      // Use server date instead of client date (independent of system time changes)
      const today = getServerDate ? getServerDate() : new Date().toISOString().split('T')[0];
      const response = await api.get(`/api/timelogs/daily-summary/${today}`);
      
      // Calculate total of ONLY stopped timers
      let stoppedTotal = 0;
      const taskSummary = response.data?.task_summary || [];
      
      taskSummary.forEach(task => {
        task.entries?.forEach(entry => {
          if (entry.status !== 'running') {
            // Only count stopped timers
            stoppedTotal += (entry.duration || 0);
          }
        });
      });
      
      const stoppedSeconds = Math.floor(stoppedTotal * 3600);
      setStoppedTimersTotal(stoppedSeconds);
    } catch (error) {
      console.error('Failed to fetch today\'s total time:', error);
      setStoppedTimersTotal(0);
    }
  };

  const fetchMyModules = async () => {
    try {
      const response = await api.get('/api/modules/my-modules');
      setMyModules(response.data);
      
      // Group modules by project
      const projectsMap = {};
      response.data.forEach(module => {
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

  const handleNextStep = () => {
    if (step === 1 && !selectedProject) {
      toast.error('Please select a project');
      return;
    }
    if (step === 2 && !selectedModule) {
      toast.error('Please select a module');
      return;
    }
    setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleStartTimer = async () => {
    if (!taskName.trim()) {
      toast.error('Please enter task name');
      return;
    }

    try {
      if (skipProjectModule) {
        // QA Testers and CEO: Start timer without project/module/task
        const timerResponse = await api.post('/api/timelogs/start', {
          task_name: taskName,
          task_description: taskDescription,
        });

        setIsRunning(true);
        setElapsedTime(0);
        setShowStartDialog(false);
        setTaskName('');
        setTaskDescription('');
        onTimerUpdate();
        toast.success('Timer started');
      } else {
        // Regular users: Require module selection
        if (!selectedModule) {
          toast.error('Please select a module');
          return;
        }

        // Check if module has remaining hours
        const checkResponse = await api.get(`/api/modules/${selectedModule.id}/can-start-timer`);
        if (!checkResponse.data.can_start) {
          toast.error(`Cannot start timer: ${checkResponse.data.reason}`);
          return;
        }

        // Create task
        const taskResponse = await api.post('/api/tasks', {
          module_id: selectedModule.id,
          title: taskName,
          description: taskDescription,
          assigned_to: selectedModule.assigned_to,
          estimated_hours: 0,
          status: 'in_progress',
          priority: 'medium'
        });

        // Start timer
        const timerResponse = await api.post('/api/timelogs/start', {
          project_id: selectedProject,
          module_id: selectedModule.id,
          task_id: taskResponse.data.id,
        });

        setIsRunning(true);
        setElapsedTime(0);
        setShowStartDialog(false);
        setStep(1);
        setSelectedProject('');
        setSelectedModule(null);
        setTaskName('');
        setTaskDescription('');
        onTimerUpdate();
        toast.success('Timer started on new task');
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
      }
      // Check if error is about check-in requirement
      else if (errorMessage.includes('check in')) {
        toast.error(errorMessage, {
          duration: 5000,
          action: {
            label: 'Go to Attendance',
            onClick: () => window.location.href = '/attendance'
          }
        });
      } else {
        toast.error(errorMessage);
      }
    }
  };

  // Pause/Resume functionality removed - users can only Start/Stop timers

  const handleStop = async () => {
    try {
      const response = await api.put(`/api/timelogs/${activeTimer.id}/stop`);
      setIsRunning(false);
      setElapsedTime(0);
      onTimerUpdate();
      toast.success(`Timer stopped. Duration: ${response.data.duration.toFixed(2)} hours`);
    } catch (error) {
      toast.error('Failed to stop timer');
    }
  };

  // Use centralized time formatter - format as H:M:S
  const formatTime = (seconds) => {
    return formatTimeFromSeconds(seconds, true); // H:M:S format
  };

  return (
    <div className="flex items-center gap-6" data-testid="global-timer-container">
      {/* Daily Total Timer - Shows total time for today - BIGGER SIZE */}
      <div className="flex items-center gap-4 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-700 rounded-xl px-6 py-3 shadow-md">
        <div className="flex flex-col items-center">
          <span className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-2">Today's Total</span>
          <div className="flex items-center gap-3">
            <TimerIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <span className="text-3xl font-mono font-bold text-blue-900 dark:text-blue-100 min-w-[140px]" data-testid="daily-timer-display">
              {formatTime(dailyTotalTime)}
            </span>
          </div>
        </div>
      </div>

      {/* Current Task Timer */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 shadow-sm">
        <div className="flex flex-col items-center">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Current Task</span>
          <div className="flex items-center gap-2">
            <TimerIcon className={`h-4 w-4 ${isRunning ? 'text-green-600 dark:text-green-400 timer-pulse' : 'text-slate-400 dark:text-slate-500'}`} />
            <span className="text-xl font-mono font-bold text-slate-900 dark:text-slate-100" data-testid="timer-display">
              {formatTime(elapsedTime)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
        {!activeTimer && (
          <Dialog open={showStartDialog} onOpenChange={(open) => {
            setShowStartDialog(open);
            if (!open) setStep(skipProjectModule ? 3 : 1);
          }}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-green-600 hover:bg-green-700" data-testid="start-timer-button">
                <Play className="h-4 w-4 mr-1" />
                Start
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="start-timer-dialog" className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {skipProjectModule ? (isCEO ? 'Start Timer - CEO' : 'Start Timer - QA Testing') : `Start Timer - Step ${step} of 3`}
                </DialogTitle>
                <DialogDescription>
                  {skipProjectModule 
                    ? (isCEO ? 'Enter the task details to start tracking your time.' : 'Enter the task details to start tracking your QA testing time.')
                    : 'Select a project, module, and create a task to start tracking time.'}
                </DialogDescription>
                {!skipProjectModule && (
                  <div className="flex gap-2 mt-2">
                    <div className={`h-2 flex-1 rounded ${step >= 1 ? 'bg-blue-900' : 'bg-slate-200'}`}></div>
                    <div className={`h-2 flex-1 rounded ${step >= 2 ? 'bg-blue-900' : 'bg-slate-200'}`}></div>
                    <div className={`h-2 flex-1 rounded ${step >= 3 ? 'bg-blue-900' : 'bg-slate-200'}`}></div>
                  </div>
                )}
              </DialogHeader>

              {/* Step 1: Select Project (skipped for CEO and QA testers) */}
              {step === 1 && !skipProjectModule && (
                <div className="space-y-4">
                  <div>
                    <Label>Select Project *</Label>
                    <Select value={selectedProject} onValueChange={setSelectedProject}>
                      <SelectTrigger data-testid="select-project">
                        <SelectValue placeholder="Choose a project" />
                      </SelectTrigger>
                      <SelectContent>
                        {projects.map((project) => (
                          <SelectItem key={project.id} value={project.id}>
                            {project.name} ({project.modules?.length || 0} modules)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleNextStep} className="w-full" disabled={!selectedProject}>
                    Next: Select Module
                  </Button>
                </div>
              )}

              {/* Step 2: Select Module */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <Label>Select Module (Assigned to You) *</Label>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {projects.find(p => p.id === selectedProject)?.modules.filter(module => module.assigned_to === module.assigned_to).map((module) => (
                        <button
                          key={module.id}
                          onClick={() => setSelectedModule(module)}
                          className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                            selectedModule?.id === module.id
                              ? 'border-blue-900 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/30'
                              : 'border-slate-200 dark:border-slate-600 hover:border-blue-300 dark:hover:border-blue-600'
                          }`}
                          data-testid={`select-module-${module.id}`}
                        >
                          <div className="font-bold text-slate-900 dark:text-slate-100 mb-1">{module.name}</div>
                          <div className="text-sm text-slate-600 dark:text-slate-300 mb-2">{module.description}</div>
                          <div className="flex gap-4 text-xs">
                            <span className="text-green-600 dark:text-green-400 font-medium">
                              Allocated: {module.allocated_hours}h
                            </span>
                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                              Consumed: {module.consumed_hours.toFixed(1)}h
                            </span>
                            <span className={`font-bold ${module.remaining_hours > 0 ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                              Remaining: {module.remaining_hours.toFixed(1)}h
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleBack} variant="outline" className="flex-1">
                      Back
                    </Button>
                    <Button onClick={handleNextStep} className="flex-1" disabled={!selectedModule}>
                      Next: Create Task
                    </Button>
                  </div>
                </div>
              )}

              {/* Step 3: Create Task (or CEO/QA Tester form) */}
              {step === 3 && (
                <div className="space-y-4">
                  {!skipProjectModule && selectedModule && (
                    <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="text-sm font-medium text-blue-900">
                        Module: {selectedModule?.name}
                      </div>
                      <div className="text-xs text-blue-700 mt-1">
                        Remaining: {selectedModule?.remaining_hours.toFixed(1)}h
                      </div>
                    </div>
                  )}

                  {skipProjectModule && (
                    <div className={`p-3 rounded-lg border ${isCEO ? 'bg-blue-50 border-blue-200' : 'bg-purple-50 border-purple-200'}`}>
                      <div className={`text-sm font-medium ${isCEO ? 'text-blue-900' : 'text-purple-900'}`}>
                        {isCEO ? 'CEO Timer' : 'QA Testing Timer'}
                      </div>
                      <div className={`text-xs mt-1 ${isCEO ? 'text-blue-700' : 'text-purple-700'}`}>
                        {isCEO ? 'Start timer for your work' : 'Start timer for QA testing work'}
                      </div>
                    </div>
                  )}

                  <div>
                    <Label>Task Name *</Label>
                    <Input
                      value={taskName}
                      onChange={(e) => setTaskName(e.target.value)}
                      placeholder={skipProjectModule ? (isCEO ? "e.g., Review project proposals" : "e.g., Testing login functionality") : "e.g., Implement player jump mechanic"}
                      data-testid="task-name-input"
                    />
                  </div>

                  <div>
                    <Label>Task Description</Label>
                    <Textarea
                      value={taskDescription}
                      onChange={(e) => setTaskDescription(e.target.value)}
                      placeholder={skipProjectModule ? (isCEO ? "Describe the work you'll be doing..." : "Describe the testing work you'll be doing...") : "Brief description of what you'll work on..."}
                      rows={3}
                      data-testid="task-description-input"
                    />
                  </div>

                  <div className="flex gap-2">
                    {!skipProjectModule && (
                      <Button onClick={handleBack} variant="outline" className="flex-1">
                        Back
                      </Button>
                    )}
                    <Button onClick={handleStartTimer} className={`${skipProjectModule ? 'w-full' : 'flex-1'} bg-green-600 hover:bg-green-700`}>
                      <Play className="h-4 w-4 mr-2" />
                      Start Timer
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        )}

        {activeTimer && isRunning && (
          <Button size="sm" variant="destructive" onClick={handleStop} data-testid="stop-timer-button">
            <Square className="h-4 w-4 mr-1" />
            Stop
          </Button>
        )}
        </div>
      </div>
    </div>
  );
};

export default GlobalTimer;
