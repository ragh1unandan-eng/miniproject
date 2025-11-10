const express = require('express');
const axios = require('axios');
const { Op } = require('sequelize');
const { Task, Project, User } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// Get AI task prioritization
router.post('/prioritize', auth, async (req, res) => {
  try {
    const { taskIds } = req.body;
    const tasks = await Task.findAll({
      where: { id: { [Op.in]: taskIds } },
      include: [
        { model: Project, as: 'project' },
        { model: User, as: 'assignee' }
      ]
    });

    const response = await axios.post(`${AI_SERVICE_URL}/api/prioritize`, {
      tasks: tasks.map(t => ({
        id: t.id,
        title: t.title,
        dueDate: t.dueDate,
        priority: t.priority,
        status: t.status,
        dependencies: t.dependencies,
        projectDeadline: t.project?.endDate
      }))
    });

    // Update tasks with AI priority scores
    for (const result of response.data.priorities) {
      await Task.update(
        { aiPriority: result.score },
        { where: { id: result.taskId } }
      );
    }

    res.json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'AI service error' });
  }
});

// Get project summary
router.get('/summary/:projectId', auth, async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.projectId, {
      include: [
        {
          model: Task,
          as: 'tasks',
          include: [{ model: User, as: 'assignee' }]
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const response = await axios.post(`${AI_SERVICE_URL}/api/summarize`, {
      project: {
        name: project.name,
        description: project.description,
        startDate: project.startDate,
        endDate: project.endDate,
        progress: project.progress
      },
      tasks: project.tasks.map(t => ({
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
        assignee: t.assignee?.username
      }))
    });

    res.json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'AI service error' });
  }
});

// AI assistant chat
router.post('/assistant/chat', auth, async (req, res) => {
  try {
    const { message, context } = req.body;

    // Get user's recent tasks and projects for context
    const tasks = await Task.findAll({
      where: { assigneeId: req.userId },
      limit: 10,
      order: [['dueDate', 'ASC']],
      include: [{ model: Project, as: 'project' }]
    });

    const response = await axios.post(`${AI_SERVICE_URL}/api/assistant/chat`, {
      message,
      context: {
        userId: req.userId,
        tasks: tasks.map(t => ({
          title: t.title,
          dueDate: t.dueDate,
          status: t.status,
          project: t.project?.name
        })),
        ...context
      }
    });

    res.json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'AI service error' });
  }
});

// Smart scheduling
router.post('/schedule', auth, async (req, res) => {
  try {
    const { taskIds, startDate, endDate } = req.body;
    const tasks = await Task.findAll({
      where: { id: { [Op.in]: taskIds } },
      include: [{ model: Project, as: 'project' }]
    });

    const response = await axios.post(`${AI_SERVICE_URL}/api/schedule`, {
      tasks: tasks.map(t => ({
        id: t.id,
        title: t.title,
        estimatedHours: t.estimatedHours,
        priority: t.priority,
        dueDate: t.dueDate,
        dependencies: t.dependencies
      })),
      startDate,
      endDate
    });

    res.json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'AI service error' });
  }
});

module.exports = router;

