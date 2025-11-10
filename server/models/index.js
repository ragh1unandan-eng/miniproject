const User = require('./User');
const Project = require('./Project');
const Task = require('./Task');
const { Team, TeamMember } = require('./Team');
const Notification = require('./Notification');

// Define relationships
Task.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });
Project.hasMany(Task, { foreignKey: 'projectId', as: 'tasks' });

Task.belongsTo(Task, { foreignKey: 'parentTaskId', as: 'parentTask' });
Task.hasMany(Task, { foreignKey: 'parentTaskId', as: 'subtasks' });

Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });
Task.belongsTo(User, { foreignKey: 'creatorId', as: 'creator' });

Project.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' });
Project.belongsTo(Team, { foreignKey: 'teamId', as: 'team' });

Team.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' });

// Team Members relationships
Team.belongsToMany(User, { through: TeamMember, foreignKey: 'teamId', as: 'members' });
User.belongsToMany(Team, { through: TeamMember, foreignKey: 'userId', as: 'teams' });

Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
  User,
  Project,
  Task,
  Team,
  TeamMember,
  Notification
};

