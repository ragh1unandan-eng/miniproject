const express = require('express');
const { body, validationResult } = require('express-validator');
const { Task, Project, User } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all tasks
router.get('/', auth, async (req, res) => {
  try {
    const { projectId, status, assigneeId, priority, search } = req.query;
    const where = {};

    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (assigneeId) where.assigneeId = assigneeId;
    if (priority) where.priority = priority;

    const tasks = await Task.findAll({
      where,
      include: [
        { model: Project, as: 'project', attributes: ['id', 'name', 'color'] },
        { model: User, as: 'assignee', attributes: ['id', 'username', 'email', 'avatar'] },
        { model: User, as: 'creator', attributes: ['id', 'username', 'email'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json(tasks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get task by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id, {
      include: [
        { model: Project, as: 'project' },
        { model: User, as: 'assignee' },
        { model: User, as: 'creator' },
        { model: Task, as: 'subtasks' }
      ]
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create task
router.post('/', auth, [
  body('title').notEmpty().trim(),
  body('projectId').optional().isUUID()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const task = await Task.create({
      ...req.body,
      creatorId: req.userId
    });

    // Fetch the created task with relationships
    const createdTask = await Task.findByPk(task.id, {
      include: [
        { model: Project, as: 'project', attributes: ['id', 'name', 'color'] },
        { model: User, as: 'assignee', attributes: ['id', 'username', 'avatar'] },
        { model: User, as: 'creator', attributes: ['id', 'username'] }
      ]
    });

    const io = req.app.get('io');
    if (task.projectId) {
      io.to(`project-${task.projectId}`).emit('task-created', createdTask);
    }

    res.status(201).json(createdTask);
  } catch (error) {
    console.error('Task creation error:', error);
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ 
        message: 'Validation error', 
        errors: error.errors.map(e => ({ field: e.path, message: e.message }))
      });
    }
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(400).json({ 
        message: 'Invalid reference. Project or assignee does not exist.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    res.status(500).json({ 
      message: 'Server error during task creation',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update task
router.put('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.update(req.body);
    const updatedTask = await Task.findByPk(req.params.id, {
      include: [
        { model: Project, as: 'project' },
        { model: User, as: 'assignee' }
      ]
    });

    const io = req.app.get('io');
    if (task.projectId) {
      io.to(`project-${task.projectId}`).emit('task-updated', updatedTask);
    }

    res.json(updatedTask);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete task
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.destroy();

    const io = req.app.get('io');
    if (task.projectId) {
      io.to(`project-${task.projectId}`).emit('task-deleted', { id: task.id });
    }

    res.json({ message: 'Task deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get subtasks
router.get('/:id/subtasks', auth, async (req, res) => {
  try {
    const subtasks = await Task.findAll({
      where: { parentTaskId: req.params.id },
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'username', 'avatar'] }
      ],
      order: [['position', 'ASC']]
    });

    res.json(subtasks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

