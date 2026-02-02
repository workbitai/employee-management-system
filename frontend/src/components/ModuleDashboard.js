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
      if (error.response) {
        const errorMessage = error.response?.data?.detail || 'Failed to submit request';
        toast.error(errorMessage);
      } else if (error.request) {
        toast.error('Network error. Please check your connection.');
      } else {
        toast.error('Failed to submit request. Please try again.');
      }
    }
  };

  const getProgressPercentage = (module) => {
    return Math.min((module.consumed_hours / module.allocated_hours) * 100, 100);
  };

  const getStatusColor = (module) => {
    const remaining = module.remaining_hours;
    if (remaining <= 0) return 'text-destructive';
    if (remaining < module.allocated_hours * 0.2) return 'text-orange-500';
    return 'text-emerald-500';
  };

  const getStatusIcon = (module) => {
    const remaining = module.remaining_hours;
    if (remaining <= 0) return <AlertCircle className="h-5 w-5 text-destructive" />;
    if (module.consumed_hours === 0) return <Clock className="h-5 w-5 text-primary" />;
    return <CheckCircle className="h-5 w-5 text-emerald-500" />;
  };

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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="module-dashboard">
      <h2 className="text-2xl font-display font-bold text-foreground">
        My Assigned Modules
      </h2>

      {Object.keys(groupedModules).length === 0 ? (
        <div className="text-center py-12 bg-muted/20 rounded-xl border-2 border-dashed border-border">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No modules assigned yet</p>
        </div>
      ) : (
        Object.entries(groupedModules).map(([projectName, projectModules]) => (
          <div key={projectName} className="glass-card rounded-2xl p-6">
            <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <Package className="h-5 w-5" />
              </div>
              {projectName}
            </h3>

            <div className="space-y-4">
              {projectModules.map((module) => (
                <div
                  key={module.id}
                  className="p-5 bg-card/60 backdrop-blur-sm rounded-xl border border-border/50 transition-all hover:border-primary/20 hover:shadow-md"
                  data-testid={`module-${module.id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-background rounded-full border border-border">
                        {getStatusIcon(module)}
                      </div>
                      <div>
                        <h4 className="font-bold text-foreground text-lg">{module.name}</h4>
                        {module.description && (
                          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{module.description}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-2xl font-display font-bold ${getStatusColor(module)}`}>
                        {module.remaining_hours.toFixed(1)}h
                      </span>
                      <p className="text-xs text-muted-foreground">remaining</p>
                    </div>
                  </div>

                  {/* Hours Breakdown */}
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center p-3 bg-background/50 rounded-lg border border-border/50">
                      <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-medium">Allocated</div>
                      <div className="text-lg font-bold text-foreground">{module.allocated_hours}h</div>
                    </div>
                    <div className="text-center p-3 bg-emerald-500/5 rounded-lg border border-emerald-500/20">
                      <div className="text-xs text-emerald-600 dark:text-emerald-400 mb-1 uppercase tracking-wider font-medium">Consumed</div>
                      <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{module.consumed_hours.toFixed(1)}h</div>
                    </div>
                    <div className="text-center p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
                      <div className="text-xs text-blue-600 dark:text-blue-400 mb-1 uppercase tracking-wider font-medium">Remaining</div>
                      <div className={`text-lg font-bold ${getStatusColor(module)}`}>
                        {module.remaining_hours.toFixed(1)}h
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                      <span>Progress</span>
                      <span>{getProgressPercentage(module).toFixed(1)}%</span>
                    </div>
                    <Progress value={getProgressPercentage(module)} className="h-2.5 bg-secondary" indicatorClassName="bg-primary" />
                  </div>

                  {/* Status Messages & Actions */}
                  {module.remaining_hours <= 0 && (
                    <div className="mt-4 flex items-center justify-between gap-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                      <div className="text-sm font-medium text-destructive">
                        ⚠️ No remaining hours
                      </div>
                      <Button
                        onClick={() => handleRequestMoreHours(module)}
                        variant="outline"
                        size="sm"
                        className="bg-background hover:bg-destructive/10 border-destructive/30 text-destructive hover:text-destructive"
                        data-testid={`request-hours-${module.id}`}
                      >
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Request More
                      </Button>
                    </div>
                  )}
                  {module.remaining_hours > 0 && module.remaining_hours < module.allocated_hours * 0.2 && (
                    <div className="mt-4 flex items-center justify-between gap-4 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                      <div className="text-sm font-medium text-orange-600 dark:text-orange-400">
                        ⏰ Less than 20% hours remaining
                      </div>
                      <Button
                        onClick={() => handleRequestMoreHours(module)}
                        variant="outline"
                        size="sm"
                        className="bg-background hover:bg-orange-500/10 border-orange-500/30 text-orange-600 dark:text-orange-400"
                        data-testid={`request-hours-${module.id}`}
                      >
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Request More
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
        <DialogContent className="glass-card sm:max-w-md border-border/50" data-testid="request-hours-dialog">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Request Additional Hours</DialogTitle>
          </DialogHeader>
          {selectedModule && (
            <form onSubmit={handleSubmitRequest} className="space-y-5">
              <div className="p-4 bg-muted/40 rounded-xl border border-border/50 space-y-2">
                <p className="text-sm flex justify-between">
                  <span className="text-muted-foreground">Module:</span>
                  <span className="font-semibold text-foreground">{selectedModule.name}</span>
                </p>
                <div className="h-px bg-border/50 my-1"></div>
                <p className="text-sm flex justify-between">
                  <span className="text-muted-foreground">Current Allocated:</span>
                  <span className="font-mono">{selectedModule.allocated_hours}h</span>
                </p>
                <p className="text-sm flex justify-between">
                  <span className="text-muted-foreground">Remaining:</span>
                  <span className={`font-mono font-bold ${getStatusColor(selectedModule)}`}>
                    {selectedModule.remaining_hours.toFixed(1)}h
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hours">Additional Hours Needed *</Label>
                <Input
                  id="hours"
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={requestForm.requested_hours}
                  onChange={(e) => setRequestForm({ ...requestForm, requested_hours: e.target.value })}
                  placeholder="e.g., 5.0"
                  required
                  className="bg-background/50 border-input focus:bg-background"
                  data-testid="request-hours-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Reason for Request *</Label>
                <Textarea
                  id="reason"
                  value={requestForm.reason}
                  onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
                  rows={3}
                  placeholder="Explain why these hours are needed..."
                  required
                  className="bg-background/50 border-input focus:bg-background resize-none"
                  data-testid="request-reason-input"
                />
              </div>

              <Button type="submit" className="w-full font-semibold" data-testid="submit-request">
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

