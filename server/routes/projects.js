const express = require('express');
const { body, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { Project, Task, User } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all projects
router.get('/', auth, async (req, res) => {
  try {
    const projects = await Project.findAll({
      where: {
        [Op.or]: [
          { ownerId: req.userId },
          { teamId: { [Op.ne]: null } }
        ]
      },
      include: [
        { model: User, as: 'owner', attributes: ['id', 'username', 'avatar'] },
        { model: Task, as: 'tasks', attributes: ['id', 'status'], required: false }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ 
      message: 'Server error fetching projects',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get project by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [
        { model: User, as: 'owner' },
        { 
          model: Task, 
          as: 'tasks',
          include: [
            { model: User, as: 'assignee', attributes: ['id', 'username', 'avatar'] }
          ]
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create project
router.post('/', auth, [
  body('name').notEmpty().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const project = await Project.create({
      ...req.body,
      ownerId: req.userId
    });

    // Fetch the created project with relationships
    const createdProject = await Project.findByPk(project.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'username', 'avatar'] }
      ]
    });

    const io = req.app.get('io');
    if (project.teamId) {
      io.to(`team-${project.teamId}`).emit('project-created', createdProject);
    }

    res.status(201).json(createdProject);
  } catch (error) {
    console.error('Project creation error:', error);
    // Provide more detailed error messages
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ 
        message: 'Validation error', 
        errors: error.errors.map(e => ({ field: e.path, message: e.message }))
      });
    }
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({ 
        message: 'Invalid reference. Owner or team does not exist.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    if (error.name === 'SequelizeDatabaseError') {
      console.error('Database error details:', error.message);
      return res.status(500).json({ 
        message: 'Database error during project creation',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    res.status(500).json({ 
      message: 'Server error during project creation',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update project
router.put('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    await project.update(req.body);
    const updatedProject = await Project.findByPk(req.params.id, {
      include: [{ model: User, as: 'owner' }]
    });

    const io = req.app.get('io');
    if (project.teamId) {
      io.to(`team-${project.teamId}`).emit('project-updated', updatedProject);
    }

    res.json(updatedProject);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete project
router.delete('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    await project.destroy();

    const io = req.app.get('io');
    if (project.teamId) {
      io.to(`team-${project.teamId}`).emit('project-deleted', { id: project.id });
    }

    res.json({ message: 'Project deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

