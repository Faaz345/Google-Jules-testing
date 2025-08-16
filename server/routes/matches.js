const express = require('express');
const router = express.Router();
const { nanoid } = require('nanoid');
const Match = require('../models/Match');
const { checkAuth, checkAdmin } = require('../middleware/auth');

// POST /api/matches - Create a new match (Admin only)
router.post('/', [checkAuth, checkAdmin], async (req, res) => {
  const { date, time, turfType, totalPrice } = req.body;
  if (!date || !time || !turfType || totalPrice == null) {
    return res.status(400).json({ message: 'Missing required fields: date, time, turfType, totalPrice.' });
  }

  try {
    const newMatch = new Match({
      matchId: nanoid(8),
      date,
      time,
      turfType,
      totalPrice,
      admin: req.user._id,
    });
    await newMatch.save();
    res.status(201).json(newMatch);
  } catch (error) {
    res.status(500).json({ message: 'Error creating match', error: error.message });
  }
});

// GET /api/matches - Get all matches (for admin dashboard)
router.get('/', [checkAuth, checkAdmin], async (req, res) => {
  try {
    const matches = await Match.find({ admin: req.user._id }).sort({ date: -1 });
    res.json(matches);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching matches', error: error.message });
  }
});

// GET /api/matches/:matchId - Get a single match's details
router.get('/:matchId', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId }).populate('players.user', 'name email');
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    // Dynamically calculate price per player
    const pricePerPlayer = match.players.length > 0 ? match.totalPrice / match.players.length : match.totalPrice;

    // We can't directly add properties to a Mongoose document, so we convert it to a plain object first
    const matchObject = match.toObject();
    matchObject.pricePerPlayer = parseFloat(pricePerPlayer.toFixed(2));

    res.json(matchObject);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching match details', error: error.message });
  }
});

// PUT /api/matches/:id - Update a match (Admin only)
router.put('/:id', [checkAuth, checkAdmin], async (req, res) => {
  try {
    const updatedMatch = await Match.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedMatch) {
      return res.status(404).json({ message: 'Match not found' });
    }
    res.json(updatedMatch);
  } catch (error) {
    res.status(500).json({ message: 'Error updating match', error: error.message });
  }
});

// DELETE /api/matches/:id - Delete a match (Admin only)
router.delete('/:id', [checkAuth, checkAdmin], async (req, res) => {
  try {
    const match = await Match.findByIdAndDelete(req.params.id);
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }
    res.json({ message: 'Match deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting match', error: error.message });
  }
});

// POST /api/matches/:matchId/join - Join a match
router.post('/:matchId/join', [checkAuth], async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId });
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    if (match.status !== 'scheduled') {
      return res.status(400).json({ message: 'This match is not open for joining.' });
    }

    // Check if player is already in the match
    const isPlayerAlreadyInMatch = match.players.some(p => p.user.equals(req.user._id));
    if (isPlayerAlreadyInMatch) {
      return res.status(400).json({ message: 'You have already joined this match.' });
    }

    match.players.push({ user: req.user._id });
    await match.save();

    res.json({ message: 'Successfully joined the match!', match });

  } catch (error) {
    res.status(500).json({ message: 'Error joining match', error: error.message });
  }
});

// PUT /api/matches/:id/status - Update match status (Admin only)
router.put('/:id/status', [checkAuth, checkAdmin], async (req, res) => {
  const { status } = req.body;
  if (!status || !['scheduled', 'active', 'ended'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status provided.' });
  }

  try {
    const match = await Match.findById(req.params.id);
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    // Add any specific logic here, e.g., cannot revert "ended" status
    if (match.status === 'ended' && status !== 'ended') {
        return res.status(400).json({ message: 'Cannot change status of an ended match.' });
    }

    match.status = status;

    // If the match is ending, calculate and store the final price for each player
    if (status === 'ended' && match.players.length > 0) {
        const pricePerPlayer = parseFloat((match.totalPrice / match.players.length).toFixed(2));
        match.players.forEach(player => {
            player.finalAmount = pricePerPlayer;
        });
    }

    await match.save();
    const populatedMatch = await Match.findById(req.params.id).populate('players.user', 'name email');
    res.json(populatedMatch);
  } catch (error) {
    res.status(500).json({ message: 'Error updating match status', error: error.message });
  }
});

// PUT /api/matches/:id/players - Manually add/update a player's status (Admin only)
router.put('/:id/players', [checkAuth, checkAdmin], async (req, res) => {
    const { userId, status } = req.body;

    if (!userId || !status) {
        return res.status(400).json({ message: 'User ID and status are required.' });
    }

    try {
        const match = await Match.findById(req.params.id);
        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        const playerIndex = match.players.findIndex(p => p.user.equals(userId));

        if (playerIndex > -1) {
            // Update existing player's status
            match.players[playerIndex].status = status;
        } else {
            // Add new player
            const playerExists = await User.findById(userId);
            if (!playerExists) {
                return res.status(404).json({ message: 'User to be added not found.' });
            }
            match.players.push({ user: userId, status: 'playing' });
        }

        await match.save();
        const populatedMatch = await Match.findById(req.params.id).populate('players.user', 'name email');
        res.json(populatedMatch);
    } catch (error) {
        res.status(500).json({ message: 'Error managing player', error: error.message });
    }
});

// DELETE /api/matches/:id/players/:userId - Remove a player from a match (Admin only)
router.delete('/:id/players/:userId', [checkAuth, checkAdmin], async (req, res) => {
    try {
        const match = await Match.findById(req.params.id);
        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        match.players = match.players.filter(p => !p.user.equals(req.params.userId));

        await match.save();
        const populatedMatch = await Match.findById(req.params.id).populate('players.user', 'name email');
        res.json(populatedMatch);
    } catch (error) {
        res.status(500).json({ message: 'Error removing player', error: error.message });
    }
});

// PUT /api/matches/:id/players/:userId/payment - Manually mark a player as paid (Admin only)
router.put('/:id/players/:userId/payment', [checkAuth, checkAdmin], async (req, res) => {
    const { paymentStatus, paymentMethod } = req.body;

    if (!paymentStatus || !['pending', 'paid'].includes(paymentStatus)) {
        return res.status(400).json({ message: 'Invalid paymentStatus provided.' });
    }
    if (!paymentMethod || !['cash', 'upi', 'unpaid'].includes(paymentMethod)) {
        return res.status(400).json({ message: 'Invalid paymentMethod provided.' });
    }

    try {
        const match = await Match.findById(req.params.id);
        if (!match) {
            return res.status(404).json({ message: 'Match not found' });
        }

        const playerIndex = match.players.findIndex(p => p.user.equals(req.params.userId));
        if (playerIndex === -1) {
            return res.status(404).json({ message: 'Player not found in this match.' });
        }

        match.players[playerIndex].paymentStatus = paymentStatus;
        match.players[playerIndex].paymentMethod = paymentMethod;

        await match.save();
        const populatedMatch = await Match.findById(req.params.id).populate('players.user', 'name email');
        res.json(populatedMatch);
    } catch (error) {
        res.status(500).json({ message: 'Error updating payment status', error: error.message });
    }
});

module.exports = router;
