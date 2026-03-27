const mongoose = require('mongoose');

const thoughtSchema = new mongoose.Schema({
  content: {
    type: String,
    required: [true, 'Content is required'],
    minlength: [200, 'Thought must be at least 200 characters'],
    maxlength: [1500, 'Thought must be at most 1500 characters']
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  anonymousName: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['Love', 'Life', 'Study', 'Confession', 'Funny', 'Motivation', 'Rant', 'Dream', 'Other'],
    default: 'Other'
  },
  mood: {
    type: String,
    enum: ['Happy', 'Sad', 'Angry', 'Motivated', 'Anxious', 'Excited', 'Confused', 'Nostalgic', 'Grateful', 'Frustrated'],
    default: 'Happy'
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  reactions: {
    '😍': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '😢': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '🔥': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '😂': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '😡': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '🤯': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '👏': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    '💔': [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

thoughtSchema.index({ createdAt: -1 });
thoughtSchema.index({ category: 1 });
thoughtSchema.index({ mood: 1 });
thoughtSchema.index({ content: 'text' });

module.exports = mongoose.model('Thought', thoughtSchema);
