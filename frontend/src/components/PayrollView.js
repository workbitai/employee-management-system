import { useState, useEffect } from 'react';
import api from '../api';
import { IndianRupee, Download, Clock, CheckCircle, XCircle, Edit, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

const PayrollView = () => {
  const [payrollData, setPayrollData] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [timesheet, setTimesheet] = useState([]);
  const [showTimesheetDialog, setShowTimesheetDialog] = useState(false);
  const [showRateDialog, setShowRateDialog] = useState(false);
  const [showAdjustmentDialog, setShowAdjustmentDialog] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [hourlyRate, setHourlyRate] = useState('');
  const [adjustmentHours, setAdjustmentHours] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [workingDaysData, setWorkingDaysData] = useState(null);

  useEffect(() => {
    fetchPayrollData();
    // Auto-refresh payroll data every 15 seconds
    const interval = setInterval(() => {
      fetchPayrollData();
    }, 15000);

    return () => clearInterval(interval);
  }, [selectedMonth]);

  const fetchPayrollData = async () => {
    try {
      // Parse month to get year and month
      const [year, month] = selectedMonth.split('-').map(Number);
      
      // Fetch working days data
      const workingDaysResponse = await api.get(`/api/calendar/working-days/${year}/${month}`);
      setWorkingDaysData(workingDaysResponse.data);
      
      // Fetch payroll data
      const response = await api.get(`/api/payroll/users?month=${selectedMonth}`);
      
      // Calculate hourly rates based on working days
      const enhancedPayrollData = response.data.map(user => {
        const workingHours = workingDaysResponse.data.working_days * 9; // 9 hours per working day
        const calculatedHourlyRate = user.salary ? (user.salary / workingHours).toFixed(2) : 0;
        
        return {
          ...user,
          calculated_hourly_rate: parseFloat(calculatedHourlyRate),
          working_days: workingDaysResponse.data.working_days,
          working_hours: workingHours
        };
      });
      
      setPayrollData(enhancedPayrollData);
    } catch (error) {
      toast.error('Failed to fetch payroll data');
    } finally {
      setLoading(false);
    }
  };

  const fetchTimesheet = async (userId) => {
    try {
      const response = await api.get(`/api/payroll/timesheet/${userId}?month=${selectedMonth}`);
      
      // Ensure response.data is an array
      const timesheetData = Array.isArray(response.data) ? response.data : [];
      
      setTimesheet(timesheetData);
      setSelectedUser(payrollData.find(u => u.user_id === userId));
      setShowTimesheetDialog(true);
    } catch (error) {
      console.error('Timesheet fetch error:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to fetch timesheet';
      toast.error(errorMessage);
    }
  };

  const handleApproveTimer = async (timelogId) => {
    try {
      await api.put(`/api/payroll/approve-timer/${timelogId}`);
      toast.success('Timer approved');
      fetchTimesheet(selectedUser.user_id);
      fetchPayrollData();
    } catch (error) {
      toast.error('Failed to approve timer');
    }
  };

  const handleRejectTimer = async (timelogId) => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;

    try {
      await api.put(`/api/payroll/reject-timer/${timelogId}?reason=${encodeURIComponent(reason)}`);
      toast.success('Timer rejected');
      fetchTimesheet(selectedUser.user_id);
      fetchPayrollData();
    } catch (error) {
      toast.error('Failed to reject timer');
    }
  };

  const handleUpdateRate = async () => {
    try {
      await api.put(`/api/users/${selectedUserId}/hourly-rate?hourly_rate=${hourlyRate}`);
      toast.success('Hourly rate updated');
      setShowRateDialog(false);
      fetchPayrollData();
    } catch (error) {
      toast.error('Failed to update hourly rate');
    }
  };

  const handleManualAdjustment = async () => {
    try {
      await api.post(`/api/payroll/manual-adjustment`, null, {
        params: {
          user_id: selectedUserId,
          month: selectedMonth,
          hours: parseFloat(adjustmentHours),
          reason: adjustmentReason
        }
      });
      toast.success('Manual adjustment added');
      setShowAdjustmentDialog(false);
      setAdjustmentHours('');
      setAdjustmentReason('');
      fetchPayrollData();
    } catch (error) {
      toast.error('Failed to add adjustment');
    }
  };

  const exportToCSV = () => {
    const headers = ['Name', 'Email', 'Role', 'Hourly Rate', 'Approved Hours', 'Pending Hours', 'Computed Salary'];
    const rows = payrollData.map(user => [
      user.user_name,
      user.email,
      user.role,
      user.hourly_rate,
      user.approved_hours,
      user.pending_hours,
      user.computed_salary
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll_${selectedMonth}.csv`;
    a.click();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  const totalApprovedHours = payrollData.reduce((sum, user) => sum + user.approved_hours, 0);
  const totalPendingHours = payrollData.reduce((sum, user) => sum + user.pending_hours, 0);
  const totalPayroll = payrollData.reduce((sum, user) => sum + user.computed_salary, 0);

  return (
    <div className="space-y-6" data-testid="payroll-view">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Space Grotesk' }}>
          Payroll Management
        </h2>
        <div className="flex items-center gap-3">
          <Input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-40"
            data-testid="month-selector"
          />
          <Button onClick={exportToCSV} variant="outline" data-testid="export-csv-button">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600 dark:text-slate-300">Total Employees</span>
            <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{payrollData.length}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600 dark:text-slate-300">Approved Hours</span>
            <Clock className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-600 dark:text-green-400">{totalApprovedHours.toFixed(1)}h</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600 dark:text-slate-300">Pending Hours</span>
            <Clock className="h-5 w-5 text-orange-600 dark:text-orange-400" />
          </div>
          <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">{totalPendingHours.toFixed(1)}h</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600 dark:text-slate-300">Total Payroll</span>
            <IndianRupee className="h-5 w-5 text-blue-900 dark:text-blue-400" />
          </div>
          <p className="text-3xl font-bold text-blue-900 dark:text-blue-400">₹{totalPayroll.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-600">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Showing payroll for all employees (Managers, Team Leads, Developers, Designers, QA Testers)
            </p>
            {workingDaysData && (
              <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">
                {workingDaysData.working_days} working days this month ({workingDaysData.working_days * 9} hours)
              </p>
            )}
          </div>
        </div>
        <table className="w-full">
          <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-600">
            <tr>
              <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Employee</th>
              <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Hourly Rate</th>
              <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Approved Hours</th>
              <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Pending Hours</th>
              <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Computed Salary</th>
              <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payrollData.map((user) => (
              <tr key={user.user_id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30" data-testid={`payroll-row-${user.user_id}`}>
                <td className="p-4">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">{user.user_name}</div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">{user.email}</div>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      user.role === 'manager' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300' :
                      user.role === 'team_lead' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' :
                      user.role === 'developer' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                      user.role === 'designer' ? 'bg-pink-100 dark:bg-pink-900/30 text-pink-800 dark:text-pink-300' :
                      user.role === 'qa_tester' ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300' :
                      'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-300'
                    }`}>
                      {user.role.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                </td>
                <td className="p-4">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">₹{user.calculated_hourly_rate}/hr</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      (₹{user.salary}/month ÷ {user.working_hours}h)
                    </div>
                  </div>
                </td>
                <td className="p-4 text-green-600 dark:text-green-400 font-medium">{user.approved_hours}h</td>
                <td className="p-4 text-orange-600 dark:text-orange-400 font-medium">{user.pending_hours}h</td>
                <td className="p-4 text-lg font-bold text-slate-900 dark:text-slate-100">₹{user.computed_salary.toFixed(2)}</td>
                <td className="p-4">
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => fetchTimesheet(user.user_id)}
                      data-testid={`view-timesheet-${user.user_id}`}
                    >
                      <Clock className="h-4 w-4 mr-1" />
                      Timesheet
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedUserId(user.user_id);
                        setShowAdjustmentDialog(true);
                      }}
                      data-testid={`manual-adjust-${user.user_id}`}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Adjust
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Timesheet Dialog */}
      <Dialog open={showTimesheetDialog} onOpenChange={setShowTimesheetDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Timesheet - {selectedUser?.user_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {timesheet.map((log) => (
              <div
                key={log.id}
                className="p-4 border rounded-lg flex items-center justify-between"
                data-testid={`timelog-${log.id}`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-4 text-sm">
                    <span className="font-medium">
                      {new Date(log.start_time).toLocaleDateString()} {new Date(log.start_time).toLocaleTimeString()}
                    </span>
                    <span className="text-slate-500">→</span>
                    <span>
                      {log.end_time ? new Date(log.end_time).toLocaleTimeString() : 'Running'}
                    </span>
                    <span className="font-bold text-blue-900">{log.duration.toFixed(2)}h</span>
                  </div>
                  {/* Show task and description for CEO context */}
                  <div className="mt-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100" title={(log.task_name || log.title || '')}>
                      Task: {(log.task_name || log.title) && (log.task_name || log.title).trim().length > 0
                        ? (log.task_name || log.title)
                        : (log.task_id ? `#${log.task_id}` : 'No Task Specified')}
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2" title={(log.task_description || log.description || '')}>
                      Description: {(log.task_description || log.description) && (log.task_description || log.description).trim().length > 0 
                        ? (log.task_description || log.description)
                        : '—'}
                    </div>
                    {(log.project_name || log.module_name) && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {log.project_name && <span>Project: {log.project_name}</span>}
                        {log.project_name && log.module_name && <span> · </span>}
                        {log.module_name && <span>Module: {log.module_name}</span>}
                      </div>
                    )}
                  </div>
                  {log.stop_reason && (
                    <div className="text-xs text-slate-500 mt-1">Reason: {log.stop_reason}</div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {log.approval_status === 'pending' && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => handleApproveTimer(log.id)}
                        className="bg-green-600 hover:bg-green-700"
                        data-testid={`approve-${log.id}`}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleRejectTimer(log.id)}
                        data-testid={`reject-${log.id}`}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </>
                  )}
                  {log.approval_status === 'approved' && (
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-medium">
                      Approved
                    </span>
                  )}
                  {log.approval_status === 'rejected' && (
                    <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-medium">
                      Rejected
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Hourly Rate Dialog */}
      <Dialog open={showRateDialog} onOpenChange={setShowRateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Hourly Rate</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Hourly Rate (INR)</Label>
              <Input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                placeholder="0.00"
                data-testid="hourly-rate-input"
              />
            </div>
            <Button onClick={handleUpdateRate} className="w-full" data-testid="update-rate-button">
              Update Rate
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manual Adjustment Dialog */}
      <Dialog open={showAdjustmentDialog} onOpenChange={setShowAdjustmentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manual Hours Adjustment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Hours</Label>
              <Input
                type="number"
                step="0.5"
                value={adjustmentHours}
                onChange={(e) => setAdjustmentHours(e.target.value)}
                placeholder="0.0"
                data-testid="adjustment-hours-input"
              />
            </div>
            <div>
              <Label>Reason</Label>
              <Textarea
                value={adjustmentReason}
                onChange={(e) => setAdjustmentReason(e.target.value)}
                placeholder="Explain the reason for this adjustment..."
                rows={3}
                data-testid="adjustment-reason-input"
              />
            </div>
            <Button onClick={handleManualAdjustment} className="w-full" data-testid="add-adjustment-button">
              Add Adjustment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PayrollView;
