const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const TeamMember = sequelize.define('TeamMember', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  teamId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Teams',
      key: 'id'
    }
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  role: {
    type: DataTypes.ENUM('member', 'admin'),
    defaultValue: 'member'
  },
  joinedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  // New fields for member-specific data
  position: {
    type: DataTypes.STRING,
    allowNull: true
  },
  teamSpecificPreferences: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  lastTeamActivity: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  timestamps: true,
  hooks: {
    afterUpdate: async (teamMember, options) => {
      // Update the user's lastActive timestamp
      const User = require('./User');
      await User.update(
        { lastActive: new Date() },
        { where: { id: teamMember.userId } }
      );
    }
  }
});

module.exports = TeamMember;