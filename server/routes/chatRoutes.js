// chatRoutes.js
// Handles conversation list requests.
// GET /api/chats — returns all demo conversations.

const express = require('express');
const router = express.Router();
const { conversations } = require('../data/demoData');

// GET /api/chats
// Returns the list of conversations for the demo user.
router.get('/chats', (req, res) => {
  return res.status(200).json({
    success: true,
    chats: conversations,
  });
});

module.exports = router;
