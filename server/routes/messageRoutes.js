// messageRoutes.js
// Handles message history and sending new messages.
// GET  /api/messages/:chatId — returns messages for a conversation
// POST /api/messages         — saves and returns a new message

const express = require('express');
const router = express.Router();
const { messages, getNextMessageId } = require('../data/demoData');

// GET /api/messages/:chatId
// Returns all messages in a specific conversation.
router.get('/messages/:chatId', (req, res) => {
  const { chatId } = req.params;

  // Check if that conversation exists in our demo data
  if (!messages[chatId]) {
    return res.status(404).json({
      success: false,
      message: `No conversation found with id: ${chatId}`,
    });
  }

  return res.status(200).json({
    success: true,
    messages: messages[chatId],
  });
});

// POST /api/messages
// Accepts a new message, stores it in memory, and returns it with an ID.
router.post('/messages', (req, res) => {
  const { chatId, senderId, text, timestamp } = req.body;

  // Validate that all required fields are present
  if (!chatId || !senderId || !text) {
    return res.status(400).json({
      success: false,
      message: 'chatId, senderId, and text are required.',
    });
  }

  // Create the message object
  const newMessage = {
    id: getNextMessageId(),
    chatId,
    senderId,
    text: text.trim(),
    timestamp: timestamp || new Date().toISOString(),
    status: 'sent',
  };

  // Store the message in memory (this resets on server restart)
  if (!messages[chatId]) {
    messages[chatId] = [];
  }
  messages[chatId].push(newMessage);

  // Return the saved message so the client knows it was stored
  return res.status(201).json({
    success: true,
    message: newMessage,
  });
});

module.exports = router;
