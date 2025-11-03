import { useState, useEffect } from 'react';
import api from '../api';
import { Package, Clock, CheckCircle, AlertCircle, PlusCircle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

const ModuleDashboard = () => {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [selectedModule, setSelectedModule] = useState(null);
  const [requestForm, setRequestForm] = useState({
    requested_hours: '',
    reason: ''
  });

  useEffect(() => {
    fetchMyModules();
    // Auto-refresh modules every 10 seconds to show updated hours
    const interval = setInterval(() => {
      fetchMyModules();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const fetchMyModules = async () => {
    try {
      const response = await api.get('/api/modules/my-modules');
      setModules(response.data);
    } catch (error) {
      toast.error('Failed to fetch modules');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestMoreHours = (module) => {
    setSelectedModule(module);
    setShowRequestDialog(true);
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    
    if (!requestForm.requested_hours || parseFloat(requestForm.requested_hours) <= 0) {
      toast.error('Please enter valid hours');
      return;
    }
    
    try {
      const response = await api.post(`/api/modules/${selectedModule.id}/request-hours`, {
        requested_hours: parseFloat(requestForm.requested_hours),
        reason: requestForm.reason
      });
      
      if (response.data && response.status === 200) {
        toast.success('Estimation request submitted successfully');
        setShowRequestDialog(false);
        setRequestForm({ requested_hours: '', reason: '' });
        setSelectedModule(null);
        fetchMyModules();
      }
    } catch (error) {
      console.error('Request hours error:', error);
      // Check if it's a network error or actual API error
      if (error.response) {
        // Server responded with error status
        const errorMessage = error.response?.data?.detail || 'Failed to submit request';
        toast.error(errorMessage);
      } else if (error.request) {
        // Request made but no response received
        toast.error('Network error. Please check your connection.');
      } else {
        // Something else happened
        toast.error('Failed to submit request. Please try again.');
      }
    }
  };

  const getProgressPercentage = (module) => {
    return Math.min(((module.consumed_hours + module.pending_hours) / module.allocated_hours) * 100, 100);
  };

  const getStatusColor = (module) => {
    const remaining = module.remaining_hours;
    if (remaining <= 0) return 'text-red-600';
    if (remaining < module.allocated_hours * 0.2) return 'text-orange-600';
    return 'text-green-600';
  };

  const getStatusIcon = (module) => {
    const remaining = module.remaining_hours;
    if (remaining <= 0) return <AlertCircle className="h-5 w-5 text-red-600" />;
    if (module.consumed_hours === 0) return <Clock className="h-5 w-5 text-blue-600" />;
    return <CheckCircle className="h-5 w-5 text-green-600" />;
  };

  // Group modules by project
  const groupedModules = modules.reduce((acc, module) => {
    if (!acc[module.project_name]) {
      acc[module.project_name] = [];
    }
    acc[module.project_name].push(module);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="module-dashboard">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
        My Assigned Modules
      </h2>

      {Object.keys(groupedModules).length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
          <Package className="h-12 w-12 text-slate-400 dark:text-slate-500 mx-auto mb-3" />
          <p className="text-slate-500 dark:text-slate-400">No modules assigned yet</p>
        </div>
      ) : (
        Object.entries(groupedModules).map(([projectName, projectModules]) => (
          <div key={projectName} className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-900 dark:text-blue-400" />
              {projectName}
            </h3>

            <div className="space-y-4">
              {projectModules.map((module) => (
                <div
                  key={module.id}
                  className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600"
                  data-testid={`module-${module.id}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(module)}
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-slate-100">{module.name}</h4>
                        {module.description && (
                          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{module.description}</p>
                        )}
                      </div>
                    </div>
                    <span className={`text-2xl font-bold ${getStatusColor(module)}`}>
                      {module.remaining_hours.toFixed(1)}h
                    </span>
                  </div>

                  {/* Hours Breakdown */}
                  <div className="grid grid-cols-4 gap-3 mb-3">
                    <div className="text-center p-2 bg-white dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-600">
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Allocated</div>
                      <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{module.allocated_hours}h</div>
                    </div>
                    <div className="text-center p-2 bg-white dark:bg-slate-800 rounded border border-green-200 dark:border-green-700">
                      <div className="text-xs text-green-600 dark:text-green-400 mb-1">Consumed</div>
                      <div className="text-lg font-bold text-green-700 dark:text-green-400">{module.consumed_hours.toFixed(1)}h</div>
                    </div>
                    <div className="text-center p-2 bg-white dark:bg-slate-800 rounded border border-orange-200 dark:border-orange-700">
                      <div className="text-xs text-orange-600 dark:text-orange-400 mb-1">Pending</div>
                      <div className="text-lg font-bold text-orange-700 dark:text-orange-400">{(module.display_pending_hours !== undefined ? module.display_pending_hours : module.pending_hours).toFixed(1)}h</div>
                    </div>
                    <div className="text-center p-2 bg-white dark:bg-slate-800 rounded border border-blue-200 dark:border-blue-700">
                      <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">Remaining</div>
                      <div className={`text-lg font-bold ${getStatusColor(module)}`}>
                        {module.remaining_hours.toFixed(1)}h
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-2">
                      <span>Progress</span>
                      <span>{getProgressPercentage(module).toFixed(1)}%</span>
                    </div>
                    <Progress value={getProgressPercentage(module)} className="h-2" />
                  </div>

                  {/* Status Messages */}
                  {module.remaining_hours <= 0 && (
                    <div className="mt-3 space-y-2">
                      <div className="p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                        ⚠️ Module completed - No remaining hours
                      </div>
                      <Button
                        onClick={() => handleRequestMoreHours(module)}
                        variant="outline"
                        size="sm"
                        className="w-full border-blue-300 text-blue-600 hover:bg-blue-50"
                        data-testid={`request-hours-${module.id}`}
                      >
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Request More Hours
                      </Button>
                    </div>
                  )}
                  {module.remaining_hours > 0 && module.remaining_hours < module.allocated_hours * 0.2 && (
                    <div className="mt-3 space-y-2">
                      <div className="p-2 bg-orange-50 border border-orange-200 rounded text-sm text-orange-700">
                        ⏰ Less than 20% hours remaining
                      </div>
                      <Button
                        onClick={() => handleRequestMoreHours(module)}
                        variant="outline"
                        size="sm"
                        className="w-full border-blue-300 text-blue-600 hover:bg-blue-50"
                        data-testid={`request-hours-${module.id}`}
                      >
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Request More Hours
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* Request More Hours Dialog */}
      <Dialog open={showRequestDialog} onOpenChange={(open) => {
        setShowRequestDialog(open);
        if (!open) {
          setRequestForm({ requested_hours: '', reason: '' });
          setSelectedModule(null);
        }
      }}>
        <DialogContent data-testid="request-hours-dialog">
          <DialogHeader>
            <DialogTitle>Request Additional Hours</DialogTitle>
          </DialogHeader>
          {selectedModule && (
            <form onSubmit={handleSubmitRequest} className="space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Module:</span> {selectedModule.name}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Current Hours:</span> {selectedModule.allocated_hours}h
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Remaining:</span> {selectedModule.remaining_hours.toFixed(1)}h
                </p>
              </div>

              <div>
                <Label>Additional Hours Needed *</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={requestForm.requested_hours}
                  onChange={(e) => setRequestForm({ ...requestForm, requested_hours: e.target.value })}
                  placeholder="e.g., 10"
                  required
                  data-testid="request-hours-input"
                />
              </div>

              <div>
                <Label>Reason for Request *</Label>
                <Textarea
                  value={requestForm.reason}
                  onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
                  rows={4}
                  placeholder="Explain why additional hours are needed..."
                  required
                  data-testid="request-reason-input"
                />
              </div>

              <Button type="submit" className="w-full" data-testid="submit-request">
                Submit Request
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ModuleDashboard;
