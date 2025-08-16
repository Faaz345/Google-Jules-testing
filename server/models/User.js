const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // This will be the user's ID from Firebase Authentication
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
  },
  phone: {
    type: String,
    // Not required, as Firebase Google login might not provide it
  },
  role: {
    type: String,
    enum: ['admin', 'player'],
    default: 'player',
  },
  joinedMatches: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
  }],
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

module.exports = User;
