import { useState } from 'react';
import api from '../api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

const ImprovedProjectCreation = ({ onProjectCreated, onCancel }) => {
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCreateProject = async (e) => {
    if (e) e.preventDefault();
    if (!projectName.trim()) {
      toast.error('Please enter project name');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/projects/hours-first', null, {
        params: {
          name: projectName.trim(),
          description: projectDescription.trim()
        }
      });

      toast.success('Project created successfully!');
      onProjectCreated();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Project Details */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-4">Project Details</h3>
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <Label className="font-semibold text-slate-700 dark:text-slate-300">Project Name *</Label>
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Oops World / E-Commerce Mobile App"
              className="mt-1"
              data-testid="project-name-input"
              required
            />
          </div>
          <div>
            <Label className="font-semibold text-slate-700 dark:text-slate-300">Description</Label>
            <Textarea
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder="Brief description of the project requirements..."
              rows={4}
              className="mt-1"
              data-testid="project-description-input"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
            <Button
              type="submit"
              disabled={submitting}
              className="flex-1 h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl"
              data-testid="create-project-button"
            >
              {submitting ? 'Creating Project...' : 'Create Project'}
            </Button>
            <Button
              type="button"
              onClick={onCancel}
              variant="outline"
              className="px-6 h-11 rounded-xl"
              data-testid="cancel-button"
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ImprovedProjectCreation;
