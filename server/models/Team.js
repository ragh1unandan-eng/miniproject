const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Team = sequelize.define('Team', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [1, 100]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  ownerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  avatar: {
    type: DataTypes.STRING,
    allowNull: true
  },
  settings: {
    type: DataTypes.JSONB,
    defaultValue: {
      public: false,
      allowInvites: true
    }
  },
  teamPassword: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  timestamps: true
});

// Team Members (Many-to-Many relationship)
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
  },
  joinedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  timestamps: true,
  indexes: [
    {
      unique: true,
      fields: ['teamId', 'userId']
    }
  ],
  hooks: {
    afterUpdate: async (teamMember, options) => {
      // Update the user's lastActive timestamp
      const User = require('./User');
      await User.update(
        { lastActive: new Date() },
        { 
          where: { id: teamMember.userId },
          transaction: options.transaction 
        }
      );
    },
    afterCreate: async (teamMember, options) => {
      // Update the user's lastActive timestamp
      const User = require('./User');
      await User.update(
        { lastActive: new Date() },
        { 
          where: { id: teamMember.userId },
          transaction: options.transaction 
        }
      );
    }
  }
});

module.exports = { Team, TeamMember };

