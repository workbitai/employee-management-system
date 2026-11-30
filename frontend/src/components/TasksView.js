import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  Plus, 
  User as UserIcon, 
  FolderKanban, 
  Layers, 
  Send, 
  ExternalLink, 
  FileText, 
  Trash2, 
  Search,
  Filter,
  Eye,
  Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';

const TasksView = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [statusFilter, setStatusFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Dialog States
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [showViewSubmissionDialog, setShowViewSubmissionDialog] = useState(false);

  const [selectedTask, setSelectedTask] = useState(null);

  // Form States
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    project_id: 'none',
    module_id: 'none',
    estimated_hours: 1,
    priority: 'medium'
  });

  const [submitForm, setSubmitForm] = useState({
    submission_notes: '',
    submission_link: ''
  });

  const [submitting, setSubmitting] = useState(false);

  const isManagerOrCeo = user?.role === 'ceo' || user?.role === 'manager' || user?.role === 'team_lead';

  useEffect(() => {
    fetchTasks();
    if (isManagerOrCeo) {
      fetchUsers();
    }
    fetchProjects();
    fetchModules();

    // Auto-refresh tasks every 15 seconds to sync actual timer hours
    const interval = setInterval(() => {
      fetchTasks();
    }, 15000);

    return () => clearInterval(interval);
  }, [user]);

  const fetchTasks = async () => {
    try {
      const response = await api.get('/api/tasks');
      setTasks(response.data);
    } catch (error) {
      toast.error('Failed to fetch tasks');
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

  const fetchProjects = async () => {
    try {
      const response = await api.get('/api/projects');
      setProjects(response.data);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  };

  const fetchModules = async () => {
    try {
      const response = await api.get('/api/modules');
      setModules(response.data);
    } catch (error) {
      console.error('Failed to fetch modules:', error);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!createForm.title.trim()) {
      toast.error('Please enter task title');
      return;
    }
    if (!createForm.assigned_to) {
      toast.error('Please select an employee to assign task');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        assigned_to: createForm.assigned_to,
        estimated_hours: parseFloat(createForm.estimated_hours) || 0,
        priority: createForm.priority,
        status: 'pending'
      };

      if (createForm.project_id && createForm.project_id !== 'none') {
        payload.project_id = createForm.project_id;
      }
      if (createForm.module_id && createForm.module_id !== 'none') {
        payload.module_id = createForm.module_id;
      }

      await api.post('/api/tasks', payload);
      toast.success('Task created and assigned successfully');
      setShowCreateDialog(false);
      setCreateForm({
        title: '',
        description: '',
        assigned_to: '',
        project_id: 'none',
        module_id: 'none',
        estimated_hours: 1,
        priority: 'medium'
      });
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSubmitModal = (task) => {
    setSelectedTask(task);
    setSubmitForm({
      submission_notes: task.submission_notes || '',
      submission_link: task.submission_link || ''
    });
    setShowSubmitDialog(true);
  };

  const handleSubmitTaskWork = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;

    setSubmitting(true);
    try {
      await api.put(`/api/tasks/${selectedTask.id}`, {
        status: 'completed',
        submission_notes: submitForm.submission_notes.trim(),
        submission_link: submitForm.submission_link.trim(),
        submitted_at: new Date().toISOString()
      });

      toast.success('Task submitted successfully!');
      setShowSubmitDialog(false);
      setSelectedTask(null);
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const updates = { status: newStatus };
      if (newStatus === 'completed' || newStatus === 'submitted') {
        updates.submitted_at = new Date().toISOString();
      }
      await api.put(`/api/tasks/${taskId}`, updates);
      toast.success(`Task status updated to ${newStatus.replace('_', ' ')}`);
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update task status');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/api/tasks/${taskId}`);
      toast.success('Task deleted successfully');
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete task');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle className="h-3.5 w-3.5" /> Completed
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <Clock className="h-3.5 w-3.5 animate-pulse" /> In Progress
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <AlertCircle className="h-3.5 w-3.5" /> Pending
          </span>
        );
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800';
      case 'medium':
        return 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  // Extract unique months from tasks (format: YYYY-MM)
  const availableMonths = Array.from(
    new Set(
      tasks
        .map((t) => {
          if (!t.created_at) return null;
          const dateStr = typeof t.created_at === 'string' ? t.created_at : t.created_at.toISOString();
          return dateStr.substring(0, 7);
        })
        .filter(Boolean)
    )
  ).sort().reverse();

  const formatMonthLabel = (yearMonthStr) => {
    if (!yearMonthStr || yearMonthStr === 'all') return 'All Months';
    const [year, month] = yearMonthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  // Filter Tasks Logic
  const filteredTasks = tasks.filter((task) => {
    const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
    const matchesAssignee = assigneeFilter === 'all' || task.assigned_to === assigneeFilter;

    const taskCreatedAtStr = task.created_at 
      ? (typeof task.created_at === 'string' ? task.created_at : task.created_at.toISOString())
      : '';
    const matchesMonth = monthFilter === 'all' || taskCreatedAtStr.startsWith(monthFilter);

    const matchesSearch = 
      !searchQuery ||
      task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.assigned_to_name?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesAssignee && matchesMonth && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="tasks-view">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
            {isManagerOrCeo ? 'Task Management' : 'My Assigned Tasks'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isManagerOrCeo 
              ? 'Assign, track, and review employee tasks and project deliverables'
              : 'Track your assigned tasks, update status, and submit completed work'}
          </p>
        </div>

        {isManagerOrCeo && (
          <Button 
            onClick={() => setShowCreateDialog(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-xl flex items-center gap-2 shadow-sm transition-all"
            data-testid="create-task-btn"
          >
            <Plus className="h-4 w-4" /> Add Task
          </Button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-center gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            type="text" 
            placeholder="Search by title, description, or employee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <Filter className="h-4 w-4 text-slate-400 hidden sm:block" />
          
          {/* Month Filter */}
          <Select value={monthFilter} onValueChange={setMonthFilter}>
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Months</SelectItem>
              {availableMonths.map((ym) => (
                <SelectItem key={ym} value={ym}>
                  {formatMonthLabel(ym)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          {/* Assignee Filter */}
          {isManagerOrCeo && (
            <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue placeholder="Assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Employees</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Tasks Grid / List */}
      <div className="space-y-4">
        {filteredTasks.map((task) => {
          const isAssignee = task.assigned_to === user?.id;

          return (
            <div
              key={task.id}
              className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-md transition-all space-y-4"
              data-testid={`task-${task.id}`}
            >
              {/* Card Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1">
                  <div className="mt-1">{getStatusBadge(task.status)}</div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {task.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-line">
                      {task.description || 'No detailed description provided.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getPriorityBadge(task.priority)}`}>
                    {task.priority?.toUpperCase()} PRIORITY
                  </span>
                  {isManagerOrCeo && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteTask(task.id)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/50 h-8 w-8"
                      title="Delete Task"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Task Meta Badges (Assignee, Assignor, Date, Project) */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-700/50 px-2.5 py-1 rounded-lg">
                  <UserIcon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Assigned to: <strong className="text-slate-800 dark:text-slate-200">{task.assigned_to_name || 'Unassigned'}</strong></span>
                </div>

                {task.created_by_name && (
                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-700/50 px-2.5 py-1 rounded-lg">
                    <span>By: <strong className="text-slate-700 dark:text-slate-300">{task.created_by_name}</strong></span>
                  </div>
                )}

                {task.created_at && (
                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-700/50 px-2.5 py-1 rounded-lg">
                    <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Created: <strong className="text-slate-700 dark:text-slate-300">{new Date(task.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</strong></span>
                  </div>
                )}

                {task.project_name && (
                  <div className="flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800">
                    <FolderKanban className="h-3.5 w-3.5" />
                    <span>Project: <strong>{task.project_name}</strong></span>
                  </div>
                )}
              </div>

              {/* Card Footer: Hours & Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-700/80">
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Estimated: </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{task.estimated_hours}h</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Actual Spent: </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{task.actual_hours ? task.actual_hours.toFixed(2) : '0.00'}h</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {/* Status Dropdown */}
                  <Select
                    value={task.status}
                    onValueChange={(value) => handleStatusChange(task.id, value)}
                  >
                    <SelectTrigger className="w-[140px] text-xs h-9" data-testid={`task-status-${task.id}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Submission Action Button for Developer / Designer */}
                  {(isAssignee || isManagerOrCeo) && task.status !== 'completed' && (
                    <Button
                      size="sm"
                      onClick={() => handleOpenSubmitModal(task)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9 gap-1.5 rounded-lg"
                    >
                      <Send className="h-3.5 w-3.5" /> Submit Work
                    </Button>
                  )}

                  {/* View Submission Details for CEO/Manager or Assignee */}
                  {(task.submission_notes || task.submission_link) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedTask(task);
                        setShowViewSubmissionDialog(true);
                      }}
                      className="text-xs h-9 gap-1.5 text-blue-600 border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                    >
                      <Eye className="h-3.5 w-3.5" /> View Submission
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredTasks.length === 0 && (
          <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <FileText className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h4 className="text-lg font-bold text-slate-700 dark:text-slate-300">No tasks found</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {isManagerOrCeo ? 'Click "Add Task" above to create and assign tasks to employees.' : 'You have no assigned tasks matching the filters.'}
            </p>
          </div>
        )}
      </div>

      {/* CREATE TASK DIALOG (CEO & MANAGER) */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>Create & Assign Task</DialogTitle>
            <DialogDescription>
              Assign a new task to an employee (Developer, Designer, etc.)
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTask} className="space-y-4 mt-2">
            <div>
              <Label htmlFor="title">Task Title *</Label>
              <Input
                id="title"
                placeholder="e.g. Design User Dashboard UI / Build API Endpoints"
                value={createForm.title}
                onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                className="mt-1"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Task Description</Label>
              <Textarea
                id="description"
                placeholder="Provide detailed instructions or requirements for this task..."
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                className="mt-1 min-h-[90px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="assigned_to">Assign To Employee *</Label>
                <Select
                  value={createForm.assigned_to}
                  onValueChange={(val) => setCreateForm({ ...createForm, assigned_to: val })}
                >
                  <SelectTrigger id="assigned_to" className="mt-1">
                    <SelectValue placeholder="Select Employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={createForm.priority}
                  onValueChange={(val) => setCreateForm({ ...createForm, priority: val })}
                >
                  <SelectTrigger id="priority" className="mt-1">
                    <SelectValue placeholder="Select Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="project">Project (Optional)</Label>
                <Select
                  value={createForm.project_id}
                  onValueChange={(val) => setCreateForm({ ...createForm, project_id: val })}
                >
                  <SelectTrigger id="project" className="mt-1">
                    <SelectValue placeholder="Select Project" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="estimated_hours">Estimated Hours</Label>
                <Input
                  id="estimated_hours"
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={createForm.estimated_hours}
                  onChange={(e) => setCreateForm({ ...createForm, estimated_hours: e.target.value })}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-blue-600 hover:bg-blue-700 text-white">
                {submitting ? 'Creating...' : 'Assign Task'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* SUBMIT WORK DIALOG (DEVELOPER & DESIGNER) */}
      <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Submit Completed Work</DialogTitle>
            <DialogDescription>
              Provide completion summary or link for task: <strong>{selectedTask?.title}</strong>
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitTaskWork} className="space-y-4 mt-2">
            <div>
              <Label htmlFor="submission_notes">Work Summary / Notes</Label>
              <Textarea
                id="submission_notes"
                placeholder="Describe what you completed, changes made, or key highlights..."
                value={submitForm.submission_notes}
                onChange={(e) => setSubmitForm({ ...submitForm, submission_notes: e.target.value })}
                className="mt-1 min-h-[100px]"
              />
            </div>

            <div>
              <Label htmlFor="submission_link">Output / PR / Demo Link (URL)</Label>
              <Input
                id="submission_link"
                type="url"
                placeholder="https://github.com/... or Figma link or Staging URL"
                value={submitForm.submission_link}
                onChange={(e) => setSubmitForm({ ...submitForm, submission_link: e.target.value })}
                className="mt-1"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setShowSubmitDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {submitting ? 'Submitting...' : 'Mark Completed & Submit'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* VIEW SUBMISSION DETAILS DIALOG */}
      <Dialog open={showViewSubmissionDialog} onOpenChange={setShowViewSubmissionDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Task Submission Details</DialogTitle>
            <DialogDescription>
              Review submitted work for: <strong>{selectedTask?.title}</strong>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2 text-sm">
            <div>
              <Label className="text-slate-500">Submitted By</Label>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {selectedTask?.assigned_to_name || 'Assigned User'}
              </p>
            </div>

            {selectedTask?.submitted_at && (
              <div>
                <Label className="text-slate-500">Submitted Date & Time</Label>
                <p className="text-slate-700 dark:text-slate-300 mt-0.5">
                  {new Date(selectedTask.submitted_at).toLocaleString()}
                </p>
              </div>
            )}

            <div>
              <Label className="text-slate-500">Completion Notes</Label>
              <div className="mt-1 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 whitespace-pre-line text-slate-800 dark:text-slate-200">
                {selectedTask?.submission_notes || 'No submission notes provided.'}
              </div>
            </div>

            {selectedTask?.submission_link && (
              <div>
                <Label className="text-slate-500">Output Link</Label>
                <a
                  href={selectedTask.submission_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 flex items-center gap-1.5 text-blue-600 hover:underline font-medium break-all"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" />
                  {selectedTask.submission_link}
                </a>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end pt-4 border-t">
            <Button variant="outline" onClick={() => setShowViewSubmissionDialog(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TasksView;
