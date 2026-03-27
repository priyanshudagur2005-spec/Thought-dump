const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [20, 'Username must be at most 20 characters'],
    match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  anonymousName: {
    type: String,
    unique: true
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  blockedAt: Date,
  blockedReason: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Generate anonymous name before saving
userSchema.pre('save', async function (next) {
  if (!this.anonymousName) {
    const adjectives = ['Silent', 'Mystic', 'Shadow', 'Cosmic', 'Neon', 'Fuzzy', 'Wacky', 'Sneaky', 'Groovy', 'Zesty', 'Bouncy', 'Spicy', 'Funky', 'Cheeky', 'Quirky', 'Dizzy', 'Fluffy', 'Wobbly', 'Giggly', 'Sassy'];
    const nouns = ['Soul', 'Ghost', 'Mind', 'Vibe', 'Spark', 'Panda', 'Noodle', 'Pickle', 'Waffle', 'Muffin', 'Banana', 'Taco', 'Burrito', 'Donut', 'Penguin', 'Unicorn', 'Dragon', 'Wizard', 'Ninja', 'Pirate'];
    const num = Math.floor(Math.random() * 9000) + 1000;
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    this.anonymousName = `${adj}${noun}${num}`;
  }

  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
