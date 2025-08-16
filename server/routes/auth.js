const express = require('express');
const router = express.Router();
const admin = require('firebase-admin');
const User = require('../models/User');

// This endpoint will be called from the frontend after a user signs in with Google
router.post('/google', async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ message: 'Missing Firebase ID token.' });
  }

  try {
    // Verify the ID token
    const decodedToken = await admin.auth().verifyIdToken(token);
    const { uid, name, email } = decodedToken;

    // Check if user exists in our database
    let user = await User.findOne({ userId: uid });

    if (!user) {
      // If user doesn't exist, create a new one

      // Check if this is the very first user to sign up
      const isFirstUser = (await User.countDocuments()) === 0;

      const newUser = new User({
        userId: uid,
        name: name,
        email: email, // Assuming you might want to store email
        role: isFirstUser ? 'admin' : 'player', // First user becomes an admin
      });
      user = await newUser.save();

      console.log(`New user created. UID: ${uid}, Role: ${user.role}`);
    }

    // At this point, the user is either found or newly created.
    // We can generate our own session/token here if needed, but for now,
    // we'll just send back the user profile from our database.
    res.status(200).json({
      message: 'Authentication successful.',
      user: {
        userId: user.userId,
        name: user.name,
        role: user.role,
      },
    });

  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ message: 'Unauthorized. Invalid token.' });
  }
});

module.exports = router;
