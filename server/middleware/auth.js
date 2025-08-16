const admin = require('firebase-admin');
const User = require('../models/User');

const checkAuth = async (req, res, next) => {
  const idToken = req.headers.authorization?.split('Bearer ')[1];

  if (!idToken) {
    return res.status(401).json({ message: 'No token provided, authorization denied.' });
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    req.user = await User.findOne({ userId: decodedToken.uid });

    if (!req.user) {
        return res.status(404).json({ message: 'User not found in our database.'});
    }

    next();
  } catch (error) {
    console.error('Error verifying token in middleware:', error);
    return res.status(401).json({ message: 'Token is not valid.' });
  }
};

const checkAdmin = (req, res, next) => {
    // This middleware must run AFTER checkAuth
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        return res.status(403).json({ message: 'Admin access required.' });
    }
};

module.exports = { checkAuth, checkAdmin };
