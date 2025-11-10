import React, { useState, useEffect } from 'react';
import { teamAPI } from '../services/api';
import { motion } from 'framer-motion';
import { UserGroupIcon, PlusIcon } from '@heroicons/react/24/outline';
import OptionsMenu from '../components/OptionsMenu';
import toast from 'react-hot-toast';

const Teams = () => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', teamPassword: '' });
  const [createdTeamInfo, setCreatedTeamInfo] = useState(null);
  const [showCreatedInfoModal, setShowCreatedInfoModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [joinData, setJoinData] = useState({ teamId: '', teamPassword: '' });

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const res = await teamAPI.getAll();
      setTeams(res.data);
    } catch (error) {
      toast.error('Failed to fetch teams');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (teamId) => {
    if (window.confirm('Are you sure you want to delete this team?')) {
      try {
        await teamAPI.delete(teamId);
        toast.success('Team deleted successfully!');
        fetchTeams();
      } catch (error) {
        console.error('Team deletion error:', error);
        const errorMessage = error.response?.data?.message || error.message || 'Failed to delete team';
        toast.error(errorMessage);
      }
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const response = await teamAPI.create(formData);
      const createdTeam = response.data;
      setCreatedTeamInfo({
        id: createdTeam.id,
        password: createdTeam.teamPassword
      });
      setShowCreatedInfoModal(true);
      setShowCreateModal(false);
      setFormData({ name: '', description: '', teamPassword: '' });
      fetchTeams();
    } catch (error) {
      console.error('Team creation error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to create team';
      toast.error(errorMessage);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!selectedTeam) return;
    try {
      await teamAPI.update(selectedTeam.id, formData);
      toast.success('Team updated successfully!');
      setShowEditModal(false);
      setSelectedTeam(null);
      setFormData({ name: '', description: '', teamPassword: '' });
      fetchTeams();
    } catch (error) {
      console.error('Team update error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update team';
      toast.error(errorMessage);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  const handleJoin = async (e) => {
    e.preventDefault();
    try {
      await teamAPI.join(joinData);
      toast.success('Successfully joined the team!');
      setShowJoinModal(false);
      setJoinData({ teamId: '', teamPassword: '' });
      fetchTeams();
    } catch (error) {
      console.error('Team join error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to join team';
      toast.error(errorMessage);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Teams</h1>
        <div className="flex space-x-4">
          <button
            onClick={() => setShowJoinModal(true)}
            className="btn-secondary flex items-center space-x-2"
          >
            <UserGroupIcon className="h-5 w-5" />
            <span>Join Team</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center space-x-2"
          >
            <PlusIcon className="h-5 w-5" />
            <span>Create Team</span>
          </button>
        </div>
      </div>

      {teams.length === 0 ? (
        <div className="card text-center py-12">
          <UserGroupIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">No teams yet</p>
          <button onClick={() => setShowCreateModal(true)} className="btn-primary">
            Create your first team
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((team, index) => (
            <motion.div
              key={team.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="card"
            >
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-12 h-12 rounded-full bg-primary-500 flex items-center justify-center text-white">
                  <UserGroupIcon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{team.name}</h3>
                  <p className="text-sm text-gray-500">Owner: {team.owner?.username}</p>
                </div>
              </div>
              {team.description && (
                <p className="text-sm text-gray-600 mb-4">{team.description}</p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {team.members?.length || 0} members
                </span>
                <OptionsMenu 
                  onEdit={() => {
                    setSelectedTeam(team);
                    setFormData({
                      name: team.name,
                      description: team.description || '',
                      teamPassword: team.teamPassword || ''
                    });
                    setShowEditModal(true);
                  }}
                  onDelete={() => handleDelete(team.id)}
                />
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Team Info Modal */}
      {showCreatedInfoModal && createdTeamInfo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Team Created Successfully</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team ID
                </label>
                <div className="flex">
                  <input
                    type="text"
                    readOnly
                    value={createdTeamInfo.id}
                    className="input-field flex-1"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(createdTeamInfo.id);
                      toast.success('Team ID copied to clipboard');
                    }}
                    className="ml-2 btn-secondary"
                  >
                    Copy
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Password
                </label>
                <div className="flex">
                  <input
                    type="text"
                    readOnly
                    value={createdTeamInfo.password}
                    className="input-field flex-1"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(createdTeamInfo.password);
                      toast.success('Team password copied to clipboard');
                    }}
                    className="ml-2 btn-secondary"
                  >
                    Copy
                  </button>
                </div>
              </div>
              <p className="text-sm text-gray-600 mt-4">
                Save this information! You'll need to share it with team members so they can join.
              </p>
              <button
                onClick={() => {
                  setShowCreatedInfoModal(false);
                  setCreatedTeamInfo(null);
                }}
                className="w-full btn-primary mt-4"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Create Team</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field"
                  placeholder="Enter team name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={formData.teamPassword}
                  onChange={(e) => setFormData({ ...formData, teamPassword: e.target.value })}
                  className="input-field"
                  placeholder="Enter team password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field"
                  rows={3}
                  placeholder="Enter team description (optional)"
                />
              </div>
              {/* After team creation, the ID and password will be shown */}
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Create
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedTeam && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Edit Team</h2>
            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Password
                </label>
                <input
                  type="text"
                  value={formData.teamPassword}
                  onChange={(e) => setFormData({ ...formData, teamPassword: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field"
                  rows={3}
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setSelectedTeam(null);
                    setFormData({ name: '', description: '', teamPassword: '' });
                  }}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Join Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Join Team</h2>
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team ID
                </label>
                <input
                  type="text"
                  required
                  value={joinData.teamId}
                  onChange={(e) => setJoinData({ ...joinData, teamId: e.target.value })}
                  className="input-field"
                  placeholder="Enter team ID"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Team Password
                </label>
                <input
                  type="password"
                  required
                  value={joinData.teamPassword}
                  onChange={(e) => setJoinData({ ...joinData, teamPassword: e.target.value })}
                  className="input-field"
                  placeholder="Enter team password"
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Join Team
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Teams;

