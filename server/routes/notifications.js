const express = require('express');
const axios = require('axios');
const { Notification, Task, User } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// Get all notifications
router.get('/', auth, async (req, res) => {
  try {
    const { unread } = req.query;
    const where = { userId: req.userId };
    
    if (unread === 'true') {
      where.read = false;
    }

    const notifications = await Notification.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    res.json(notifications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark notification as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findByPk(req.params.id);
    if (!notification || notification.userId !== req.userId) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    await notification.update({ read: true });
    res.json(notification);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark all as read
router.put('/read-all', auth, async (req, res) => {
  try {
    await Notification.update(
      { read: true },
      { where: { userId: req.userId, read: false } }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Generate AI motivational notification
router.post('/generate-motivational', auth, async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);
    const recentTasks = await Task.findAll({
      where: { assigneeId: req.userId },
      limit: 5,
      order: [['createdAt', 'DESC']]
    });

    const response = await axios.post(`${AI_SERVICE_URL}/api/notifications/motivational`, {
      user: {
        username: user.username,
        points: user.points,
        level: user.level
      },
      recentTasks: recentTasks.map(t => ({
        title: t.title,
        status: t.status
      }))
    });

    // Create notification
    const notification = await Notification.create({
      userId: req.userId,
      type: 'motivational',
      title: response.data.title,
      message: response.data.message,
      aiGenerated: true
    });

    res.json(notification);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'AI service error' });
  }
});

module.exports = router;

