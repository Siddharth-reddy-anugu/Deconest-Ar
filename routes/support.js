const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const supportFile = path.join(__dirname, '../data/support.json');
const usersFile = path.join(__dirname, '../data/users.json');

const readSupport = () => {
  if (!fs.existsSync(supportFile)) return {};
  return JSON.parse(fs.readFileSync(supportFile, 'utf8'));
};
const writeSupport = (data) => fs.writeFileSync(supportFile, JSON.stringify(data, null, 2));

const readUsers = () => JSON.parse(fs.readFileSync(usersFile, 'utf8'));

// GET /api/support/messages - Get messages for the logged in user
router.get('/messages', authenticateToken, (req, res) => {
  const support = readSupport();
  const messages = support[req.user.id] || [];
  res.json(messages);
});

// GET /api/support/messages/:userId - Get messages for a specific user (Admin only)
router.get('/messages/:userId', authenticateToken, requireAdmin, (req, res) => {
  const support = readSupport();
  const messages = support[req.params.userId] || [];
  res.json(messages);
});

// POST /api/support/send - Send a message
router.post('/send', authenticateToken, (req, res) => {
  const { text, recipientId } = req.body;
  console.log(`📩 Support message from ${req.user.name} (${req.user.role}): ${text}`);
  
  if (!text) return res.status(400).json({ error: 'Message text is required.' });

  const support = readSupport();
  const isAdmin = req.user.role === 'admin';
  
  // If user is sending, the "conversation key" is their own ID
  // If admin is sending, they must specify recipientId (the user's ID)
  const conversationId = isAdmin ? recipientId : req.user.id;
  
  if (!conversationId) return res.status(400).json({ error: 'Recipient ID is required for admin.' });

  if (!support[conversationId]) support[conversationId] = [];

  const newMessage = {
    id: uuidv4(),
    senderId: req.user.id,
    senderName: req.user.name,
    senderRole: req.user.role,
    text,
    timestamp: new Date().toISOString(),
    read: false
  };

  support[conversationId].push(newMessage);
  writeSupport(support);
  
  res.json(newMessage);
});

// GET /api/support/conversations - Get all conversations (Admin only)
router.get('/conversations', authenticateToken, requireAdmin, (req, res) => {
  const support = readSupport();
  const users = readUsers();
  
  const conversations = Object.keys(support).map(userId => {
    const user = users.find(u => u.id === userId);
    const messages = support[userId];
    const lastMessage = messages[messages.length - 1];
    
    return {
      userId,
      userName: user ? user.name : 'Unknown User',
      userEmail: user ? user.email : '',
      lastMessage: lastMessage ? lastMessage.text : '',
      lastTimestamp: lastMessage ? lastMessage.timestamp : '',
      unreadCount: messages.filter(m => !m.read && m.senderRole === 'user').length
    };
  });
  
  // Sort by latest message
  conversations.sort((a, b) => new Date(b.lastTimestamp) - new Date(a.lastTimestamp));
  
  res.json(conversations);
});

// POST /api/support/mark-read/:userId - Mark messages as read (Admin marking user messages as read)
router.post('/mark-read/:userId', authenticateToken, requireAdmin, (req, res) => {
  const support = readSupport();
  if (support[req.params.userId]) {
    support[req.params.userId] = support[req.params.userId].map(m => {
      if (m.senderRole === 'user') return { ...m, read: true };
      return m;
    });
    writeSupport(support);
  }
  res.json({ success: true });
});

module.exports = router;
