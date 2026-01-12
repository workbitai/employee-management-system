import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Plus, FileText, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { formatTimeFromHours, formatTimeCompact } from '../utils/timeFormatter';

const DailyReports = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false); // Prevent double submission
  const [todayHours, setTodayHours] = useState(0); // Auto-calculated from timer
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    work_summary: '',
    blockers: '',
    next_day_plan: '',
  });

  useEffect(() => {
    if (user) {
      fetchReports();
    }
  }, [user]);

  // Fetch today's timer hours when dialog opens or date changes
  useEffect(() => {
    if (showDialog) {
      fetchTodayTimerHours(formData.date);
    }
  }, [showDialog, formData.date]);

  const fetchReports = async () => {
    try {
      const response = await api.get('/api/reports/daily');
      setReports(response.data);
    } catch (error) {
      toast.error('Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  };

  const fetchTodayTimerHours = async (date) => {
    try {
      const response = await api.get(`/api/timelogs/daily-summary/${date}`);
      const totalHours = response.data.total_hours || 0;
      setTodayHours(totalHours);
    } catch (error) {
      console.error('Failed to fetch timer hours:', error);
      setTodayHours(0);
    }
  };

  // Use centralized time formatter - format as H:M:S
  const formatHours = (hours) => {
    return formatTimeFromHours(hours, true); // H:M:S format
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent double submission
    if (submitting) {
      return;
    }
    
    // Validate that user has logged some hours
    if (todayHours === 0) {
      toast.error('No timer hours found for this date. Please log some work hours first.');
      return;
    }

    setSubmitting(true);

    try {
      await api.post('/api/reports/daily', {
        ...formData,
        date: new Date(formData.date).toISOString(),
        hours_worked: todayHours, // Use auto-calculated hours from timer
        projects: [],
      });
      toast.success('Report submitted successfully');
      setShowDialog(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        work_summary: '',
        blockers: '',
        next_day_plan: '',
      });
      setTodayHours(0);
      fetchReports();
    } catch (error) {
      toast.error('Failed to submit report');
    } finally {
      setSubmitting(false);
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
    <div className="space-y-6" data-testid="daily-reports">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
          Daily Reports
        </h2>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="bg-blue-900 hover:bg-blue-800" data-testid="submit-report-button">
              <Plus className="h-4 w-4 mr-2" />
              Submit Report
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="submit-report-dialog">
            <DialogHeader>
              <DialogTitle>Submit Daily Report</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Date *</Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                  max={new Date().toISOString().split('T')[0]}
                  data-testid="report-date-input"
                />
              </div>

              {/* Auto-calculated hours display */}
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border-2 border-blue-200 dark:border-blue-700">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-blue-900 dark:text-blue-300">Total Hours (Auto-calculated)</Label>
                    <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                      Based on your timer logs for this date
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {formatTimeCompact(todayHours)}
                    </div>
                    <div className="text-xs text-blue-700 dark:text-blue-400">
                      {formatTimeFromHours(todayHours, true)}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <Label>Work Summary *</Label>
                <Textarea
                  value={formData.work_summary}
                  onChange={(e) => setFormData({ ...formData, work_summary: e.target.value })}
                  required
                  rows={4}
                  placeholder="Describe what you worked on today..."
                  data-testid="report-summary-input"
                />
              </div>
              <div>
                <Label>Blockers</Label>
                <Textarea
                  value={formData.blockers}
                  onChange={(e) => setFormData({ ...formData, blockers: e.target.value })}
                  rows={2}
                  placeholder="Any issues or blockers you faced..."
                  data-testid="report-blockers-input"
                />
              </div>
              <div>
                <Label>Next Day Plan</Label>
                <Textarea
                  value={formData.next_day_plan}
                  onChange={(e) => setFormData({ ...formData, next_day_plan: e.target.value })}
                  rows={2}
                  placeholder="What you plan to work on tomorrow..."
                  data-testid="report-plan-input"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full bg-blue-900 hover:bg-blue-800" 
                data-testid="submit-report-form"
                disabled={todayHours === 0 || submitting}
              >
                {submitting ? 'Submitting...' : `Submit Report ${todayHours > 0 ? `(${formatHours(todayHours)})` : ''}`}
              </Button>
              {todayHours === 0 && (
                <p className="text-sm text-red-600 dark:text-red-400 text-center">
                  ⚠️ No timer hours logged for this date. Please log work hours first.
                </p>
              )}
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {reports.map((report) => (
          <div
            key={report.id}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700"
            data-testid={`report-${report.id}`}
          >
            <div className="flex items-start gap-4">
              <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg p-3">
                <FileText className="h-6 w-6 text-blue-900 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex-1">
                    {/* User name badge - prominent display */}
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg mb-2 font-semibold">
                      <User className="h-4 w-4" />
                      {report.user_name || 'Unknown User'}
                    </div>
                    <div className="flex items-center gap-3">
                      <h3 className="font-bold text-slate-900 dark:text-slate-100">
                        {new Date(report.date).toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </h3>
                    </div>
                  </div>
                  <span className="text-lg font-semibold text-blue-600 dark:text-blue-400">{formatTimeCompact(report.hours_worked || 0)}</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Work Summary</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{report.work_summary}</p>
                  </div>
                  {report.blockers && (
                    <div>
                      <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Blockers</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{report.blockers}</p>
                    </div>
                  )}
                  {report.next_day_plan && (
                    <div>
                      <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Next Day Plan</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{report.next_day_plan}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {reports.length === 0 && (
          <div className="text-center py-12 text-slate-500 dark:text-slate-400">
            No reports submitted yet
          </div>
        )}
      </div>
    </div>
  );
};

export default DailyReports;
