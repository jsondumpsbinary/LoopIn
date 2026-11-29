// In-memory demo data for LoopIn.
// Note: Because this college MVP stores data in JavaScript arrays,
// any new messages or read-status updates reset when the server restarts.

const users = [
  {
    id: 'student-1',
    name: 'Aarav Sharma',
    email: 'student@loopin.com',
    password: 'loopin123',
    course: 'B.Tech CSE • Semester 4',
    avatarInitials: 'AS',
    avatarColor: '#4F46E5',
  },
  {
    id: 'student-2',
    name: 'Ananya Patel',
    email: 'ananya@loopin.com',
    password: 'loopin123',
    course: 'B.Tech CSE • Lab Partner',
    avatarInitials: 'AP',
    avatarColor: '#0284C7',
  },
  {
    id: 'student-3',
    name: 'Rohan Kulkarni',
    email: 'rohan@loopin.com',
    password: 'loopin123',
    course: 'CSE Coding Club',
    avatarInitials: 'RK',
    avatarColor: '#059669',
  },
  {
    id: 'student-4',
    name: 'Sneha Iyer',
    email: 'sneha@loopin.com',
    password: 'loopin123',
    course: 'Study Group • Sem 4',
    avatarInitials: 'SI',
    avatarColor: '#D97706',
  },
  {
    id: 'student-5',
    name: 'Kabir Nair',
    email: 'kabir@loopin.com',
    password: 'loopin123',
    course: 'B.Tech CSE • Sec B',
    avatarInitials: 'KN',
    avatarColor: '#DB2777',
  },
  {
    id: 'student-6',
    name: 'Meera Deshmukh',
    email: 'meera@loopin.com',
    password: 'loopin123',
    course: 'MAD Lab Teaching Assistant',
    avatarInitials: 'MD',
    avatarColor: '#7C3AED',
  },
];

// Each conversation lists its two participants and metadata for the chat list.
const chats = [
  {
    chatId: 'chat-1',
    participants: ['student-1', 'student-2'],
    isOnline: true,
    unreadCountByUser: { 'student-1': 2, 'student-2': 0 },
    lastMessage: 'Did you test the Socket.IO message listener yet?',
    lastMessageTime: '2026-11-29T10:18:00.000Z',
  },
  {
    chatId: 'chat-2',
    participants: ['student-1', 'student-3'],
    isOnline: true,
    unreadCountByUser: { 'student-1': 0, 'student-3': 0 },
    lastMessage: 'Awesome, bring your laptop to Lab 3 at 2 PM.',
    lastMessageTime: '2026-11-29T09:42:00.000Z',
  },
  {
    chatId: 'chat-3',
    participants: ['student-1', 'student-4'],
    isOnline: false,
    unreadCountByUser: { 'student-1': 1, 'student-4': 0 },
    lastMessage: 'Shared the DBMS normalization summary PDF in drive.',
    lastMessageTime: '2026-11-29T08:55:00.000Z',
  },
  {
    chatId: 'chat-4',
    participants: ['student-1', 'student-5'],
    isOnline: true,
    unreadCountByUser: { 'student-1': 0, 'student-5': 0 },
    lastMessage: 'Are you submitting the AsyncStorage lab before 5?',
    lastMessageTime: '2026-11-28T19:30:00.000Z',
  },
  {
    chatId: 'chat-5',
    participants: ['student-1', 'student-6'],
    isOnline: false,
    unreadCountByUser: { 'student-1': 0, 'student-6': 0 },
    lastMessage: 'Remember to clean up socket listeners on unmount!',
    lastMessageTime: '2026-11-28T16:10:00.000Z',
  },
];

// Initial message history stored in backend memory.
const messages = [
  {
    id: 'msg-101',
    clientId: null,
    chatId: 'chat-1',
    senderId: 'student-2',
    senderName: 'Ananya Patel',
    text: 'Hey Aarav! Are we demonstrating LoopIn in tomorrow’s MAD lab?',
    imagePath: null,
    timestamp: '2026-11-29T10:12:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-102',
    clientId: null,
    chatId: 'chat-1',
    senderId: 'student-1',
    senderName: 'Aarav Sharma',
    text: 'Yes! I finished the FlatList chat list and Express API routes.',
    imagePath: null,
    timestamp: '2026-11-29T10:15:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-103',
    clientId: null,
    chatId: 'chat-1',
    senderId: 'student-2',
    senderName: 'Ananya Patel',
    text: 'Did you test the Socket.IO message listener yet?',
    imagePath: null,
    timestamp: '2026-11-29T10:18:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-201',
    clientId: null,
    chatId: 'chat-2',
    senderId: 'student-3',
    senderName: 'Rohan Kulkarni',
    text: 'Coding Club project review is today in Lab 3.',
    imagePath: null,
    timestamp: '2026-11-29T09:35:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-202',
    clientId: null,
    chatId: 'chat-2',
    senderId: 'student-1',
    senderName: 'Aarav Sharma',
    text: 'Count me in, I will show the live messaging demo.',
    imagePath: null,
    timestamp: '2026-11-29T09:38:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-203',
    clientId: null,
    chatId: 'chat-2',
    senderId: 'student-3',
    senderName: 'Rohan Kulkarni',
    text: 'Awesome, bring your laptop to Lab 3 at 2 PM.',
    imagePath: null,
    timestamp: '2026-11-29T09:42:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-301',
    clientId: null,
    chatId: 'chat-3',
    senderId: 'student-4',
    senderName: 'Sneha Iyer',
    text: 'Shared the DBMS normalization summary PDF in drive.',
    imagePath: null,
    timestamp: '2026-11-29T08:55:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-401',
    clientId: null,
    chatId: 'chat-4',
    senderId: 'student-1',
    senderName: 'Aarav Sharma',
    text: 'Just finished saving message drafts with AsyncStorage.',
    imagePath: null,
    timestamp: '2026-11-28T19:22:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-402',
    clientId: null,
    chatId: 'chat-4',
    senderId: 'student-5',
    senderName: 'Kabir Nair',
    text: 'Are you submitting the AsyncStorage lab before 5?',
    imagePath: null,
    timestamp: '2026-11-28T19:30:00.000Z',
    status: 'sent',
  },
  {
    id: 'msg-501',
    clientId: null,
    chatId: 'chat-5',
    senderId: 'student-6',
    senderName: 'Meera Deshmukh',
    text: 'Remember to clean up socket listeners on unmount!',
    imagePath: null,
    timestamp: '2026-11-28T16:10:00.000Z',
    status: 'sent',
  },
];

