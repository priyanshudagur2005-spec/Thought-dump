const express = require('express');
const { body, validationResult } = require('express-validator');
const Thought = require('../models/Thought');
const Report = require('../models/Report');
const { protect, checkBlocked } = require('../middleware/auth');

const router = express.Router();
const VALID_EMOJIS = ['😍', '😢', '🔥', '😂', '😡', '🤯', '👏', '💔'];

// GET /api/thoughts — feed with filters/pagination
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, category, mood, sort = 'latest', search } = req.query;
    const filter = { isDeleted: false };
    if (category && category !== 'All') filter.category = category;
    if (mood && mood !== 'All') filter.mood = mood;
    if (search) filter.$text = { $search: search };
    let sortObj = { createdAt: -1 };
    if (sort === 'trending') sortObj = { likes: -1, createdAt: -1 };
    if (sort === 'oldest') sortObj = { createdAt: 1 };
    const userId = req.headers['x-user-id'];
    const total = await Thought.countDocuments(filter);
    let thoughts = await Thought.find(filter).sort(sortObj).skip((page - 1) * limit).limit(parseInt(limit)).select('-author').lean();
    thoughts = thoughts.map(t => ({
      ...t,
      likesCount: t.likes.length,
      userLiked: userId ? t.likes.some(id => id.toString() === userId) : false,
      userReactions: VALID_EMOJIS.reduce((acc, e) => { acc[e] = userId ? (t.reactions[e] || []).some(id => id.toString() === userId) : false; return acc; }, {}),
      reactionCounts: VALID_EMOJIS.reduce((acc, e) => { acc[e] = (t.reactions[e] || []).length; return acc; }, {})
    }));
    res.json({ success: true, thoughts, total, pages: Math.ceil(total / limit), currentPage: parseInt(page) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/thoughts/trending
router.get('/trending', async (req, res) => {
  try {
    const thoughts = await Thought.find({ isDeleted: false }).lean();
    const sorted = thoughts.map(t => ({ ...t, likesCount: t.likes.length })).sort((a, b) => b.likesCount - a.likesCount).slice(0, 10);
    res.json({ success: true, thoughts: sorted });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/thoughts/comments-report — report a comment without thoughtId context
router.post('/comments-report', protect, async (req, res) => {
  try {
    const { contentId, reason, description } = req.body;
    if (!contentId || !reason) return res.status(400).json({ success: false, message: 'Missing required fields' });
    await Report.create({ reporter: req.user._id, contentType: 'comment', contentId, reason, description });
    res.json({ success: true, message: 'Comment reported successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/thoughts/:id
router.get('/:id', async (req, res) => {
  try {
    const thought = await Thought.findOne({ _id: req.params.id, isDeleted: false }).select('-author').lean();
    if (!thought) return res.status(404).json({ success: false, message: 'Thought not found' });
    thought.likesCount = thought.likes.length;
    thought.reactionCounts = VALID_EMOJIS.reduce((acc, e) => { acc[e] = (thought.reactions[e] || []).length; return acc; }, {});
    res.json({ success: true, thought });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/thoughts
router.post('/', protect, checkBlocked, [
  body('content').trim().isLength({ min: 200, max: 1500 }).withMessage('Content must be 200–1500 characters'),
  body('category').isIn(['Love', 'Life', 'Study', 'Confession', 'Funny', 'Motivation', 'Rant', 'Dream', 'Other']),
  body('mood').isIn(['Happy', 'Sad', 'Angry', 'Motivated', 'Anxious', 'Excited', 'Confused', 'Nostalgic', 'Grateful', 'Frustrated'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });
  try {
    const thought = await Thought.create({ content: req.body.content, author: req.user._id, anonymousName: req.user.anonymousName, category: req.body.category, mood: req.body.mood });
    const safe = thought.toObject();
    delete safe.author;
    safe.likesCount = 0;
    safe.reactionCounts = VALID_EMOJIS.reduce((acc, e) => { acc[e] = 0; return acc; }, {});
    res.status(201).json({ success: true, thought: safe });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/thoughts/:id/like
router.post('/:id/like', protect, checkBlocked, async (req, res) => {
  try {
    const thought = await Thought.findOne({ _id: req.params.id, isDeleted: false });
    if (!thought) return res.status(404).json({ success: false, message: 'Thought not found' });
    const idx = thought.likes.findIndex(id => id.toString() === req.user._id.toString());
    if (idx > -1) thought.likes.splice(idx, 1); else thought.likes.push(req.user._id);
    await thought.save();
    res.json({ success: true, likesCount: thought.likes.length, userLiked: idx === -1 });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/thoughts/:id/react
router.post('/:id/react', protect, checkBlocked, async (req, res) => {
  try {
    const { emoji } = req.body;
    if (!VALID_EMOJIS.includes(emoji)) return res.status(400).json({ success: false, message: 'Invalid emoji' });
    const thought = await Thought.findOne({ _id: req.params.id, isDeleted: false });
    if (!thought) return res.status(404).json({ success: false, message: 'Thought not found' });
    if (!thought.reactions[emoji]) thought.reactions[emoji] = [];
    const idx = thought.reactions[emoji].findIndex(id => id.toString() === req.user._id.toString());
    if (idx > -1) thought.reactions[emoji].splice(idx, 1); else thought.reactions[emoji].push(req.user._id);
    thought.markModified('reactions');
    await thought.save();
    res.json({ success: true, reactionCounts: VALID_EMOJIS.reduce((acc, e) => { acc[e] = (thought.reactions[e] || []).length; return acc; }, {}), userReacted: idx === -1 });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/thoughts/:id/report
router.post('/:id/report', protect, async (req, res) => {
  try {
    const { reason, description } = req.body;
    if (!reason) return res.status(400).json({ success: false, message: 'Reason is required' });
    await Report.create({ reporter: req.user._id, contentType: 'thought', contentId: req.params.id, reason, description });
    res.json({ success: true, message: 'Reported successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
