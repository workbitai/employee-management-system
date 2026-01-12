import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { HardDrive, Trash2, RefreshCw, AlertCircle, CheckCircle, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';

const FileManagement = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [daysToDelete, setDaysToDelete] = useState(30);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/admin/chat-files/stats');
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to fetch file statistics');
      console.error('File stats error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCleanup = async () => {
    if (daysToDelete < 7) {
      toast.error('Cannot delete files newer than 7 days');
      return;
    }

    setIsDeleting(true);
    try {
      const response = await api.delete(`/api/admin/chat-files/cleanup?days=${daysToDelete}`);
      const result = response.data;
      
      toast.success(
        `Successfully deleted ${result.deleted_count} files and freed ${result.freed_space_mb} MB!`,
        { duration: 5000 }
      );
      
      setShowDeleteDialog(false);
      fetchStats(); // Refresh stats
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Failed to cleanup files';
      toast.error(errorMsg);
      console.error('Cleanup error:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
      </div>
    );
  }

  // Calculate percentages for visual display
  const todayFiles = stats?.files?.filter(f => f.age_days === 0).length || 0;
  const weekFiles = stats?.files?.filter(f => f.age_days > 0 && f.age_days <= 7).length || 0;
  const monthFiles = stats?.files?.filter(f => f.age_days > 7 && f.age_days <= 30).length || 0;
  const oldFiles = stats?.files?.filter(f => f.age_days > 30).length || 0;

  return (
    <div className="space-y-6" data-testid="file-management">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
            File Storage Management
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Manage chat file uploads and storage
          </p>
        </div>
        <Button 
          onClick={fetchStats} 
          variant="outline"
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Storage Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Files */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-500 rounded-lg p-3">
              <FileText className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Total Files</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{stats?.total_files || 0}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Chat attachments</p>
        </div>

        {/* Total Size */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-500 rounded-lg p-3">
              <HardDrive className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Storage Used</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{stats?.total_size_mb || 0} MB</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Total space</p>
        </div>

        {/* Old Files */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-500 rounded-lg p-3">
              <AlertCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Files (30+ days)</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{oldFiles}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Can be cleaned</p>
        </div>

        {/* Recent Files */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-500 rounded-lg p-3">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Recent Files (7 days)</h3>
          <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">{weekFiles + todayFiles}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Active files</p>
        </div>
      </div>

      {/* File Breakdown */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4" style={{ fontFamily: 'Space Grotesk' }}>
          Files by Age
        </h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-slate-700 dark:text-slate-300">Today</span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">{todayFiles} files</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="text-slate-700 dark:text-slate-300">1-7 days old</span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">{weekFiles} files</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span className="text-slate-700 dark:text-slate-300">8-30 days old</span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">{monthFiles} files</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-slate-700 dark:text-slate-300">30+ days old</span>
            </div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">{oldFiles} files</span>
          </div>
        </div>
      </div>

      {/* Cleanup Section */}
      <div className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-xl p-6 border border-orange-200 dark:border-orange-700">
        <div className="flex items-start gap-4">
          <div className="bg-orange-500 rounded-lg p-3">
            <Trash2 className="h-6 w-6 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
              Storage Cleanup
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              Delete old chat files to free up storage space. Files older than 30 days can be safely removed.
              <span className="block mt-2 text-orange-600 dark:text-orange-400 font-semibold">
                ⚠️ Warning: Deleting files will break download links in old chat messages!
              </span>
            </p>
            <div className="flex items-center gap-3">
              <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <DialogTrigger asChild>
                  <Button variant="destructive" className="gap-2">
                    <Trash2 className="h-4 w-4" />
                    Clean Up Old Files
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Delete Old Chat Files</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4">
                      <div className="flex gap-3">
                        <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                          <p className="font-semibold mb-1">Important Warning:</p>
                          <ul className="list-disc list-inside space-y-1 text-xs">
                            <li>This will permanently delete files from the server</li>
                            <li>Old chat messages will show "File not found" error</li>
                            <li>This action cannot be undone</li>
                            <li>Minimum: Can only delete files 7+ days old</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Delete files older than (days):</Label>
                      <Input
                        type="number"
                        min="7"
                        value={daysToDelete}
                        onChange={(e) => setDaysToDelete(parseInt(e.target.value) || 30)}
                        className="w-full"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Recommended: 30-60 days for active systems, 90+ days for archival
                      </p>
                    </div>

                    {stats && (
                      <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                          <p className="font-semibold mb-2">Current Statistics:</p>
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span>Total files:</span>
                              <span className="font-semibold">{stats.total_files}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Total size:</span>
                              <span className="font-semibold">{stats.total_size_mb} MB</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Files 30+ days old:</span>
                              <span className="font-semibold text-orange-600 dark:text-orange-400">{oldFiles}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                      Cancel
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={handleCleanup}
                      disabled={isDeleting || daysToDelete < 7}
                    >
                      {isDeleting ? (
                        <>
                          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Files
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Button variant="outline" onClick={fetchStats} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                Refresh Stats
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Storage Location Info */}
      <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Storage Information</h3>
        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-start gap-2">
            <span className="font-semibold min-w-24">Location:</span>
            <code className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-xs flex-1">
              backend/uploads/chat_files/
            </code>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-semibold min-w-24">File Format:</span>
            <code className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-xs">
              UUID-originalname.ext
            </code>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-semibold min-w-24">Oldest File:</span>
            <span className="text-xs">
              {stats?.oldest_file_date 
                ? new Date(stats.oldest_file_date).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })
                : 'N/A'}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-semibold min-w-24">Newest File:</span>
            <span className="text-xs">
              {stats?.newest_file_date 
                ? new Date(stats.newest_file_date).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })
                : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* Tips */}
      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-700">
        <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-300 mb-3 flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          Cleanup Recommendations
        </h3>
        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
          <li className="flex items-start gap-2">
            <span className="text-green-500">✓</span>
            <span><strong>Small teams (&lt;10 users):</strong> Clean up every 3 months, keep 90 days</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500">✓</span>
            <span><strong>Medium teams (10-50):</strong> Clean up monthly, keep 60 days</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500">✓</span>
            <span><strong>Large teams (50+):</strong> Clean up bi-weekly, keep 30 days</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-orange-500">⚠</span>
            <span><strong>Always keep files from last 7 days</strong> (system enforced)</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default FileManagement;

