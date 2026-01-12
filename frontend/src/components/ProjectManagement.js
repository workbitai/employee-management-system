import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '../api';
import { Plus, FolderKanban, Package, Trash2, Users, User, Calendar, FileText, UserPlus, UserMinus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ImprovedProjectCreation from '@/components/ImprovedProjectCreation';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

const ProjectManagement = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedProjectDetails, setSelectedProjectDetails] = useState(null);
  const [showProjectDialog, setShowProjectDialog] = useState(false);
  const [showProjectDetailDialog, setShowProjectDetailDialog] = useState(false);
  const [showModuleDialog, setShowModuleDialog] = useState(false);
  const [showImprovedCreation, setShowImprovedCreation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingProjectDetails, setLoadingProjectDetails] = useState(false);
  const [showAddUserDialog, setShowAddUserDialog] = useState(false);
  const [selectedUserToAdd, setSelectedUserToAdd] = useState('');

  const [projectForm, setProjectForm] = useState({
    name: '',
    description: '',
    budget: '',
    start_date: '',
    end_date: '',
    team_members: [],
  });

  const [moduleForm, setModuleForm] = useState({
    project_id: '',
    name: '',
    description: '',
    estimated_hours: '',
    assigned_to: '',
  });

  useEffect(() => {
    fetchProjects();
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchModules(selectedProject);
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await api.get('/api/projects');
      setProjects(response.data);
    } catch (error) {
      toast.error('Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  const fetchModules = async (projectId) => {
    try {
      const response = await api.get(`/api/modules?project_id=${projectId}`);
      setModules(response.data);
    } catch (error) {
      toast.error('Failed to fetch modules');
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users');
    }
  };

  const handleDeleteProject = async (projectId, e) => {
    e.stopPropagation(); // Prevent card click
    
    if (!window.confirm('Are you sure you want to delete this project? All modules and tasks will also be deleted.')) {
      return;
    }

    try {
      await api.delete(`/api/projects/${projectId}`);
      toast.success('Project deleted successfully');
      fetchProjects();
      if (selectedProject === projectId) {
        setSelectedProject(null);
      }
      if (selectedProjectDetails?.id === projectId) {
        setShowProjectDetailDialog(false);
        setSelectedProjectDetails(null);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete project');
    }
  };

  const handleProjectClick = async (projectId) => {
    setLoadingProjectDetails(true);
    try {
      const response = await api.get(`/api/projects/${projectId}`);
      setSelectedProjectDetails(response.data);
      setShowProjectDetailDialog(true);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to fetch project details');
    } finally {
      setLoadingProjectDetails(false);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/projects', {
        ...projectForm,
        budget: 0, // Not needed for product-based company
        start_date: new Date(projectForm.start_date).toISOString(),
        end_date: new Date(projectForm.end_date).toISOString(),
      });
      toast.success('Project created successfully');
      setShowProjectDialog(false);
      setProjectForm({ name: '', description: '', budget: '', start_date: '', end_date: '', team_members: [] });
      fetchProjects();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create project');
    }
  };

  const handleCreateModule = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!moduleForm.project_id || !moduleForm.name || !moduleForm.estimated_hours || !moduleForm.assigned_to) {
      toast.error('Please fill all required fields');
      return;
    }
    
    try {
      await api.post('/api/modules', {
        project_id: moduleForm.project_id,
        name: moduleForm.name,
        description: moduleForm.description || '',
        allocated_hours: parseFloat(moduleForm.estimated_hours) || 0,
        assigned_to: moduleForm.assigned_to,
      });
      toast.success('Module created successfully');
      setShowModuleDialog(false);
      setModuleForm({ project_id: '', name: '', description: '', estimated_hours: '', assigned_to: '' });
      if (selectedProject) {
        fetchModules(selectedProject);
      }
    } catch (error) {
      toast.error('Failed to create module');
    }
  };

  const handleAddUserToProject = async () => {
    if (!selectedUserToAdd) {
      toast.error('Please select a user to add');
      return;
    }
    
    if (!selectedProjectDetails) {
      toast.error('No project selected');
      return;
    }

    try {
      await api.post(`/api/projects/${selectedProjectDetails.id}/add-user`, null, {
        params: { user_id: selectedUserToAdd }
      });
      toast.success('User added to project successfully');
      setShowAddUserDialog(false);
      setSelectedUserToAdd('');
      // Refresh project details
      handleProjectClick(selectedProjectDetails.id);
      fetchProjects();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add user to project');
    }
  };

  const handleRemoveUserFromProject = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to remove ${userName} from this project? All modules assigned to this user will also be deleted.`)) {
      return;
    }

    if (!selectedProjectDetails) {
      toast.error('No project selected');
      return;
    }

    try {
      const response = await api.post(`/api/projects/${selectedProjectDetails.id}/remove-user`, null, {
        params: { user_id: userId }
      });
      const deletedModules = response.data?.deleted_modules || 0;
      toast.success(`User removed successfully${deletedModules > 0 ? `. ${deletedModules} module(s) deleted.` : ''}`);
      // Refresh project details
      handleProjectClick(selectedProjectDetails.id);
      fetchProjects();
      if (selectedProject) {
        fetchModules(selectedProject);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove user from project');
    }
  };

  const handleDeleteModule = async (moduleId, moduleName) => {
    if (!window.confirm(`Are you sure you want to delete module "${moduleName}"? All tasks in this module will also be deleted.`)) {
      return;
    }

    try {
      await api.delete(`/api/modules/${moduleId}`);
      toast.success('Module deleted successfully');
      if (selectedProject) {
        fetchModules(selectedProject);
      }
      if (selectedProjectDetails) {
        handleProjectClick(selectedProjectDetails.id);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete module');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  const canCreateProject = user?.role === 'ceo' || user?.role === 'manager';

  if (showImprovedCreation) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Space Grotesk' }}>
            Create New Project (Hours-First Model)
          </h2>
        </div>
        <ImprovedProjectCreation
          users={users}
          onProjectCreated={() => {
            setShowImprovedCreation(false);
            fetchProjects();
          }}
          onCancel={() => setShowImprovedCreation(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="project-management">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100" style={{ fontFamily: 'Space Grotesk' }}>
          Projects & Modules
        </h2>
        <div className="flex gap-2">
          {canCreateProject && (
            <Button
              onClick={() => setShowImprovedCreation(true)}
              className="bg-blue-900 hover:bg-blue-800"
              data-testid="create-project-button"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Project
            </Button>
          )}
          {/* Old project creation dialog removed - using new workflow */}
          {canCreateProject && false && (
            <Dialog open={showProjectDialog} onOpenChange={setShowProjectDialog}>
              <DialogTrigger asChild>
                <Button className="bg-blue-900 hover:bg-blue-800" data-testid="old-create-project-button" style={{display: 'none'}}>
                  <Plus className="h-4 w-4 mr-2" />
                  Old Create
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl" data-testid="create-project-dialog">
                <DialogHeader>
                  <DialogTitle>Create New Project</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateProject} className="space-y-4">
                  <div>
                    <Label>Project Name *</Label>
                    <Input
                      value={projectForm.name}
                      onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                      required
                      data-testid="project-name-input"
                    />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Textarea
                      value={projectForm.description}
                      onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                      data-testid="project-description-input"
                    />
                  </div>
                  <div>
                    <Label>Team Members</Label>
                    <Select
                      value={projectForm.team_members[0] || ''}
                      onValueChange={(value) => {
                        if (value && !projectForm.team_members.includes(value)) {
                          setProjectForm({ ...projectForm, team_members: [...projectForm.team_members, value] });
                        }
                      }}
                    >
                      <SelectTrigger data-testid="project-team-select">
                        <SelectValue placeholder="Add team members" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((u) => (
                          <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {projectForm.team_members.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {projectForm.team_members.map((memberId) => {
                          const member = users.find(u => u.id === memberId);
                          return member ? (
                            <span key={memberId} className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                              {member.name}
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Start Date *</Label>
                      <Input
                        type="date"
                        value={projectForm.start_date}
                        onChange={(e) => setProjectForm({ ...projectForm, start_date: e.target.value })}
                        required
                        data-testid="project-start-date-input"
                      />
                    </div>
                    <div>
                      <Label>End Date *</Label>
                      <Input
                        type="date"
                        value={projectForm.end_date}
                        onChange={(e) => setProjectForm({ ...projectForm, end_date: e.target.value })}
                        required
                        data-testid="project-end-date-input"
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" data-testid="submit-create-project">
                    Create Project
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}

          {canCreateProject && (
            <Dialog open={showModuleDialog} onOpenChange={setShowModuleDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" data-testid="create-module-button">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Module
                </Button>
              </DialogTrigger>
            <DialogContent data-testid="create-module-dialog">
              <DialogHeader>
                <DialogTitle>Create New Module</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateModule} className="space-y-4">
                <div>
                  <Label>Project *</Label>
                  <Select
                    value={moduleForm.project_id}
                    onValueChange={(value) => setModuleForm({ ...moduleForm, project_id: value })}
                  >
                    <SelectTrigger data-testid="module-project-select">
                      <SelectValue placeholder="Select project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>{project.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Module Name *</Label>
                  <Input
                    value={moduleForm.name}
                    onChange={(e) => setModuleForm({ ...moduleForm, name: e.target.value })}
                    required
                    data-testid="module-name-input"
                  />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={moduleForm.description}
                    onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
                    data-testid="module-description-input"
                  />
                </div>
                <div>
                  <Label>Estimated Hours *</Label>
                  <Input
                    type="number"
                    value={moduleForm.estimated_hours}
                    onChange={(e) => setModuleForm({ ...moduleForm, estimated_hours: e.target.value })}
                    required
                    data-testid="module-hours-input"
                  />
                </div>
                <div>
                  <Label>Assign To User *</Label>
                  <Select
                    value={moduleForm.assigned_to}
                    onValueChange={(value) => setModuleForm({ ...moduleForm, assigned_to: value })}
                    required
                  >
                    <SelectTrigger data-testid="module-assigned-select">
                      <SelectValue placeholder="Select user to assign module" />
                    </SelectTrigger>
                    <SelectContent>
                      {users
                        .filter(u => ['developer', 'designer', 'qa_tester', 'team_lead', 'manager'].includes(u.role))
                        .map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.name} ({user.role.replace('_', ' ').toUpperCase()})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" data-testid="submit-create-module">
                  Create Module
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          )}
        </div>
      </div>

      <Tabs defaultValue="projects">
        <TabsList>
          <TabsTrigger value="projects" data-testid="projects-tab">Projects</TabsTrigger>
          <TabsTrigger value="modules" data-testid="modules-tab">Modules</TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div
                key={project.id}
                className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 card-hover cursor-pointer relative"
                onClick={() => handleProjectClick(project.id)}
                data-testid={`project-card-${project.id}`}
              >
                {(user?.role === 'ceo' || user?.role === 'manager') && (
                  <button
                    onClick={(e) => handleDeleteProject(project.id, e)}
                    className="absolute top-4 right-4 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    data-testid={`delete-project-${project.id}`}
                  >
                    <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
                  </button>
                )}
                <div className="flex items-center gap-3 mb-4">
                  <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg p-3">
                    <FolderKanban className="h-6 w-6 text-blue-900 dark:text-blue-400" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100">{project.name}</h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 line-clamp-2">{project.description || 'No description'}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className={`px-2 py-1 rounded-full ${
                    project.status === 'active' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-300'
                  }`}>
                    {project.status}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">{project.team_members_count || project.team_members?.length || 0} members</span>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="modules" className="space-y-4">
          {selectedProject ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {modules.map((module) => (
                <div
                  key={module.id}
                  className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 card-hover"
                  data-testid={`module-card-${module.id}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-green-100 dark:bg-green-900/30 rounded-lg p-3">
                        <Package className="h-6 w-6 text-green-900 dark:text-green-400" />
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100">{module.name}</h3>
                    </div>
                    {(user?.role === 'ceo' || user?.role === 'manager') && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteModule(module.id, module.name);
                        }}
                        className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Delete module"
                      >
                        <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 line-clamp-2">{module.description || 'No description'}</p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Estimated</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">{module.estimated_hours}h</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Actual</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">{module.actual_hours.toFixed(2)}h</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                      <div
                        className="bg-blue-900 h-2 rounded-full"
                        style={{ width: `${Math.min((module.actual_hours / module.estimated_hours) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500 dark:text-slate-400">
              Select a project to view its modules
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Project Detail Dialog */}
      <Dialog open={showProjectDetailDialog} onOpenChange={setShowProjectDetailDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Project Details</DialogTitle>
            <DialogDescription>View complete information about this project</DialogDescription>
          </DialogHeader>
          
          {loadingProjectDetails ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 dark:border-blue-600"></div>
            </div>
          ) : selectedProjectDetails ? (
            <div className="space-y-6 mt-4">
              {/* Project Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-4">
                  <div className="bg-blue-100 dark:bg-blue-900/30 rounded-lg p-4">
                    <FolderKanban className="h-8 w-8 text-blue-900 dark:text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{selectedProjectDetails.name}</h2>
                    <div className="flex items-center gap-3 mt-2">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        selectedProjectDetails.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-slate-100 text-slate-800'
                      }`}>
                        {selectedProjectDetails.status || 'active'}
                      </span>
                      {selectedProjectDetails.created_at && (
                        <span className="text-sm text-slate-500 flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          Created: {new Date(selectedProjectDetails.created_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {(user?.role === 'ceo' || user?.role === 'manager') && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteProject(selectedProjectDetails.id, { stopPropagation: () => {} })}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Project
                  </Button>
                )}
              </div>

              {/* Project Description */}
              <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">Description</h3>
                </div>
                <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {selectedProjectDetails.description || 'No description provided for this project.'}
                </p>
              </div>

              {/* Project Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-5 w-5 text-blue-900 dark:text-blue-400" />
                    <span className="font-semibold text-slate-900 dark:text-slate-100">Team Members</span>
                  </div>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-400">{selectedProjectDetails.team_members_count || 0}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">People working on this project</p>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Package className="h-5 w-5 text-green-900 dark:text-green-400" />
                    <span className="font-semibold text-slate-900 dark:text-slate-100">Modules</span>
                  </div>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-400">{selectedProjectDetails.modules_count || 0}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">Total modules in project</p>
                </div>
              </div>

              {/* Team Members */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">Team Members</h3>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      ({selectedProjectDetails.team_members_details?.length || 0})
                    </span>
                  </div>
                  {(user?.role === 'ceo' || user?.role === 'manager') && (
                    <Button
                      size="sm"
                      onClick={() => setShowAddUserDialog(true)}
                      className="bg-blue-900 hover:bg-blue-800"
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Add User
                    </Button>
                  )}
                </div>
                {selectedProjectDetails.team_members_details && selectedProjectDetails.team_members_details.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedProjectDetails.team_members_details.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 p-3 bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                      >
                        <div className="w-10 h-10 rounded-full bg-blue-900 dark:bg-blue-800 flex items-center justify-center text-white font-bold">
                          {member.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{member.name}</p>
                          <p className="text-sm text-slate-500 dark:text-slate-400 capitalize">
                            {member.role?.replace('_', ' ') || 'Member'}
                          </p>
                        </div>
                        {(user?.role === 'ceo' || user?.role === 'manager') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveUserFromProject(member.id, member.name);
                            }}
                            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                            title="Remove user from project"
                          >
                            <UserMinus className="h-4 w-4 text-red-600 dark:text-red-400" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                    No team members yet. Add users to get started.
                  </div>
                )}
              </div>

              {/* Project Creator */}
              {selectedProjectDetails.created_by_user && (
                <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">Created By</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-700 dark:bg-slate-600 flex items-center justify-center text-white font-bold">
                      {selectedProjectDetails.created_by_user.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{selectedProjectDetails.created_by_user.name}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{selectedProjectDetails.created_by_user.email}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Dates */}
              {(selectedProjectDetails.start_date || selectedProjectDetails.end_date) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedProjectDetails.start_date && (
                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">Start Date</h3>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">
                        {new Date(selectedProjectDetails.start_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  )}
                  {selectedProjectDetails.end_date && (
                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">End Date</h3>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">
                        {new Date(selectedProjectDetails.end_date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500 dark:text-slate-400">No project details available</div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add User Dialog */}
      <Dialog open={showAddUserDialog} onOpenChange={setShowAddUserDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add User to Project</DialogTitle>
            <DialogDescription>Select a user to add to this project</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Select User *</Label>
              <Select
                value={selectedUserToAdd}
                onValueChange={setSelectedUserToAdd}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a user to add" />
                </SelectTrigger>
                <SelectContent>
                  {users
                    .filter(u => {
                      // Filter out users already in the project
                      const existingMemberIds = selectedProjectDetails?.team_members_details?.map(m => m.id) || [];
                      return !existingMemberIds.includes(u.id);
                    })
                    .filter(u => ['developer', 'designer', 'qa_tester', 'team_lead', 'manager'].includes(u.role))
                    .map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name} ({user.role.replace('_', ' ').toUpperCase()})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => {
                setShowAddUserDialog(false);
                setSelectedUserToAdd('');
              }}>
                Cancel
              </Button>
              <Button onClick={handleAddUserToProject} className="bg-blue-900 hover:bg-blue-800">
                Add User
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProjectManagement;
