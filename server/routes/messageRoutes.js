const express = require('express');
const fs = require('fs');
const path = require('path');
const {
  createAndStoreMessage,
  findChatById,
  formatChatForUser,
  getMessagesByChatId,
} = require('../data/demoData');

const ALLOWED_IMAGE_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB limit for demo image sharing

function createMessageRoutes(io) {
  const router = express.Router();
  const uploadsDir = path.join(__dirname, '..', 'uploads');

  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // GET /api/messages/:chatId
  // Fetches all existing messages for a specific conversation.
  router.get('/messages/:chatId', (req, res) => {
    const { chatId } = req.params;
    const chat = findChatById(chatId);

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const chatMessages = getMessagesByChatId(chatId);

    return res.status(200).json({
      success: true,
      chatId,
      messages: chatMessages,
    });
  });

  // POST /api/messages
  // Validates and stores a new message in backend memory, then broadcasts via Socket.IO.
  router.post('/messages', (req, res) => {
    const { chatId, senderId, text, imagePath, timestamp, clientId } = req.body || {};

    if (!chatId) {
      return res.status(400).json({
        success: false,
        message: 'chatId is required.',
      });
    }

    const result = createAndStoreMessage({
      chatId,
      senderId,
      text,
      imagePath,
      timestamp,
      clientId,
    });

    if (result.error) {
      return res.status(result.statusCode).json({
        success: false,
        message: result.error,
      });
    }

    // Broadcast to connected Socket.IO clients only when this is a newly created message.
    if (!result.duplicate && io) {
      io.to(chatId).emit('receive_message', result.message);

      // Notify chat list listeners so last message and unread badges update live.
      result.chat.participants.forEach((participantId) => {
        io.emit('chat_updated', {
          userId: participantId,
          chat: formatChatForUser(result.chat, participantId),
          message: result.message,
        });
      });
    }

    return res.status(201).json({
      success: true,
      message: result.message,
    });
  });

  // POST /api/upload
  // Receives a base64-encoded image from Expo Image Picker, saves it to /uploads,
  // and returns a server path so both sender and receiver can load the image.
  router.post('/upload', (req, res) => {
    const { base64, mimeType } = req.body || {};

    if (!base64 || typeof base64 !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Image data (base64) is required.',
      });
    }

    const cleanMime = typeof mimeType === 'string' ? mimeType.toLowerCase() : '';
    if (!ALLOWED_IMAGE_EXTENSIONS[cleanMime]) {
      return res.status(415).json({
        success: false,
        message: 'Only JPEG, PNG, and WebP images are allowed.',
      });
    }

    const extension = ALLOWED_IMAGE_EXTENSIONS[cleanMime] || 'jpg';

    // Strip optional data URI prefix if present.
    const rawBase64 = base64
      .replace(/^data:image\/[\w.+-]+;base64,/, '')
      .replace(/\s/g, '');

    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(rawBase64)) {
      return res.status(400).json({
        success: false,
        message: 'Uploaded image data is not valid base64.',
      });
    }

    const buffer = Buffer.from(rawBase64, 'base64');

    if (buffer.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Uploaded image file is empty.',
      });
    }

    if (buffer.length > MAX_IMAGE_BYTES) {
      return res.status(413).json({
        success: false,
        message: 'Image exceeds the 5 MB demo upload limit.',
      });
    }

    const fileName = `loopin-${Date.now()}-${Math.floor(Math.random() * 10000)}.${extension}`;
    const filePath = path.join(uploadsDir, fileName);

    try {
      fs.writeFileSync(filePath, buffer);
      return res.status(201).json({
        success: true,
        imagePath: `/uploads/${fileName}`,
      });
    } catch (err) {
      console.error('Failed to save uploaded image:', err);
      return res.status(500).json({
        success: false,
        message: 'Failed to store uploaded image on server.',
      });
    }
  });

  return router;
}

module.exports = createMessageRoutes;
