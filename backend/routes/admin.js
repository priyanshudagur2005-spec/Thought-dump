const express = require('express');
const User = require('../models/User');
const Thought = require('../models/Thought');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();
router.use(protect, adminOnly);

// Dashboard stats
router.get('/stats', async (req, res) => {
  try {
    const [users, thoughts, comments, reports, pendingReports, blockedUsers] = await Promise.all([
      User.countDocuments({ isAdmin: false }),
      Thought.countDocuments({ isDeleted: false }),
      Comment.countDocuments({ isDeleted: false }),
      Report.countDocuments(),
      Report.countDocuments({ status: 'pending' }),
      User.countDocuments({ isBlocked: true })
    ]);
    res.json({ success: true, stats: { users, thoughts, comments, reports, pendingReports, blockedUsers } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get all reports
router.get('/reports', async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('reporter', 'username anonymousName')
      .lean();

    // Populate content
    for (const report of reports) {
      try {
        if (report.contentType === 'thought') {
          const thought = await Thought.findById(report.contentId).select('content anonymousName category isDeleted').lean();
          report.content = thought;
        } else {
          const comment = await Comment.findById(report.contentId).select('content anonymousName isDeleted').lean();
          report.content = comment;
        }
      } catch (e) { report.content = null; }
    }

    const total = await Report.countDocuments(filter);
    res.json({ success: true, reports, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update report status
router.patch('/reports/:id', async (req, res) => {
  try {
    const report = await Report.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    res.json({ success: true, report });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete a thought
router.delete('/thoughts/:id', async (req, res) => {
  try {
    await Thought.findByIdAndUpdate(req.params.id, { isDeleted: true });
    res.json({ success: true, message: 'Thought deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete a comment
router.delete('/comments/:id', async (req, res) => {
  try {
    await Comment.findByIdAndUpdate(req.params.id, { isDeleted: true });
    res.json({ success: true, message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get all users
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const users = await User.find({ isAdmin: false })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('-password')
      .lean();
    const total = await User.countDocuments({ isAdmin: false });
    res.json({ success: true, users, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Block / Unblock user
router.patch('/users/:id/block', async (req, res) => {
  try {
    const { block, reason } = req.body;
    const update = block
      ? { isBlocked: true, blockedAt: new Date(), blockedReason: reason || 'Violation of community guidelines' }
      : { isBlocked: false, blockedAt: null, blockedReason: null };
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get all thoughts (admin view)
router.get('/thoughts', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const thoughts = await Thought.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .lean();
    const total = await Thought.countDocuments();
    res.json({ success: true, thoughts: thoughts.map(t => ({ ...t, likesCount: t.likes.length })), total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
