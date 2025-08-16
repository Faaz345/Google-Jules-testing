const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const Match = require('../models/Match');
const { checkAuth } = require('../middleware/auth');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// POST /api/payment/create-order - Create a Razorpay order
router.post('/create-order', [checkAuth], async (req, res) => {
  const { matchId, amount } = req.body;

  if (!matchId || !amount) {
    return res.status(400).json({ message: 'Match ID and amount are required.' });
  }

  // Note: Razorpay receipts must be unique for each order.
  // A timestamp is added to ensure uniqueness in case a user tries to pay for the same match twice.
  const receiptId = `receipt_match_${matchId}_${req.user._id}_${Date.now()}`;

  const options = {
    amount: amount * 100, // amount in the smallest currency unit
    currency: 'INR',
    receipt: receiptId,
  };

  try {
    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    res.status(500).json({ message: 'Failed to create payment order.' });
  }
});

// POST /api/payment/webhook - Verify payment and update database
router.post('/webhook', (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  const shasum = crypto.createHmac('sha256', secret);
  shasum.update(JSON.stringify(req.body));
  const digest = shasum.digest('hex');

  if (digest === req.headers['x-razorpay-signature']) {
    // Signature is valid
    const { event, payload } = req.body;

    if (event === 'payment.captured') {
      const { receipt } = payload.payment.entity;

      // Extract matchId and userId from receipt string 'receipt_match_{matchId}_{mongoUserId}_{timestamp}'
      const parts = receipt.split('_');
      const matchId = parts[2];
      const mongoUserId = parts[3];

      // Find the match and update the player's payment status
      Match.findOneAndUpdate(
        { _id: matchId, 'players.user': mongoUserId },
        {
          $set: {
            'players.$.paymentStatus': 'paid',
            'players.$.paymentMethod': 'upi'
          }
        },
        { new: true }
      ).then(updatedMatch => {
        if (updatedMatch) {
          console.log(`Payment status updated for user ${userId} in match ${matchId}`);
        }
      }).catch(err => {
        console.error('Error updating payment status via webhook:', err);
      });
    }

    res.json({ status: 'ok' });
  } else {
    // Signature is invalid
    res.status(403).json({ status: 'error', message: 'Invalid signature.' });
  }
});

// POST /api/payment/verify - Verify a payment signature and update status
router.post('/verify', [checkAuth], async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, matchId } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !matchId) {
    return res.status(400).json({ message: 'Missing required fields for verification.' });
  }

  const body = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body.toString())
    .digest('hex');

  if (expectedSignature === razorpay_signature) {
    // Payment is authentic
    try {
      const match = await Match.findById(matchId);
      if (!match) {
        return res.status(404).json({ message: 'Match not found.' });
      }
      const playerIndex = match.players.findIndex(p => p.user.equals(req.user._id));
      if (playerIndex === -1) {
        return res.status(404).json({ message: 'Player not found in this match.' });
      }

      match.players[playerIndex].paymentStatus = 'paid';
      match.players[playerIndex].paymentMethod = 'upi';
      await match.save();

      console.log(`Payment verified and updated for user ${req.user.userId} in match ${matchId}`);
      res.json({ status: 'success', message: 'Payment verified successfully.' });
    } catch (error) {
      res.status(500).json({ message: 'Error updating payment status.', error: error.message });
    }
  } else {
    res.status(400).json({ status: 'failure', message: 'Invalid payment signature.' });
  }
});


module.exports = router;
