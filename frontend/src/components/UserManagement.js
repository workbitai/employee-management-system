import { useState, useEffect } from 'react';
import api from '../api';
import { Plus, Trash2, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditSalaryDialog, setShowEditSalaryDialog] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editSalaryForm, setEditSalaryForm] = useState({
    salary: '',
    effective_date: new Date().toISOString().split('T')[0],
    reason: ''
  });
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    password: '',
    role: '',
    department: '',
    salary: '',
    manager_id: '',
    team_lead_id: '',
  });

  const getProfilePhotoUrl = (filename) => {
    if (!filename) return null;
    const base = api.defaults.baseURL;
    return `${base}/api/users/profile-photo/${filename}`;
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/users');
      setUsers(response.data);
    } catch (error) {
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        salary: parseFloat(formData.salary) || 0,
      };
      // Remove empty string values for manager_id and team_lead_id
      if (!payload.manager_id) delete payload.manager_id;
      if (!payload.team_lead_id) delete payload.team_lead_id;
      
      await api.post('/api/users', payload);
      toast.success('User created successfully');
      setShowCreateDialog(false);
      setFormData({ 
        email: '', 
        name: '', 
        password: '', 
        role: '', 
        department: '', 
        salary: '',
        manager_id: '',
        team_lead_id: '',
      });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create user');
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      await api.delete(`/api/users/${userId}`);
      toast.success('User deleted successfully');
      fetchUsers();
    } catch (error) {
      toast.error('Failed to delete user');
    }
  };

  const handleEditSalary = (user) => {
    setEditingUser(user);
    setEditSalaryForm({
      salary: user.salary || '',
      effective_date: new Date().toISOString().split('T')[0],
      reason: ''
    });
    setShowEditSalaryDialog(true);
  };

  const handleUpdateSalary = async (e) => {
    e.preventDefault();
    
    try {
      await api.put(`/api/users/${editingUser.id}/salary`, {
        salary: parseFloat(editSalaryForm.salary),
        effective_date: editSalaryForm.effective_date,
        reason: editSalaryForm.reason
      });
      
      toast.success('Salary updated successfully');
      setShowEditSalaryDialog(false);
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update salary');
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
    <div className="space-y-6" data-testid="user-management">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
          User Management
        </h2>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-blue-900 hover:bg-blue-800" data-testid="create-user-button">
              <Plus className="h-4 w-4 mr-2" />
              Create User
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="create-user-dialog">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label>Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="user-name-input"
                />
              </div>
              <div>
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  data-testid="user-email-input"
                />
              </div>
              <div>
                <Label>Password *</Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  data-testid="user-password-input"
                />
              </div>
              <div>
                <Label>Role *</Label>
                <Select 
                  value={formData.role} 
                  onValueChange={(value) => setFormData({ ...formData, role: value, manager_id: '', team_lead_id: '' })}
                >
                  <SelectTrigger data-testid="user-role-select">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="developer">Developer</SelectItem>
                    <SelectItem value="designer">Designer</SelectItem>
                    <SelectItem value="qa_tester">QA Tester</SelectItem>
                    <SelectItem value="team_lead">Team Lead</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Department</Label>
                <Input
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  data-testid="user-department-input"
                />
              </div>
              <div>
                <Label>Salary (Monthly)</Label>
                <Input
                  type="number"
                  value={formData.salary}
                  onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                  data-testid="user-salary-input"
                />
              </div>
              
              {/* Manager selection - show for developer, designer, qa_tester, team_lead */}
              {['developer', 'designer', 'qa_tester', 'team_lead'].includes(formData.role) && (
                <div>
                  <Label>Manager *</Label>
                  <Select
                    value={formData.manager_id}
                    onValueChange={(value) => setFormData({ ...formData, manager_id: value })}
                  >
                    <SelectTrigger data-testid="user-manager-select">
                      <SelectValue placeholder="Select manager" />
                    </SelectTrigger>
                    <SelectContent>
                      {users
                        .filter(u => u.role === 'manager')
                        .map((manager) => (
                          <SelectItem key={manager.id} value={manager.id}>
                            {manager.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Team Lead selection - show for developer, designer, qa_tester */}
              {['developer', 'designer', 'qa_tester'].includes(formData.role) && (
                <div>
                  <Label>Team Lead *</Label>
                  <Select
                    value={formData.team_lead_id}
                    onValueChange={(value) => setFormData({ ...formData, team_lead_id: value })}
                  >
                    <SelectTrigger data-testid="user-team-lead-select">
                      <SelectValue placeholder="Select team lead" />
                    </SelectTrigger>
                    <SelectContent>
                      {users
                        .filter(u => u.role === 'team_lead')
                        .map((teamLead) => (
                          <SelectItem key={teamLead.id} value={teamLead.id}>
                            {teamLead.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              
              <Button type="submit" className="w-full" data-testid="submit-create-user">
                Create User
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-600">
              <tr>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Name</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Email</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Role</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Department</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Salary</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30" data-testid={`user-row-${user.id}`}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-900 dark:text-blue-300 font-bold overflow-hidden">
                        {user.profile_photo ? (
                          <img
                            src={getProfilePhotoUrl(user.profile_photo)}
                            alt={(user.nickname || user.name) || 'User'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          user.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="font-medium text-slate-900 dark:text-slate-100 block truncate">{user.nickname?.trim() ? user.nickname : user.name}</span>
                        {user.nickname?.trim() && (
                          <span className="text-xs text-slate-500 dark:text-slate-400 block truncate">{user.name}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">{user.email}</td>
                  <td className="p-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 capitalize">
                      {user.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">{user.department || 'N/A'}</td>
                  <td className="p-4 text-slate-600 dark:text-slate-300">{user.salary ? `₹${user.salary}` : 'N/A'}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditSalary(user)}
                        data-testid={`edit-salary-${user.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(user.id)}
                        disabled={user.role === 'ceo'}
                        data-testid={`delete-user-${user.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Salary Dialog */}
      <Dialog open={showEditSalaryDialog} onOpenChange={setShowEditSalaryDialog}>
        <DialogContent data-testid="edit-salary-dialog">
          <DialogHeader>
            <DialogTitle>Edit Salary - {editingUser?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateSalary} className="space-y-4">
            <div>
              <Label>Monthly Salary *</Label>
              <Input
                type="number"
                value={editSalaryForm.salary}
                onChange={(e) => setEditSalaryForm({ ...editSalaryForm, salary: e.target.value })}
                placeholder="5000"
                required
                data-testid="edit-salary-input"
              />
            </div>

            <div>
              <Label>Effective Date *</Label>
              <Input
                type="date"
                value={editSalaryForm.effective_date}
                onChange={(e) => setEditSalaryForm({ ...editSalaryForm, effective_date: e.target.value })}
                required
                data-testid="edit-effective-date-input"
              />
            </div>

            <div>
              <Label>Reason for Change *</Label>
              <Textarea
                value={editSalaryForm.reason}
                onChange={(e) => setEditSalaryForm({ ...editSalaryForm, reason: e.target.value })}
                rows={3}
                placeholder="e.g., Performance review, promotion, market adjustment..."
                required
                data-testid="edit-reason-input"
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit" className="flex-1" data-testid="submit-salary-update">
                Update Salary
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEditSalaryDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserManagement;