let nextMessageNumber = 600;

function generateMessageId() {
  nextMessageNumber += 1;
  return `msg-${nextMessageNumber}-${Date.now()}`;
}

function findUserById(userId) {
  return users.find((user) => user.id === userId) || null;
}

function formatChatForUser(chat, currentUserId) {
  const partnerId =
    chat.participants.find((id) => id !== currentUserId) || chat.participants[0];
  const partner = findUserById(partnerId);

  return {
    chatId: chat.chatId,
    participantId: partner ? partner.id : partnerId,
    participantName: partner ? partner.name : 'Student',
    participantMajor: partner ? partner.course : 'B.Tech CSE',
    avatarInitials: partner ? partner.avatarInitials : 'ST',
    avatarColor: partner ? partner.avatarColor : '#4F46E5',
    isOnline: chat.isOnline,
    lastMessage: chat.lastMessage,
    lastMessageTime: chat.lastMessageTime,
    unreadCount: chat.unreadCountByUser[currentUserId] || 0,
  };
}

function getChatsForUser(userId) {
  return chats
    .filter((chat) => chat.participants.includes(userId))
    .map((chat) => formatChatForUser(chat, userId))
    .sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));
}

function findChatById(chatId) {
  return chats.find((chat) => chat.chatId === chatId) || null;
}

function getMessagesByChatId(chatId) {
  return messages.filter((msg) => msg.chatId === chatId);
}

// Saves a message into the in-memory array while preventing duplicates by clientId.
function createAndStoreMessage({ chatId, senderId, text, imagePath, timestamp, clientId }) {
  const chat = findChatById(chatId);
  if (!chat) {
    return { error: 'Conversation not found.', statusCode: 404 };
  }

  const trimmedText = typeof text === 'string' ? text.trim() : '';
  const cleanImagePath = typeof imagePath === 'string' && imagePath.trim() ? imagePath.trim() : null;

  if (!senderId) {
    return {
      error: 'senderId is required.',
      statusCode: 400,
    };
  }

  const sender = findUserById(senderId);
  if (!sender) {
    return { error: 'Sender not found.', statusCode: 404 };
  }

  if (!chat.participants.includes(senderId)) {
    return {
      error: 'Sender is not a participant in this conversation.',
      statusCode: 403,
    };
  }

  if (!trimmedText && !cleanImagePath) {
    return {
      error: 'Text or an image attachment is required.',
      statusCode: 400,
    };
  }

  if (cleanImagePath && !cleanImagePath.startsWith('/uploads/')) {
    return {
      error: 'imagePath must be a server /uploads/ path.',
      statusCode: 400,
    };
  }

  // Prevent duplicate storage when a client retries sending the same message.
  if (clientId) {
    const existing = messages.find(
      (msg) => msg.chatId === chatId && msg.clientId === clientId
    );
    if (existing) {
      return { message: existing, chat, duplicate: true };
    }
  }

  const newMessage = {
    id: generateMessageId(),
    clientId: clientId || null,
    chatId,
    senderId,
    senderName: sender ? sender.name : 'Student',
    text: trimmedText,
    imagePath: cleanImagePath,
    timestamp: timestamp || new Date().toISOString(),
    status: 'sent',
  };

  messages.push(newMessage);

  chat.lastMessage = trimmedText || 'Photo attachment';
  chat.lastMessageTime = newMessage.timestamp;

  // Increment unread count for the other participant(s) in this conversation.
  chat.participants.forEach((participantId) => {
    if (participantId !== senderId) {
      chat.unreadCountByUser[participantId] =
        (chat.unreadCountByUser[participantId] || 0) + 1;
    }
  });

  return { message: newMessage, chat, duplicate: false };
}

module.exports = {
  users,
  chats,
  messages,
  findUserById,
  findChatById,
  formatChatForUser,
  getChatsForUser,
  getMessagesByChatId,
  createAndStoreMessage,
};
