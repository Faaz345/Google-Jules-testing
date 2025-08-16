const mongoose = require('mongoose');

const playerInMatchSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['playing', 'left'],
    default: 'playing',
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'pending',
  },
  paymentMethod: {
    type: String,
    enum: ['upi', 'cash', 'unpaid'],
    default: 'unpaid',
  },
  finalAmount: {
    type: Number,
  },
}, { _id: false });

const matchSchema = new mongoose.Schema({
  // A short, unique, human-readable ID for the join link
  matchId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  date: {
    type: Date,
    required: true,
  },
  time: {
    type: String,
    required: true,
  },
  turfType: {
    type: String,
    enum: ['full', 'half'],
    required: true,
  },
  totalPrice: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['scheduled', 'active', 'ended'],
    default: 'scheduled',
  },
  players: [playerInMatchSchema],
  // The admin who created the match
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }
}, { timestamps: true });

const Match = mongoose.model('Match', matchSchema);

module.exports = Match;
