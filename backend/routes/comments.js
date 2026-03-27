const express = require('express');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const { protect, checkBlocked } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

// Get comments for a thought
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const userId = req.headers['x-user-id'];
    let comments = await Comment.find({ thought: req.params.thoughtId, isDeleted: false })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('-author')
      .lean();

    comments = comments.map(c => ({
      ...c,
      likesCount: c.likes.length,
      userLiked: userId ? c.likes.some(id => id.toString() === userId) : false
    }));

    const total = await Comment.countDocuments({ thought: req.params.thoughtId, isDeleted: false });
    res.json({ success: true, comments, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Add comment
router.post('/', protect, checkBlocked, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Comment cannot be empty' });
    }
    if (content.length > 500) {
      return res.status(400).json({ success: false, message: 'Comment too long (max 500 chars)' });
    }
    const comment = await Comment.create({
      thought: req.params.thoughtId,
      author: req.user._id,
      anonymousName: req.user.anonymousName,
      content: content.trim()
    });
    const safe = comment.toObject();
    delete safe.author;
    safe.likesCount = 0;
    safe.userLiked = false;
    res.status(201).json({ success: true, comment: safe });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Like a comment
router.post('/:commentId/like', protect, checkBlocked, async (req, res) => {
  try {
    const comment = await Comment.findOne({ _id: req.params.commentId, isDeleted: false });
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
    const idx = comment.likes.indexOf(req.user._id);
    if (idx > -1) {
      comment.likes.splice(idx, 1);
    } else {
      comment.likes.push(req.user._id);
    }
    await comment.save();
    res.json({ success: true, likesCount: comment.likes.length, userLiked: idx === -1 });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Report a comment
router.post('/:commentId/report', protect, async (req, res) => {
  try {
    const { reason, description } = req.body;
    await Report.create({ reporter: req.user._id, contentType: 'comment', contentId: req.params.commentId, reason, description });
    res.json({ success: true, message: 'Reported successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
