const express = require('express');
const { body, validationResult } = require('express-validator');
const { Team, TeamMember, User } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all teams for user
router.get('/', auth, async (req, res) => {
  try {
    const teams = await Team.findAll({
      include: [
        { model: User, as: 'owner', attributes: ['id', 'username', 'avatar'] },
        { model: User, as: 'members', attributes: ['id', 'username', 'email', 'avatar'] }
      ]
    });

    res.json(teams);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get team by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const team = await Team.findByPk(req.params.id, {
      include: [
        { model: User, as: 'owner' },
        { model: User, as: 'members' }
      ]
    });

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    res.json(team);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create team
router.post('/', auth, [
  body('name').notEmpty().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const team = await Team.create({
      ...req.body,
      ownerId: req.userId
    });

    // Add owner as team member
    await TeamMember.create({
      teamId: team.id,
      userId: req.userId,
      role: 'admin'
    });

    // Fetch the created team with relationships
    const createdTeam = await Team.findByPk(team.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'username', 'avatar'] },
        { model: User, as: 'members', attributes: ['id', 'username', 'email', 'avatar'] }
      ]
    });

    res.status(201).json(createdTeam);
  } catch (error) {
    console.error('Team creation error:', error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ 
        message: 'Validation error', 
        errors: error.errors.map(e => ({ field: e.path, message: e.message }))
      });
    }
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({ 
        message: 'Invalid reference. Owner does not exist.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    res.status(500).json({ 
      message: 'Server error during team creation',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Add member to team
router.post('/:id/members', auth, [
  body('userId').isUUID(),
  body('position').optional().isString(),
  body('teamSpecificPreferences').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const team = await Team.findByPk(req.params.id);
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Check if user is authorized to add members
    const requestingMember = await TeamMember.findOne({
      where: { teamId: team.id, userId: req.userId }
    });

    if (!requestingMember || (requestingMember.role !== 'admin' && team.ownerId !== req.userId)) {
      return res.status(403).json({ message: 'Not authorized to add members' });
    }

    const member = await TeamMember.create({
      teamId: team.id,
      userId: req.body.userId,
      role: req.body.role || 'member',
      position: req.body.position,
      teamSpecificPreferences: req.body.teamSpecificPreferences || {}
    });

    // Get full member details with user info
    const memberWithDetails = await TeamMember.findByPk(member.id, {
      include: [{ model: User, attributes: ['id', 'username', 'email', 'avatar'] }]
    });

    const io = req.app.get('io');
    io.to(`team-${team.id}`).emit('member-added', memberWithDetails);

    res.status(201).json(memberWithDetails);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Join a team by ID + password
router.post('/join', auth, [
  body('teamId').isUUID(),
  body('teamPassword').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { teamId, teamPassword } = req.body;
    const team = await Team.findByPk(teamId);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    if (team.teamPassword && team.teamPassword !== teamPassword) {
      return res.status(403).json({ message: 'Invalid team password' });
    }

    // Prevent duplicate membership
    const existing = await TeamMember.findOne({ where: { teamId: team.id, userId: req.userId } });
    if (existing) return res.status(200).json({ message: 'Already a member' });

    const member = await TeamMember.create({
      teamId: team.id,
      userId: req.userId,
      role: 'member'
    });

    const io = req.app.get('io');
    io.to(`team-${team.id}`).emit('member-added', member);

    res.status(201).json(member);
  } catch (error) {
    console.error('Join team error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update a team (only owner/admin)
router.put('/:id', auth, [
  body('name').optional().trim(),
  body('description').optional(),
  body('teamPassword').optional()
], async (req, res) => {
  try {
    const team = await Team.findByPk(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    if (team.ownerId !== req.userId) {
      return res.status(403).json({ message: 'Only the team owner can update the team' });
    }

    await team.update(req.body);

    const updated = await Team.findByPk(team.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'username', 'avatar'] },
        { model: User, as: 'members', attributes: ['id', 'username', 'email', 'avatar'] }
      ]
    });

    res.json(updated);
  } catch (error) {
    console.error('Team update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update member details
router.put('/:teamId/members/:userId', auth, [
  body('position').optional().isString(),
  body('role').optional().isIn(['member', 'admin']),
  body('teamSpecificPreferences').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { teamId, userId } = req.params;
    
    // Check if the requesting user has permission
    const requestingMember = await TeamMember.findOne({
      where: { teamId, userId: req.userId }
    });

    const targetMember = await TeamMember.findOne({
      where: { teamId, userId }
    });

    if (!targetMember) {
      return res.status(404).json({ message: 'Team member not found' });
    }

    // Only allow admins or the member themselves to update their details
    if (!requestingMember || 
        (requestingMember.role !== 'admin' && 
         req.userId !== userId)) {
      return res.status(403).json({ message: 'Not authorized to update member details' });
    }

    // Update member details
    const updateData = {
      ...req.body,
      lastTeamActivity: new Date()
    };

    // Only admins can change roles
    if (req.body.role && requestingMember.role !== 'admin') {
      delete updateData.role;
    }

    await targetMember.update(updateData);

    // Get updated member details
    const updatedMember = await TeamMember.findOne({
      where: { teamId, userId },
      include: [{ model: User, attributes: ['id', 'username', 'email', 'avatar'] }]
    });

    const io = req.app.get('io');
    io.to(`team-${teamId}`).emit('member-updated', updatedMember);

    res.json(updatedMember);
  } catch (error) {
    console.error('Member update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Remove member from team
router.delete('/:teamId/members/:userId', auth, async (req, res) => {
  try {
    const { teamId, userId } = req.params;

    const team = await Team.findByPk(teamId);
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Check if the requesting user has permission
    const requestingMember = await TeamMember.findOne({
      where: { teamId, userId: req.userId }
    });

    if (!requestingMember || 
        (requestingMember.role !== 'admin' && 
         req.userId !== userId && 
         team.ownerId !== req.userId)) {
      return res.status(403).json({ message: 'Not authorized to remove members' });
    }

    // Remove the member
    await TeamMember.destroy({
      where: { teamId, userId }
    });

    const io = req.app.get('io');
    io.to(`team-${teamId}`).emit('member-removed', { teamId, userId });

    res.status(204).send();
  } catch (error) {
    console.error('Member removal error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete a team (only owner)
router.delete('/:id', auth, async (req, res) => {
  try {
    const team = await Team.findByPk(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    if (team.ownerId !== req.userId) {
      return res.status(403).json({ message: 'Only the team owner can delete the team' });
    }

    await TeamMember.destroy({ where: { teamId: team.id } });
    await team.destroy();

    const io = req.app.get('io');
    io.to(`team-${team.id}`).emit('team-deleted', { teamId: team.id });

    res.status(204).send();
  } catch (error) {
    console.error('Team deletion error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

