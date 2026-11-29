// demoData.js
// In-memory demo data for the LoopIn backend.
// This data resets every time the server restarts — there is no database.
// For a college demo project, this is completely fine.

// The one demo user that can log in
const demoUser = {
  id: 'u1',
  name: 'Demo Student',
  email: 'student@loopin.com',
  password: 'loopin123', // In a real app, passwords would be hashed. This is just demo data.
};

// Demo conversations available for the logged-in user.
// avatarColor is used to generate a colored avatar on the frontend.
const conversations = [
  {
    id: 'chat1',
    userName: 'Priya Sharma',
    avatarColor: '#E91E63',
    isOnline: true,
    lastMessage: 'Hey, did you get the notes?',
    lastMessageTime: '10:30 AM',
    unreadCount: 2,
  },
  {
    id: 'chat2',
    userName: 'Rahul Verma',
    avatarColor: '#009688',
    isOnline: false,
    lastMessage: 'Assignment deadline is tomorrow!',
    lastMessageTime: 'Yesterday',
    unreadCount: 0,
  },
  {
    id: 'chat3',
    userName: 'Ananya Singh',
    avatarColor: '#FF5722',
    isOnline: true,
    lastMessage: 'Thanks for the help 😊',
    lastMessageTime: 'Mon',
    unreadCount: 0,
  },
  {
    id: 'chat4',
    userName: 'Arjun Patel',
    avatarColor: '#607D8B',
    isOnline: false,
    lastMessage: 'See you in class!',
    lastMessageTime: 'Sun',
    unreadCount: 1,
  },
];

// Demo messages for each conversation.
// New messages sent during a session are added to this array in memory.
const messages = {
  chat1: [
    {
      id: 'msg1',
      chatId: 'chat1',
      senderId: 'priya',
      text: 'Hey, did you get the notes from today\'s lecture?',
      timestamp: '2024-01-15T10:25:00.000Z',
      status: 'sent',
    },
    {
      id: 'msg2',
      chatId: 'chat1',
      senderId: 'u1',
      text: 'Yes! I took notes on React hooks.',
      timestamp: '2024-01-15T10:27:00.000Z',
      status: 'sent',
    },
    {
      id: 'msg3',
      chatId: 'chat1',
      senderId: 'priya',
      text: 'Could you share them? I missed the useEffect part.',
      timestamp: '2024-01-15T10:30:00.000Z',
      status: 'sent',
    },
  ],
  chat2: [
    {
      id: 'msg4',
      chatId: 'chat2',
      senderId: 'rahul',
      text: 'Did you start the assignment?',
      timestamp: '2024-01-14T18:00:00.000Z',
      status: 'sent',
    },
    {
      id: 'msg5',
      chatId: 'chat2',
      senderId: 'u1',
      text: 'Not yet, deadline is tomorrow right?',
      timestamp: '2024-01-14T18:05:00.000Z',
      status: 'sent',
    },
    {
      id: 'msg6',
      chatId: 'chat2',
      senderId: 'rahul',
      text: 'Assignment deadline is tomorrow!',
      timestamp: '2024-01-14T18:10:00.000Z',
      status: 'sent',
    },
  ],
  chat3: [
    {
      id: 'msg7',
      chatId: 'chat3',
      senderId: 'u1',
      text: 'I explained the useState concept, hope it was helpful!',
      timestamp: '2024-01-13T14:00:00.000Z',
      status: 'sent',
    },
    {
      id: 'msg8',
      chatId: 'chat3',
      senderId: 'ananya',
      text: 'Thanks for the help 😊',
      timestamp: '2024-01-13T14:05:00.000Z',
      status: 'sent',
    },
  ],
  chat4: [
    {
      id: 'msg9',
      chatId: 'chat4',
      senderId: 'arjun',
      text: 'See you in class!',
      timestamp: '2024-01-12T09:00:00.000Z',
      status: 'sent',
    },
  ],
};

// Counter for generating unique message IDs
let messageCounter = 100;

function getNextMessageId() {
  messageCounter++;
  return 'msg' + messageCounter;
}

module.exports = { demoUser, conversations, messages, getNextMessageId };
