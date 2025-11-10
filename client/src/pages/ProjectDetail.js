import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { projectAPI, taskAPI, aiAPI, teamAPI } from '../services/api';
import { useSocket } from '../contexts/SocketContext';
import { motion } from 'framer-motion';
import { SparklesIcon, PlusIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import ListView from '../components/views/ListViewFixed';

const ProjectDetail = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [team, setTeam] = useState(null);
  const [newMemberId, setNewMemberId] = useState('');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const socket = useSocket();

  // Fetch project and tasks when id changes
  useEffect(() => {
    fetchProject();
    fetchTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Socket join/unsubscribe when project becomes available
  useEffect(() => {
    if (!socket || !project) return;
    socket.emit('join-project', project.id);
    socket.on('task-created', () => fetchTasks());
    socket.on('task-updated', () => fetchTasks());

    return () => {
      socket.off('task-created');
      socket.off('task-updated');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, project]);

  const fetchProject = async () => {
    try {
      const res = await projectAPI.getById(id);
      setProject(res.data);
      // if project belongs to a team, fetch team members
      if (res.data?.teamId) {
        try {
          const t = await teamAPI.getById(res.data.teamId);
          setTeam(t.data);
        } catch (err) {
          console.warn('Failed to fetch team for project', err);
        }
      } else {
        setTeam(null);
      }
    } catch (error) {
      toast.error('Failed to fetch project');
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await taskAPI.getAll({ projectId: id });
      setTasks(res.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const handleGenerateSummary = async () => {
    try {
      const res = await aiAPI.summarize(id);
      setSummary(res.data);
      toast.success('Summary generated!');
    } catch (error) {
      toast.error('Failed to generate summary');
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (!project) {
    return <div className="text-center py-12">Project not found</div>;
  }

  const handleAddMember = async () => {
    if (!project?.teamId) {
      toast.error('This project is not linked to a team.');
      return;
    }
    if (!newMemberId) {
      toast.error('Enter a user id to add');
      return;
    }

    try {
      await teamAPI.addMember(project.teamId, newMemberId);
      toast.success('Member added to team');
      // refresh team members
      const t = await teamAPI.getById(project.teamId);
      setTeam(t.data);
      setNewMemberId('');
    } catch (err) {
      console.error('Add member error', err);
      const msg = err.response?.data?.message || 'Failed to add member';
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center text-white"
            style={{ backgroundColor: project.color }}
          >
            📁
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            {project.description && (
              <p className="text-gray-600 mt-1">{project.description}</p>
            )}
          </div>
        </div>
        <button
          onClick={handleGenerateSummary}
          className="btn-primary flex items-center space-x-2"
        >
          <SparklesIcon className="h-5 w-5" />
          <span>AI Summary</span>
        </button>
      </div>

      {summary && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card bg-gradient-to-r from-primary-50 to-blue-50 border-primary-200"
        >
          <h2 className="text-xl font-semibold text-gray-900 mb-2">AI Project Summary</h2>
          <p className="text-gray-700">{summary.summary}</p>
          {summary.stats && (
            <div className="mt-4 grid grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-green-600">{summary.stats.completed}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">In Progress</p>
                <p className="text-2xl font-bold text-blue-600">{summary.stats.in_progress}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">To Do</p>
                <p className="text-2xl font-bold text-gray-600">{summary.stats.todo}</p>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {team && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Team Members</h2>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {team.members && team.members.length > 0 ? (
                team.members.map((m) => (
                  <div key={m.id} className="px-3 py-1 rounded-full bg-gray-100 text-sm">
                    {m.username || m.email}
                  </div>
                ))
              ) : (
                <div className="text-sm text-gray-500">No members</div>
              )}
            </div>

            <div className="mt-3 flex space-x-2">
              <input
                type="text"
                placeholder="User ID to add"
                value={newMemberId}
                onChange={(e) => setNewMemberId(e.target.value)}
                className="input-field w-full"
              />
              <button onClick={handleAddMember} className="btn-primary">Add</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Tasks</h2>
          <button className="btn-primary flex items-center space-x-2">
            <PlusIcon className="h-5 w-5" />
            <span>Add Task</span>
          </button>
        </div>
        <ListView tasks={tasks} onUpdate={fetchTasks} projectId={id} />
      </div>
    </div>
  );
};

export default ProjectDetail;

