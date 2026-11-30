import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Plus, Bug as BugIcon, AlertTriangle, AlertCircle, XCircle, CheckCircle, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const BugsView = () => {
  const { user } = useAuth();
  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [selectedBug, setSelectedBug] = useState(null);
  const fileInputRef = useRef(null);

  const [bugForm, setBugForm] = useState({
    project_id: '',
    title: '',
    description: '',
    severity: 'medium',
    assigned_to: '',
    steps_to_reproduce: '',
    expected_behavior: '',
    actual_behavior: '',
  });
  const [screenshots, setScreenshots] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  useEffect(() => {
    fetchBugs();
    fetchProjects();
    if (user?.role === 'qa_tester') {
      fetchUsers();
    }
  }, [user]);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/users');
      setAllUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users');
    }
  };

  const fetchBugs = async () => {
    try {
      const response = await api.get('/api/bugs');
      setBugs(response.data);
    } catch (error) {
      toast.error('Failed to fetch bugs');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      // Fetch all projects - QA testers need to see all projects for bug reporting
      const response = await api.get('/api/projects');
      setProjects(response.data);
    } catch (error) {
      console.error('Failed to fetch projects');
    }
  };

  const handleSubmitBug = async (e) => {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('project_id', bugForm.project_id);
    formData.append('title', bugForm.title);
    formData.append('description', bugForm.description);
    formData.append('severity', bugForm.severity);
    
    if (bugForm.assigned_to) {
      formData.append('assigned_to', bugForm.assigned_to);
    }
    if (bugForm.steps_to_reproduce) {
      formData.append('steps_to_reproduce', bugForm.steps_to_reproduce);
    }
    if (bugForm.expected_behavior) {
      formData.append('expected_behavior', bugForm.expected_behavior);
    }
    if (bugForm.actual_behavior) {
      formData.append('actual_behavior', bugForm.actual_behavior);
    }
    
    screenshots.forEach((file) => {
      formData.append('screenshots', file);
    });

    try {
      await api.post('/api/bugs', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Bug reported successfully');
      setShowReportDialog(false);
      setBugForm({
        project_id: '',
        title: '',
        description: '',
        severity: 'medium',
        assigned_to: '',
        steps_to_reproduce: '',
        expected_behavior: '',
        actual_behavior: '',
      });
      setScreenshots([]);
      fetchBugs();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to report bug');
    }
  };

  const handleUpdateBugStatus = async (bugId, newStatus) => {
    try {
      await api.put(`/api/bugs/${bugId}`, { status: newStatus });
      toast.success('Bug status updated');
      fetchBugs();
    } catch (error) {
      toast.error('Failed to update bug status');
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'high':
        return <AlertTriangle className="h-5 w-5 text-orange-600" />;
      case 'medium':
        return <AlertCircle className="h-5 w-5 text-yellow-600" />;
      default:
        return <BugIcon className="h-5 w-5 text-blue-600" />;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 border-red-200 dark:border-red-700';
      case 'high':
        return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-700';
      case 'medium':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700';
      default:
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-700';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'resolved':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'in_progress':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300';
      case 'closed':
        return 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300';
      default:
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="bugs-view">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
          Bug Reports
        </h2>
        {user?.role === 'qa_tester' && (
          <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
            <DialogTrigger asChild>
              <Button className="bg-red-600 hover:bg-red-700" data-testid="report-bug-button">
                <Plus className="h-4 w-4 mr-2" />
                Report Bug
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="report-bug-dialog">
            <DialogHeader>
              <DialogTitle>Report New Bug</DialogTitle>
              <DialogDescription>
                Fill out the form below to report a new bug. Select the project and optionally assign it to a user.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitBug} className="space-y-4">
              <div>
                <Label>Project *</Label>
                <Select
                  value={bugForm.project_id}
                  onValueChange={(value) => setBugForm({ ...bugForm, project_id: value })}
                >
                  <SelectTrigger data-testid="bug-project-select">
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Assign To User (Optional)</Label>
                <Select
                  value={bugForm.assigned_to || undefined}
                  onValueChange={(value) => setBugForm({ ...bugForm, assigned_to: value === 'none' ? '' : value })}
                >
                  <SelectTrigger data-testid="bug-assign-user-select">
                    <SelectValue placeholder="Select user (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {allUsers.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Bug Title *</Label>
                <Input
                  value={bugForm.title}
                  onChange={(e) => setBugForm({ ...bugForm, title: e.target.value })}
                  placeholder="e.g., Player cannot jump in Level 3"
                  required
                  data-testid="bug-title-input"
                />
              </div>

              <div>
                <Label>Severity *</Label>
                <Select
                  value={bugForm.severity}
                  onValueChange={(value) => setBugForm({ ...bugForm, severity: value })}
                >
                  <SelectTrigger data-testid="bug-severity-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Description *</Label>
                <Textarea
                  value={bugForm.description}
                  onChange={(e) => setBugForm({ ...bugForm, description: e.target.value })}
                  rows={4}
                  placeholder="Detailed description of the bug..."
                  required
                  data-testid="bug-description-input"
                />
              </div>

              <div>
                <Label>Steps to Reproduce</Label>
                <Textarea
                  value={bugForm.steps_to_reproduce}
                  onChange={(e) => setBugForm({ ...bugForm, steps_to_reproduce: e.target.value })}
                  rows={3}
                  placeholder="1. Go to Level 3&#10;2. Try to jump&#10;3. Player does not jump"
                  data-testid="bug-steps-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Expected Behavior</Label>
                  <Textarea
                    value={bugForm.expected_behavior}
                    onChange={(e) => setBugForm({ ...bugForm, expected_behavior: e.target.value })}
                    rows={2}
                    placeholder="Player should jump..."
                    data-testid="bug-expected-input"
                  />
                </div>
                <div>
                  <Label>Actual Behavior</Label>
                  <Textarea
                    value={bugForm.actual_behavior}
                    onChange={(e) => setBugForm({ ...bugForm, actual_behavior: e.target.value })}
                    rows={2}
                    placeholder="Player stays on ground..."
                    data-testid="bug-actual-input"
                  />
                </div>
              </div>

              <div>
                <Label>Screenshots</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setScreenshots(Array.from(e.target.files))}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                  data-testid="bug-upload-button"
                >
                  <Paperclip className="h-4 w-4 mr-2" />
                  {screenshots.length > 0 ? `${screenshots.length} file(s) selected` : 'Upload Screenshots'}
                </Button>
              </div>

              <Button type="submit" className="w-full" data-testid="submit-bug-report">
                Report Bug
              </Button>
            </form>
          </DialogContent>
        </Dialog>
        )}
      </div>

      {/* Bug List */}
      <div className="space-y-4">
        {bugs.map((bug) => (
          <div
            key={bug.id}
            className={`bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border-2 ${getSeverityColor(bug.severity)} cursor-pointer card-hover`}
            onClick={() => setSelectedBug(bug)}
            data-testid={`bug-${bug.id}`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-3 flex-1">
                {getSeverityIcon(bug.severity)}
                <div className="flex-1">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 mb-1">{bug.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mb-2">{bug.description}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span className="flex items-center gap-1">
                      <span className="font-medium text-slate-600 dark:text-slate-400">Reported by:</span>
                      <span className="text-slate-700 dark:text-slate-300">{bug.reporter_name}</span>
                    </span>
                    {bug.assigned_to_name && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded font-medium">
                          👤 Assigned to: {bug.assigned_to_name}
                        </span>
                      </>
                    )}
                    <span>•</span>
                    <span>{new Date(bug.created_at).toLocaleDateString()}</span>
                    {bug.screenshots.length > 0 && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Paperclip className="h-3 w-3" />
                          {bug.screenshots.length} screenshot(s)
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(bug.status)}`}>
                  {bug.status === 'resolved' ? 'Solved' : bug.status === 'open' ? 'Not Solved' : bug.status.replace('_', ' ')}
                </span>
                {/* ONLY assigned user can mark as solved/not solved */}
                {/* CEO and Manager can see the bug but cannot change status */}
                {bug.assigned_to === user?.id && (
                  <div className="flex gap-2">
                    {bug.status !== 'resolved' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/30"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateBugStatus(bug.id, 'open');
                          }}
                          data-testid={`bug-not-solved-${bug.id}`}
                        >
                          Not Solved
                        </Button>
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateBugStatus(bug.id, 'resolved');
                          }}
                          data-testid={`bug-solved-${bug.id}`}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Mark as Solved
                        </Button>
                      </>
                    )}
                    {bug.status === 'resolved' && (
                      <div className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-1">
                        <CheckCircle className="h-4 w-4" />
                        Bug Solved
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {bugs.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
            <BugIcon className="h-12 w-12 text-slate-400 dark:text-slate-500 mx-auto mb-3" />
            <p className="text-slate-500 dark:text-slate-400">No bugs reported yet</p>
          </div>
        )}
      </div>

      {/* Bug Detail Dialog */}
      {selectedBug && (
        <Dialog open={!!selectedBug} onOpenChange={() => setSelectedBug(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {getSeverityIcon(selectedBug.severity)}
                {selectedBug.title}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getSeverityColor(selectedBug.severity)}`}>
                  {selectedBug.severity}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedBug.status)}`}>
                  {selectedBug.status.replace('_', ' ')}
                </span>
              </div>

              <div>
                <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Description</h4>
                <p className="text-slate-600 dark:text-slate-400">{selectedBug.description}</p>
              </div>

              {selectedBug.steps_to_reproduce && (
                <div>
                  <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Steps to Reproduce</h4>
                  <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{selectedBug.steps_to_reproduce}</p>
                </div>
              )}

              {(selectedBug.expected_behavior || selectedBug.actual_behavior) && (
                <div className="grid grid-cols-2 gap-4">
                  {selectedBug.expected_behavior && (
                    <div>
                      <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Expected Behavior</h4>
                      <p className="text-slate-600 dark:text-slate-400">{selectedBug.expected_behavior}</p>
                    </div>
                  )}
                  {selectedBug.actual_behavior && (
                    <div>
                      <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Actual Behavior</h4>
                      <p className="text-slate-600 dark:text-slate-400">{selectedBug.actual_behavior}</p>
                    </div>
                  )}
                </div>
              )}

              {selectedBug.screenshots.length > 0 && (
                <div>
                  <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">Screenshots</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedBug.screenshots.map((screenshot, idx) => (
                      <a
                        key={idx}
                        href={`${process.env.REACT_APP_BACKEND_URL || 'https://employee-management-system-icyz.onrender.com'}/api/chat/files/${screenshot}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
                      >
                        <img
                          src={`${process.env.REACT_APP_BACKEND_URL || 'https://employee-management-system-icyz.onrender.com'}/api/chat/files/${screenshot}`}
                          alt={`Screenshot ${idx + 1}`}
                          className="w-full h-48 object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                  <span>Reported by: {selectedBug.reporter_name}</span>
                  <span>{new Date(selectedBug.created_at).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default BugsView;
