// Helper CLI script to simulate a second student sending real-time messages.
// Useful when demonstrating or testing LoopIn with a single phone/emulator!
//
// Usage:
//   node demoSender.js                     (sends one message in chat-1 as Ananya Patel)
//   node demoSender.js chat-2 "See you in Lab 3!"

const { io } = require('socket.io-client');

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3001';
const chatId = process.argv[2] || 'chat-1';
const messageText =
  process.argv[3] || 'Hey Aarav! Just checking in — real-time Socket.IO works!';

const senderByChat = {
  'chat-1': 'student-2',
  'chat-2': 'student-3',
  'chat-3': 'student-4',
  'chat-4': 'student-5',
  'chat-5': 'student-6',
};

const senderId = senderByChat[chatId] || 'student-2';

console.log(`Connecting to ${SERVER_URL} as ${senderId} in ${chatId}...`);

const socket = io(SERVER_URL);

socket.on('connect', () => {
  console.log(`Connected (${socket.id}). Joining room ${chatId}...`);
  socket.emit('join_chat', chatId);

  socket.emit(
    'send_message',
    {
      chatId,
      senderId,
      text: messageText,
      timestamp: new Date().toISOString(),
      clientId: `demo-${Date.now()}`,
    },
    (ack) => {
      if (ack && ack.success) {
        console.log('Message delivered and broadcast:', ack.message);
      } else {
        console.error('Failed to send demo message:', ack);
      }
      socket.disconnect();
      process.exit(0);
    }
  );
});

socket.on('connect_error', (err) => {
  console.error('Connection failed:', err.message);
  process.exit(1);
});
