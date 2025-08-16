const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { checkAuth, checkAdmin } = require('../middleware/auth');

// GET all users (Admin only)
router.get('/', [checkAuth, checkAdmin], async (req, res) => {
  try {
    const users = await User.find({}, 'userId name email role'); // Select fields to return
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Server error while fetching users.' });
  }
});

// PUT to update a user's role (Admin only)
router.put('/:targetUserId/role', [checkAuth, checkAdmin], async (req, res) => {
  const { role } = req.body;
  const { targetUserId } = req.params;

  if (!role || !['admin', 'player'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role specified.' });
  }

  try {
    const userToUpdate = await User.findOne({ userId: targetUserId });

    if (!userToUpdate) {
      return res.status(404).json({ message: 'Target user not found.' });
    }

    // Prevent an admin from demoting themselves if they are the only admin
    if (req.user.userId === targetUserId && role === 'player') {
        const adminCount = await User.countDocuments({ role: 'admin' });
        if (adminCount <= 1) {
            return res.status(400).json({ message: 'Cannot demote the last admin.' });
        }
    }

    userToUpdate.role = role;
    await userToUpdate.save();

    res.json({ message: `User role updated successfully. ${userToUpdate.name} is now a(n) ${role}.` });
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(500).json({ message: 'Server error while updating user role.' });
  }
});

module.exports = router;
