// server.js
// The main entry point for the LoopIn backend.
// Sets up Express for REST APIs and Socket.IO for real-time messaging.

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

// Import routes
const authRoutes = require('./routes/authRoutes');
const chatRoutes = require('./routes/chatRoutes');
const messageRoutes = require('./routes/messageRoutes');

// Import data (so Socket.IO can store messages)
const { messages, getNextMessageId, conversations } = require('./data/demoData');

// ---- Express Setup ----
const app = express();

// Allow requests from the React Native app (CORS)
app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

// ---- Register REST Routes ----
app.use('/api', authRoutes);
app.use('/api', chatRoutes);
app.use('/api', messageRoutes);

// Health check endpoint — useful for verifying the server is running
app.get('/', (req, res) => {
  res.json({ message: 'LoopIn server is running!' });
});

// ---- Create HTTP Server (needed for Socket.IO) ----
const server = http.createServer(app);

// ---- Socket.IO Setup ----
// Socket.IO runs on top of the same HTTP server
const io = new Server(server, {
  cors: {
    origin: '*', // Allow all origins for development
    methods: ['GET', 'POST'],
  },
});

// ---- Socket.IO Events ----
io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // Client joins a specific chat room.
  // This ensures messages are only sent to users in the same conversation.
  socket.on('joinRoom', (chatId) => {
    socket.join(chatId);
    console.log(`[Socket] ${socket.id} joined room: ${chatId}`);
  });

  // Client leaves a chat room (when navigating away)
  socket.on('leaveRoom', (chatId) => {
    socket.leave(chatId);
    console.log(`[Socket] ${socket.id} left room: ${chatId}`);
  });

  // Client sends a new message.
  // We store it in memory and broadcast it to everyone else in the same room.
  socket.on('sendMessage', (data) => {
    const { chatId, senderId, text, timestamp, tempId } = data;

    // Validate the incoming data
    if (!chatId || !senderId || !text) {
      socket.emit('messageError', { tempId, error: 'Missing required fields.' });
      return;
    }

    // Create and store the message
    const newMessage = {
      id: getNextMessageId(),
      chatId,
      senderId,
      text: text.trim(),
      timestamp: timestamp || new Date().toISOString(),
      status: 'sent',
    };

    if (!messages[chatId]) {
      messages[chatId] = [];
    }
    messages[chatId].push(newMessage);

    // Update the lastMessage in conversations list
    const conv = conversations.find((c) => c.id === chatId);
    if (conv) {
      conv.lastMessage = newMessage.text;
      conv.lastMessageTime = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    // Acknowledge back to the sender (confirms the message was saved)
    socket.emit('messageAck', { tempId, message: newMessage });

    // Broadcast to all OTHER clients in the same room
    // (the sender already added the message locally, so we skip them)
    socket.to(chatId).emit('newMessage', newMessage);

    // Also notify other connected clients who may be on ChatList or another chat
    // so they can update their list or trigger a local notification
    socket.broadcast.emit('incomingMessageAlert', {
      chatId,
      senderId,
      senderName: conv ? conv.userName : 'Classmate',
      text: newMessage.text,
      timestamp: newMessage.timestamp,
    });

    console.log(`[Socket] Message in ${chatId} from ${senderId}: ${text.substring(0, 30)}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

// ---- Start Server ----
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🚀 LoopIn server running on port ${PORT}`);
  console.log(`   REST API: http://localhost:${PORT}/api`);
  console.log(`   Socket.IO ready\n`);
  console.log('NOTE: Backend uses in-memory data. All messages reset on restart.\n');
});
