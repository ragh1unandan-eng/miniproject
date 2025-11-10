import React, { useState, useEffect } from 'react';
import { taskAPI } from '../../services/api';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { PlusIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import OptionsMenu from '../OptionsMenu';
import toast from 'react-hot-toast';

const ListView = ({ tasks, onUpdate, projectId }) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
    projectId: projectId || null,
  });

  // Keep formData.projectId in sync if parent passes projectId
  useEffect(() => {
    setFormData((prev) => ({ ...prev, projectId: projectId || null }));
  }, [projectId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      // Ensure projectId is sent when creating from within a project
      const payload = { ...formData };
      if (projectId) payload.projectId = projectId;
      await taskAPI.create(payload);
      toast.success('Task created!');
      setShowCreateModal(false);
      setFormData({ title: '', description: '', priority: 'medium', dueDate: '', projectId: projectId || null });
      onUpdate();
    } catch (error) {
      console.error('Task creation error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to create task';
      toast.error(errorMessage);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await taskAPI.update(taskId, { status: newStatus });
      onUpdate();
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  const handleDelete = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await taskAPI.delete(taskId);
      toast.success('Task deleted');
      onUpdate();
    } catch (error) {
      console.error('Task delete error:', error);
      toast.error('Failed to delete task');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    try {
      await taskAPI.update(selectedTask.id, formData);
      toast.success('Task updated');
      setShowEditModal(false);
      setSelectedTask(null);
      setFormData({ title: '', description: '', priority: 'medium', dueDate: '', projectId: projectId || null });
      onUpdate();
    } catch (error) {
      console.error('Task update error:', error);
      toast.error('Failed to update task');
    }
  };

  const getPriorityColor = (priority) => {
    const colors = {
      urgent: 'bg-red-100 text-red-800',
      high: 'bg-orange-100 text-orange-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800',
    };
    return colors[priority] || colors.medium;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <PlusIcon className="h-5 w-5" />
          <span>New Task</span>
        </button>
      </div>

      <div className="card">
        <div className="space-y-2">
          {tasks.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No tasks yet</p>
          ) : (
            tasks.map((task, index) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center space-x-4 p-4 border-b border-gray-200 last:border-0 hover:bg-gray-50 transition-colors"
              >
                <button
                  onClick={() =>
                    handleStatusChange(
                      task.id,
                      task.status === 'done' ? 'todo' : 'done'
                    )
                  }
                  className={`flex-shrink-0 ${
                    task.status === 'done' ? 'text-green-600' : 'text-gray-400'
                  }`}
                >
                  <CheckCircleIcon className="h-6 w-6" />
                </button>
                <div className="flex-1 min-w-0">
                  <h3
                    className={`font-medium text-gray-900 ${
                      task.status === 'done' ? 'line-through text-gray-500' : ''
                    }`}
                  >
                    {task.title}
                  </h3>
                  {task.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-1">
                      {task.description}
                    </p>
                  )}
                  <div className="flex items-center space-x-3 mt-2">
                    {task.dueDate && (
                      <span className="text-xs text-gray-500">
                        Due: {format(new Date(task.dueDate), 'MMM d, yyyy')}
                      </span>
                    )}
                    {task.project && (
                      <span className="text-xs text-gray-500">
                        {task.project.name}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(task.priority)}`}>
                    {task.priority}
                  </span>
                  <OptionsMenu
                    onEdit={() => {
                      setSelectedTask(task);
                      setFormData({
                        title: task.title,
                        description: task.description || '',
                        priority: task.priority || 'medium',
                        dueDate: task.dueDate ? task.dueDate.split('T')[0] : '' ,
                        projectId: task.projectId || projectId || null
                      });
                      setShowEditModal(true);
                    }}
                    onDelete={() => handleDelete(task.id)}
                  />
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task.id, e.target.value)}
                    className="text-sm border border-gray-300 rounded-md px-2 py-1"
                  >
                    <option value="todo">Todo</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Create Task</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="input-field"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">Create</button>
              </div>
              {/* Hidden projectId (kept in sync via prop) */}
              {projectId && (
                <input type="hidden" value={projectId} readOnly />
              )}
            </form>
          </motion.div>
        </div>
      )}
      {/* Edit Modal */}
      {showEditModal && selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Edit Task</h2>
            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="input-field"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedTask(null);
                    setFormData({ title: '', description: '', priority: 'medium', dueDate: '', projectId: projectId || null });
                  }}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">Save</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ListView;
