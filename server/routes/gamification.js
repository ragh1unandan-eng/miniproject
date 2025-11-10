const express = require('express');
const { Op } = require('sequelize');
const { Task, User, Notification } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();

// Calculate points for task completion
const calculatePoints = (task, completionTime) => {
  let points = 10; // Base points
  
  // Priority bonus
  const priorityMultiplier = {
    urgent: 3,
    high: 2,
    medium: 1.5,
    low: 1
  };
  points *= priorityMultiplier[task.priority] || 1;

  // Speed bonus (completed before deadline)
  if (task.dueDate && completionTime < new Date(task.dueDate)) {
    const daysEarly = (new Date(task.dueDate) - completionTime) / (1000 * 60 * 60 * 24);
    points += Math.floor(daysEarly * 5);
  }

  // Consistency bonus (if completed regularly)
  if (task.metadata?.lastCompletedAt) {
    const daysSinceLast = (completionTime - new Date(task.metadata.lastCompletedAt)) / (1000 * 60 * 60 * 24);
    if (daysSinceLast <= 2) {
      points += 5; // Consistency bonus
    }
  }

  return Math.floor(points);
};

// Award badge based on achievements
const checkBadges = async (userId) => {
  const user = await User.findByPk(userId);
  const completedTasks = await Task.count({
    where: { assigneeId: userId, status: 'done' }
  });

  const badges = [...(user.badges || [])];
  const newBadges = [];

  if (completedTasks >= 10 && !badges.includes('first_10')) {
    badges.push('first_10');
    newBadges.push('first_10');
  }
  if (completedTasks >= 50 && !badges.includes('task_master')) {
    badges.push('task_master');
    newBadges.push('task_master');
  }
  if (completedTasks >= 100 && !badges.includes('centurion')) {
    badges.push('centurion');
    newBadges.push('centurion');
  }

  if (user.points >= 500 && !badges.includes('point_collector')) {
    badges.push('point_collector');
    newBadges.push('point_collector');
  }

  if (newBadges.length > 0) {
    await user.update({ badges });
    
    // Create notification for new badges
    for (const badge of newBadges) {
      await Notification.create({
        userId,
        type: 'badge_earned',
        title: 'Badge Earned!',
        message: `Congratulations! You earned the ${badge.replace('_', ' ')} badge!`,
        aiGenerated: false
      });
    }
  }

  return newBadges;
};

// Complete task and award points
router.post('/complete-task/:taskId', auth, async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.status === 'done') {
      return res.status(400).json({ message: 'Task already completed' });
    }

    const completionTime = new Date();
    const points = calculatePoints(task, completionTime);

    // Update task
    await task.update({
      status: 'done',
      metadata: {
        ...task.metadata,
        completionSpeed: task.dueDate ? (new Date(task.dueDate) - completionTime) / (1000 * 60 * 60 * 24) : null,
        lastCompletedAt: completionTime
      }
    });

    // Award points to user
    const user = await User.findByPk(req.userId);
    const newPoints = user.points + points;
    const newLevel = Math.floor(newPoints / 100) + 1;

    await user.update({
      points: newPoints,
      level: newLevel
    });

    // Check for badges
    const newBadges = await checkBadges(req.userId);

    res.json({
      points,
      totalPoints: newPoints,
      level: newLevel,
      badges: newBadges
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get leaderboard
router.get('/leaderboard', auth, async (req, res) => {
  try {
    const { limit = 10, period = 'all' } = req.query;
    
    let where = {};
    if (period === 'week') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      where.createdAt = { [Op.gte]: weekAgo };
    } else if (period === 'month') {
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      where.createdAt = { [Op.gte]: monthAgo };
    }

    const users = await User.findAll({
      attributes: ['id', 'username', 'avatar', 'points', 'level', 'badges'],
      order: [['points', 'DESC']],
      limit: parseInt(limit)
    });

    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user stats
router.get('/stats', auth, async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);
    const completedTasks = await Task.count({
      where: { assigneeId: req.userId, status: 'done' }
    });
    const inProgressTasks = await Task.count({
      where: { assigneeId: req.userId, status: 'in_progress' }
    });
    const overdueTasks = await Task.count({
      where: {
        assigneeId: req.userId,
        status: { [Op.ne]: 'done' },
        dueDate: { [Op.lt]: new Date() }
      }
    });

    res.json({
      points: user.points,
      level: user.level,
      badges: user.badges,
      completedTasks,
      inProgressTasks,
      overdueTasks
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

