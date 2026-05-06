const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Task = require('../models/Task');
const auth = require('../middleware/auth');
const { addTaskJob } = require('../queues/taskQueue');
const logger = require('../utils/logger');

const router = express.Router();

// All task routes require authentication
router.use(auth);

// POST /api/tasks — Create a new task and enqueue it
router.post(
  '/',
  [
    body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Title is required (1-200 chars)'),
    body('inputText').trim().isLength({ min: 1, max: 10000 }).withMessage('Input text is required (1-10000 chars)'),
    body('operation')
      .isIn(['uppercase', 'lowercase', 'reverse', 'wordcount'])
      .withMessage('Operation must be one of: uppercase, lowercase, reverse, wordcount'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { title, inputText, operation } = req.body;

      // Create task with pending status
      const task = await Task.create({
        title,
        inputText,
        operation,
        status: 'pending',
        user: req.user.id,
        logs: [
          {
            message: `Task created with operation: ${operation}`,
            level: 'info',
          },
        ],
      });

      // Push job to Redis queue
      await addTaskJob({
        taskId: task._id.toString(),
        operation,
        inputText,
      });

      // Add queue log entry
      task.logs.push({
        message: 'Job added to processing queue',
        level: 'info',
      });
      await task.save();

      logger.info(`Task ${task._id} created by user ${req.user.id}`);

      res.status(201).json({
        success: true,
        data: task,
      });
    } catch (error) {
      logger.error(`Create task error: ${error.message}`);
      res.status(500).json({ success: false, message: 'Failed to create task.' });
    }
  }
);

// GET /api/tasks — List user's tasks (paginated)
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
    query('status').optional().isIn(['pending', 'running', 'success', 'failed']),
  ],
  async (req, res) => {
    try {
      const page = req.query.page || 1;
      const limit = req.query.limit || 10;
      const skip = (page - 1) * limit;

      const filter = { user: req.user.id };
      if (req.query.status) {
        filter.status = req.query.status;
      }

      const [tasks, total] = await Promise.all([
        Task.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .select('-logs'),
        Task.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: tasks,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      logger.error(`List tasks error: ${error.message}`);
      res.status(500).json({ success: false, message: 'Failed to fetch tasks.' });
    }
  }
);

// GET /api/tasks/stats — Get task statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await Task.aggregate([
      { $match: { user: req.user.id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // We need to convert the user.id to ObjectId for the aggregate
    const mongoose = require('mongoose');
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const result = await Task.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const statsMap = { pending: 0, running: 0, success: 0, failed: 0, total: 0 };
    result.forEach(({ _id, count }) => {
      statsMap[_id] = count;
      statsMap.total += count;
    });

    res.json({
      success: true,
      data: statsMap,
    });
  } catch (error) {
    logger.error(`Task stats error: ${error.message}`);
    res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
});

// GET /api/tasks/:id — Get single task with full details
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid task ID')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const task = await Task.findOne({
        _id: req.params.id,
        user: req.user.id,
      });

      if (!task) {
        return res.status(404).json({
          success: false,
          message: 'Task not found.',
        });
      }

      res.json({
        success: true,
        data: task,
      });
    } catch (error) {
      logger.error(`Get task error: ${error.message}`);
      res.status(500).json({ success: false, message: 'Failed to fetch task.' });
    }
  }
);

// GET /api/tasks/:id/status — Lightweight status check
router.get(
  '/:id/status',
  [param('id').isMongoId().withMessage('Invalid task ID')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const task = await Task.findOne(
        { _id: req.params.id, user: req.user.id },
        'status result updatedAt'
      );

      if (!task) {
        return res.status(404).json({
          success: false,
          message: 'Task not found.',
        });
      }

      res.json({
        success: true,
        data: {
          status: task.status,
          result: task.result,
          updatedAt: task.updatedAt,
        },
      });
    } catch (error) {
      logger.error(`Task status error: ${error.message}`);
      res.status(500).json({ success: false, message: 'Failed to fetch task status.' });
    }
  }
);

module.exports = router;
