import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Clock, CheckCircle, XCircle, AlertCircle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';

const EstimationRequestsView = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [myModules, setMyModules] = useState([]);
  const [requestForm, setRequestForm] = useState({
    module_id: '',
    requested_hours: '',
    reason: ''
  });

  const isApprover = ['manager', 'team_lead', 'ceo'].includes(user?.role);

  useEffect(() => {
    fetchRequests();
  }, []);

  useEffect(() => {
    if (showCreateDialog) {
      fetchMyModules();
    }
  }, [showCreateDialog]);

  const fetchRequests = async () => {
    try {
      const response = await api.get('/api/estimation-requests');
      setRequests(response.data);
    } catch (error) {
      toast.error('Failed to fetch estimation requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyModules = async () => {
    try {
      const response = await api.get('/api/modules/my-modules');
      setMyModules(response.data);
    } catch (error) {
      toast.error('Failed to fetch modules');
    }
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!requestForm.module_id || !requestForm.requested_hours || !requestForm.reason) {
      toast.error('Please fill all fields');
      return;
    }

    try {
      const response = await api.post(`/api/modules/${requestForm.module_id}/request-hours`, {
        requested_hours: parseFloat(requestForm.requested_hours),
        reason: requestForm.reason
      });
      
      if (response.data && (response.status === 200 || response.status === 201)) {
        toast.success('Request submitted successfully');
        setShowCreateDialog(false);
        setRequestForm({ module_id: '', requested_hours: '', reason: '' });
        fetchRequests();
      }
    } catch (error) {
      console.error('Create request error:', error);
      // Check if it's a network error or actual API error
      if (error.response) {
        // Server responded with error status
        const errorDetail = error.response?.data?.detail;
        const errorMessage = errorDetail
          ? (Array.isArray(errorDetail) 
              ? errorDetail.map(err => `${err.loc?.join('.')}: ${err.msg}`).join(', ')
              : typeof errorDetail === 'string'
              ? errorDetail
              : JSON.stringify(errorDetail))
          : 'Failed to submit request';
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

  const handleApprove = async (requestId) => {
    if (!window.confirm('Are you sure you want to approve this request?')) return;
    
    try {
      await api.put(`/api/estimation-requests/${requestId}/approve`);
      toast.success('Request approved successfully');
      fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to approve request');
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }
    
    try {
      await api.put(`/api/estimation-requests/${selectedRequest.id}/reject`, {
        approved: false,
        reason: rejectReason
      });
      toast.success('Request rejected');
      setShowRejectDialog(false);
      setRejectReason('');
      setSelectedRequest(null);
      fetchRequests();
    } catch (error) {
      toast.error('Failed to reject request');
    }
  };

  const openRejectDialog = (request) => {
    setSelectedRequest(request);
    setShowRejectDialog(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return <Clock className="h-5 w-5 text-yellow-600" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const processedRequests = requests.filter(r => r.status !== 'pending');

  return (
    <div className="space-y-6" data-testid="estimation-requests-view">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
          {isApprover ? 'Estimation Requests' : 'My Estimation Requests'}
        </h2>
        {!isApprover && (
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-blue-900 hover:bg-blue-800" data-testid="create-request-button">
                <Plus className="h-4 w-4 mr-2" />
                Request More Hours
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="create-request-dialog">
              <DialogHeader>
                <DialogTitle>Request More Hours</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateRequest} className="space-y-4">
                <div>
                  <Label>Select Module</Label>
                  <Select
                    value={requestForm.module_id}
                    onValueChange={(value) => setRequestForm({ ...requestForm, module_id: value })}
                  >
                    <SelectTrigger data-testid="module-select">
                      <SelectValue placeholder="Select a module" />
                    </SelectTrigger>
                    <SelectContent>
                      {myModules.map((module) => (
                        <SelectItem key={module.id} value={module.id}>
                          {module.name} - {module.project_name} (Current: {module.allocated_hours}h)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Requested Hours</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={requestForm.requested_hours}
                    onChange={(e) => setRequestForm({ ...requestForm, requested_hours: e.target.value })}
                    placeholder="Enter hours"
                    required
                    data-testid="hours-input"
                  />
                </div>
                <div>
                  <Label>Reason</Label>
                  <Textarea
                    value={requestForm.reason}
                    onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })}
                    placeholder="Explain why you need more hours..."
                    rows={4}
                    required
                    data-testid="reason-input"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" className="flex-1 bg-blue-900 hover:bg-blue-800" data-testid="submit-request">
                    Submit Request
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setShowCreateDialog(false)}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Pending Requests</h3>
          {pendingRequests.map((request) => (
            <div
              key={request.id}
              className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border-2 border-yellow-200 dark:border-yellow-700 hover:shadow-md transition-shadow"
              data-testid={`request-${request.id}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusIcon(request.status)}
                    <h4 className="font-bold text-slate-900 dark:text-slate-100">{request.module_name}</h4>
                  </div>
                  
                  <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300 mb-4">
                    <p><span className="font-medium">Project:</span> {request.project_name}</p>
                    <p><span className="font-medium">Requested by:</span> {request.user_name}</p>
                    <p><span className="font-medium">Current Hours:</span> {request.current_hours}h</p>
                    <p><span className="font-medium">Requested Hours:</span> +{request.requested_hours}h</p>
                    <p><span className="font-medium">New Total:</span> {request.current_hours + request.requested_hours}h</p>
                    <p><span className="font-medium">Reason:</span> {request.reason}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Requested: {new Date(request.created_at).toLocaleString()}
                    </p>
                  </div>

                  {isApprover && (
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleApprove(request.id)}
                        className="bg-green-600 hover:bg-green-700"
                        data-testid={`approve-${request.id}`}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => openRejectDialog(request)}
                        variant="outline"
                        className="border-red-300 text-red-600 hover:bg-red-50"
                        data-testid={`reject-${request.id}`}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                  {request.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Processed Requests */}
      {processedRequests.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Processed Requests</h3>
          {processedRequests.map((request) => (
            <div
              key={request.id}
              className={`bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border-2 ${
                request.status === 'approved' ? 'border-green-200 dark:border-green-700' : 'border-red-200 dark:border-red-700'
              }`}
              data-testid={`request-${request.id}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusIcon(request.status)}
                    <h4 className="font-bold text-slate-900 dark:text-slate-100">{request.module_name}</h4>
                  </div>
                  
                  <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    <p><span className="font-medium">Project:</span> {request.project_name}</p>
                    <p><span className="font-medium">Requested by:</span> {request.user_name}</p>
                    <p><span className="font-medium">Requested Hours:</span> +{request.requested_hours}h</p>
                    {request.approved_by_name && (
                      <p><span className="font-medium">
                        {request.status === 'approved' ? 'Approved' : 'Rejected'} by:
                      </span> {request.approved_by_name}</p>
                    )}
                    {request.rejection_reason && (
                      <p><span className="font-medium">Reason:</span> {request.rejection_reason}</p>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {request.status === 'approved' ? 'Approved' : 'Rejected'}: {new Date(request.approved_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                  {request.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {requests.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
          <AlertCircle className="h-12 w-12 text-slate-400 dark:text-slate-500 mx-auto mb-3" />
          <p className="text-slate-500 dark:text-slate-400">No estimation requests found</p>
        </div>
      )}

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent data-testid="reject-dialog">
          <DialogHeader>
            <DialogTitle>Reject Estimation Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Please provide a reason for rejecting this request:
            </p>
            <Textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              placeholder="Enter rejection reason..."
              data-testid="reject-reason-input"
            />
            <div className="flex gap-2">
              <Button
                onClick={handleReject}
                className="flex-1 bg-red-600 hover:bg-red-700"
                data-testid="confirm-reject"
              >
                Reject Request
              </Button>
              <Button
                onClick={() => {
                  setShowRejectDialog(false);
                  setRejectReason('');
                  setSelectedRequest(null);
                }}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EstimationRequestsView;
