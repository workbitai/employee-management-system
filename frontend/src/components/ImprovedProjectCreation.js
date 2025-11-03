import { useState } from 'react';
import api from '../api';
import { Plus, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const ImprovedProjectCreation = ({ users, onProjectCreated, onCancel }) => {
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [modules, setModules] = useState([]);
  const [currentModule, setCurrentModule] = useState({
    name: '',
    description: '',
    allocated_hours: '',
    assigned_to: ''
  });

  const handleAddModule = () => {
    if (!currentModule.name || !currentModule.allocated_hours || !currentModule.assigned_to) {
      toast.error('Please fill all module fields');
      return;
    }

    setModules([...modules, { ...currentModule, id: Date.now() }]);
    setCurrentModule({
      name: '',
      description: '',
      allocated_hours: '',
      assigned_to: ''
    });
    toast.success('Module added');
  };

  const handleRemoveModule = (id) => {
    setModules(modules.filter(m => m.id !== id));
  };

  const handleCreateProject = async () => {
    if (!projectName) {
      toast.error('Please enter project name');
      return;
    }

    if (modules.length === 0) {
      toast.error('Please add at least one module');
      return;
    }

    try {
      // Create project
      const projectResponse = await api.post('/api/projects/hours-first', null, {
        params: {
          name: projectName,
          description: projectDescription
        }
      });

      const projectId = projectResponse.data.id;

      // Create all modules
      for (const module of modules) {
        await api.post('/api/modules/hours-first', null, {
          params: {
            project_id: projectId,
            name: module.name,
            description: module.description,
            allocated_hours: parseFloat(module.allocated_hours),
            assigned_to: module.assigned_to
          }
        });
      }

      toast.success('Project created successfully with all modules');
      onProjectCreated();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create project');
    }
  };

  const getAssignedUserName = (userId) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : 'Unknown';
  };

  return (
    <div className="space-y-6">
      {/* Project Details */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-blue-200 dark:border-blue-700">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">Project Details</h3>
        <div className="space-y-4">
          <div>
            <Label>Project Name *</Label>
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g., Racing Game 2024"
              data-testid="project-name-input"
            />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder="Brief description of the project..."
              rows={3}
              data-testid="project-description-input"
            />
          </div>
        </div>
      </div>

      {/* Add Module Section */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-green-200 dark:border-green-700">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">Add Module</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Module Name *</Label>
              <Input
                value={currentModule.name}
                onChange={(e) => setCurrentModule({ ...currentModule, name: e.target.value })}
                placeholder="e.g., Player Movement System"
                data-testid="module-name-input"
              />
            </div>
            <div>
              <Label>Allocated Hours *</Label>
              <Input
                type="number"
                step="0.5"
                value={currentModule.allocated_hours}
                onChange={(e) => setCurrentModule({ ...currentModule, allocated_hours: e.target.value })}
                placeholder="e.g., 40"
                data-testid="module-hours-input"
              />
            </div>
          </div>

          <div>
            <Label>Module Description</Label>
            <Textarea
              value={currentModule.description}
              onChange={(e) => setCurrentModule({ ...currentModule, description: e.target.value })}
              placeholder="What needs to be done in this module..."
              rows={2}
              data-testid="module-description-input"
            />
          </div>

          <div>
            <Label>Assign to User *</Label>
            <Select
              value={currentModule.assigned_to}
              onValueChange={(value) => setCurrentModule({ ...currentModule, assigned_to: value })}
            >
              <SelectTrigger data-testid="module-user-select">
                <SelectValue placeholder="Select a team member" />
              </SelectTrigger>
              <SelectContent>
                {users.filter(u => ['developer', 'designer', 'team_lead', 'manager'].includes(u.role)).map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name} - {user.role.replace('_', ' ').toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            onClick={handleAddModule}
            className="w-full bg-green-600 hover:bg-green-700"
            data-testid="add-module-button"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Module
          </Button>
        </div>
      </div>

      {/* Added Modules List */}
      {modules.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">
            Modules Added ({modules.length})
          </h3>
          <div className="space-y-3">
            {modules.map((module, index) => (
              <div
                key={module.id}
                className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600"
                data-testid={`module-item-${index}`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-bold text-slate-900 dark:text-slate-100">{index + 1}.</span>
                    <h4 className="font-bold text-slate-900 dark:text-slate-100">{module.name}</h4>
                    <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded text-xs font-medium">
                      {module.allocated_hours}h
                    </span>
                  </div>
                  {module.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 ml-6 mb-2">{module.description}</p>
                  )}
                  <div className="flex items-center gap-2 ml-6">
                    <Users className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <span className="text-sm text-slate-600 dark:text-slate-300">
                      Assigned to: <span className="font-medium">{getAssignedUserName(module.assigned_to)}</span>
                    </span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleRemoveModule(module.id)}
                  data-testid={`remove-module-${index}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button
          onClick={handleCreateProject}
          disabled={modules.length === 0}
          className="flex-1 h-12 bg-blue-900 hover:bg-blue-800 text-lg"
          data-testid="create-project-button"
        >
          Create Project with {modules.length} Module{modules.length !== 1 ? 's' : ''}
        </Button>
        <Button
          onClick={onCancel}
          variant="outline"
          className="px-8 h-12"
          data-testid="cancel-button"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default ImprovedProjectCreation;
