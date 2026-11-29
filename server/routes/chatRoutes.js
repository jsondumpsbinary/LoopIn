const express = require('express');
const { findChatById, getChatsForUser } = require('../data/demoData');

const router = express.Router();

// GET /api/chats
// Returns conversations for the requested userId (defaults to primary demo student).
router.get('/chats', (req, res) => {
  const userId = req.query.userId ? String(req.query.userId) : 'student-1';
  const userChats = getChatsForUser(userId);

  return res.status(200).json({
    success: true,
    chats: userChats,
  });
});

// POST /api/chats/:chatId/read
// Marks unread messages in a conversation as read when the student opens the chat.
router.post('/chats/:chatId/read', (req, res) => {
  const { chatId } = req.params;
  const userId = (req.body && req.body.userId) ? String(req.body.userId) : 'student-1';

  const chat = findChatById(chatId);
  if (!chat) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found.',
    });
  }

  chat.unreadCountByUser[userId] = 0;

  return res.status(200).json({
    success: true,
    chatId,
  });
});

module.exports = router;
