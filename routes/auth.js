const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { JWT_SECRET } = require('../middleware/auth');

const usersFile = path.join(__dirname, '../data/users.json');
const readUsers = () => JSON.parse(fs.readFileSync(usersFile, 'utf8'));
const writeUsers = (data) => fs.writeFileSync(usersFile, JSON.stringify(data, null, 2));

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required.' });
    const users = readUsers();
    if (users.find(u => u.email === email)) return res.status(409).json({ error: 'Email already registered.' });
    const hashed = await bcrypt.hash(password, 10);
    const newUser = { id: uuidv4(), name, email, password: hashed, role: 'user', avatar: '', phone: '', addresses: [], createdAt: new Date().toISOString() };
    users.push(newUser);
    writeUsers(users);
    const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role } });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });
    const users = readUsers();
    const user = users.find(u => u.email === email);
    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/auth/me
router.get('/me', require('../middleware/auth').authenticateToken, (req, res) => {
  const users = readUsers();
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const { password, ...safeUser } = user;
  res.json(safeUser);
});

// PUT /api/auth/profile
router.put('/profile', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const users = readUsers();
    const idx = users.findIndex(u => u.id === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'User not found.' });
    const { name, phone, avatar } = req.body;
    if (name) users[idx].name = name;
    if (phone !== undefined) users[idx].phone = phone;
    if (avatar !== undefined) users[idx].avatar = avatar;
    writeUsers(users);
    const { password, ...safeUser } = users[idx];
    res.json(safeUser);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// PUT /api/auth/password
router.put('/password', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const users = readUsers();
    const idx = users.findIndex(u => u.id === req.user.id);
    const valid = await bcrypt.compare(currentPassword, users[idx].password);
    if (!valid) return res.status(400).json({ error: 'Current password is incorrect.' });
    users[idx].password = await bcrypt.hash(newPassword, 10);
    writeUsers(users);
    res.json({ message: 'Password updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/auth/address
router.post('/address', require('../middleware/auth').authenticateToken, (req, res) => {
  const users = readUsers();
  const idx = users.findIndex(u => u.id === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found.' });
  const address = { id: uuidv4(), ...req.body };
  users[idx].addresses = users[idx].addresses || [];
  users[idx].addresses.push(address);
  writeUsers(users);
  res.json(users[idx].addresses);
});

// DELETE /api/auth/address/:id
router.delete('/address/:id', require('../middleware/auth').authenticateToken, (req, res) => {
  const users = readUsers();
  const idx = users.findIndex(u => u.id === req.user.id);
  users[idx].addresses = users[idx].addresses.filter(a => a.id !== req.params.id);
  writeUsers(users);
  res.json(users[idx].addresses);
});

module.exports = router;
