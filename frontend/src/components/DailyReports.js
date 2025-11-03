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

const DailyReports = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    work_summary: '',
    hours_worked: '',
    blockers: '',
    next_day_plan: '',
  });

  useEffect(() => {
    if (user) {
      fetchReports();
    }
  }, [user]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/reports/daily', {
        ...formData,
        date: new Date(formData.date).toISOString(),
        hours_worked: parseFloat(formData.hours_worked),
        projects: [],
      });
      toast.success('Report submitted successfully');
      setShowDialog(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        work_summary: '',
        hours_worked: '',
        blockers: '',
        next_day_plan: '',
      });
      fetchReports();
    } catch (error) {
      toast.error('Failed to submit report');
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
                  data-testid="report-date-input"
                />
              </div>
              <div>
                <Label>Work Summary *</Label>
                <Textarea
                  value={formData.work_summary}
                  onChange={(e) => setFormData({ ...formData, work_summary: e.target.value })}
                  required
                  rows={4}
                  data-testid="report-summary-input"
                />
              </div>
              <div>
                <Label>Hours Worked *</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={formData.hours_worked}
                  onChange={(e) => setFormData({ ...formData, hours_worked: e.target.value })}
                  required
                  data-testid="report-hours-input"
                />
              </div>
              <div>
                <Label>Blockers</Label>
                <Textarea
                  value={formData.blockers}
                  onChange={(e) => setFormData({ ...formData, blockers: e.target.value })}
                  rows={2}
                  data-testid="report-blockers-input"
                />
              </div>
              <div>
                <Label>Next Day Plan</Label>
                <Textarea
                  value={formData.next_day_plan}
                  onChange={(e) => setFormData({ ...formData, next_day_plan: e.target.value })}
                  rows={2}
                  data-testid="report-plan-input"
                />
              </div>
              <Button type="submit" className="w-full" data-testid="submit-report-form">
                Submit Report
              </Button>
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
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">
                      {new Date(report.date).toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </h3>
                    {report.user_name && (
                      <div className="flex items-center gap-1 mt-1 text-sm text-slate-600 dark:text-slate-400">
                        <User className="h-3 w-3" />
                        <span>{report.user_name}</span>
                      </div>
                    )}
                  </div>
                  <span className="text-sm text-slate-500 dark:text-slate-400">{report.hours_worked}h</span>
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
