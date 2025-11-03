import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Clock, Calendar, TrendingUp, List, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const TimerSummaryView = () => {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (selectedDate) {
      fetchDailySummary();
    }
  }, [selectedDate]);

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

  const formatDuration = (hours) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const getApprovalStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'text-green-600 bg-green-50';
      case 'rejected':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-yellow-600 bg-yellow-50';
    }
  };

  const handleStartTimer = async (taskData) => {
    const isQATester = user?.role === 'qa_tester';
    const isCEO = user?.role === 'ceo';
    const skipProjectModule = isQATester || isCEO;

    // For QA/CEO, they can start timer without task/module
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
        // QA Testers and CEO: Start timer without project/module/task
        // Use task_name and task_description from previous entries if available
        let taskName = taskData.task_name && taskData.task_name !== 'No Task Specified' 
          ? taskData.task_name 
          : 'QA Testing';
        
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

        // Start timer with existing task
        await api.post(`/api/timelogs/start`, {
          project_id: taskData.project_id,
          module_id: taskData.module_id,
          task_id: taskData.task_id,
        });

        toast.success('Timer started on previous task');
        window.location.reload();
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to start timer');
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
              max={new Date().toISOString().split('T')[0]}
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
              onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
              data-testid="today"
            >
              Today
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const date = new Date(selectedDate);
                const today = new Date();
                if (date < today) {
                  date.setDate(date.getDate() + 1);
                  setSelectedDate(date.toISOString().split('T')[0]);
                }
              }}
              disabled={selectedDate === new Date().toISOString().split('T')[0]}
              data-testid="next-day"
            >
              Next Day →
            </Button>
          </div>
        </div>
      </div>

      {summary && (
        <>
          {/* Daily Total */}
          <div className="bg-gradient-to-br from-blue-900 to-blue-800 rounded-xl p-8 text-white shadow-lg">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-white/20 rounded-xl">
                <Clock className="h-12 w-12" />
              </div>
              <div>
                <p className="text-blue-100 text-sm font-medium">Total Hours Logged</p>
                <h3 className="text-5xl font-bold mt-1">{formatDuration(summary.total_hours)}</h3>
                <p className="text-blue-200 text-sm mt-2">
                  {new Date(selectedDate).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </p>
              </div>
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
                            {formatDuration(taskData.total_hours)}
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
                            (user?.role !== 'qa_tester' && user?.role !== 'ceo') &&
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
                              {entry.start_time ? new Date(entry.start_time).toLocaleTimeString() : 'N/A'}
                              {entry.end_time && ` - ${new Date(entry.end_time).toLocaleTimeString()}`}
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
                              {formatDuration(entry.duration)}
                            </span>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${getApprovalStatusColor(entry.approval_status)}`}>
                              {entry.approval_status}
                            </span>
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
              <div className="text-sm text-slate-600 dark:text-slate-400">Of 9-hour Day</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default TimerSummaryView;
