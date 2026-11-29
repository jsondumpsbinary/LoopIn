const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const authRoutes = require('./routes/authRoutes');
const chatRoutes = require('./routes/chatRoutes');
const createMessageRoutes = require('./routes/messageRoutes');
const { createAndStoreMessage, formatChatForUser } = require('./data/demoData');

const PORT = process.env.PORT || 3001;

const app = express();
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '8mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'LoopIn backend is running. Try /api/health',
  });
});

// Health check endpoint for verifying backend availability
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'LoopIn server is running',
    timestamp: new Date().toISOString(),
  });
});

// REST API Routes
app.use('/api', authRoutes);
app.use('/api', chatRoutes);
app.use('/api', createMessageRoutes(io));

// Socket.IO Real-Time Communication
io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // Join a specific conversation room so messages only go to that chat's listeners.
  socket.on('join_chat', (chatId) => {
    if (!chatId) return;
    socket.join(chatId);
    console.log(`[Socket] ${socket.id} joined room ${chatId}`);
  });

  socket.on('leave_chat', (chatId) => {
    if (!chatId) return;
    socket.leave(chatId);
    console.log(`[Socket] ${socket.id} left room ${chatId}`);
  });

  // Receive a new message from a client, save it, and broadcast to the room.
  socket.on('send_message', (payload, callback) => {
    const result = createAndStoreMessage(payload || {});

    if (result.error) {
      if (typeof callback === 'function') {
        callback({ success: false, message: result.error });
      }
      return;
    }

    if (!result.duplicate) {
      io.to(payload.chatId).emit('receive_message', result.message);

      // Broadcast summary update so chat list and notifications react even outside the room.
      result.chat.participants.forEach((participantId) => {
        io.emit('chat_updated', {
          userId: participantId,
          chat: formatChatForUser(result.chat, participantId),
          message: result.message,
        });
      });
    }

    if (typeof callback === 'function') {
      callback({ success: true, message: result.message });
    }
  });

  socket.on('disconnect', (reason) => {
    console.log(`[Socket] Client disconnected: ${socket.id} (${reason})`);
  });
});

// Listen on 0.0.0.0 so physical Android/iOS devices on the same Wi-Fi can reach this server.
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`LoopIn backend running at http://localhost:${PORT}`);
});
