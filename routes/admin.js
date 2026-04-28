const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const usersFile = path.join(__dirname, '../data/users.json');
const ordersFile = path.join(__dirname, '../data/orders.json');
const productsFile = path.join(__dirname, '../data/products.json');
const reviewsFile = path.join(__dirname, '../data/reviews.json');

const readUsers = () => JSON.parse(fs.readFileSync(usersFile, 'utf8'));
const readOrders = () => JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
const readProducts = () => JSON.parse(fs.readFileSync(productsFile, 'utf8'));
const readReviews = () => JSON.parse(fs.readFileSync(reviewsFile, 'utf8'));

// GET /api/admin/stats
router.get('/stats', authenticateToken, requireAdmin, (req, res) => {
  const users = readUsers();
  const orders = readOrders();
  const products = readProducts();
  const reviews = readReviews();
  const revenue = orders.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + (o.total || 0), 0);
  const recentOrders = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
  const statusCounts = orders.reduce((acc, o) => { acc[o.status] = (acc[o.status] || 0) + 1; return acc; }, {});
  res.json({
    totalUsers: users.filter(u => u.role !== 'admin').length,
    totalOrders: orders.length,
    totalProducts: products.length,
    totalReviews: reviews.length,
    revenue: Math.round(revenue),
    recentOrders,
    statusCounts
  });
});

// GET /api/admin/users
router.get('/users', authenticateToken, requireAdmin, (req, res) => {
  const users = readUsers().map(({ password, ...u }) => u);
  res.json(users);
});

// GET /api/admin/orders
router.get('/orders', authenticateToken, requireAdmin, (req, res) => {
  const orders = readOrders().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(orders);
});

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!['admin', 'user', 'delivery'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  
  let users = readUsers();
  const userIdx = users.findIndex(u => u.id === id);
  if (userIdx === -1) return res.status(404).json({ error: 'User not found' });
  
  users[userIdx].role = role;
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  res.json({ message: `User role updated to ${role}`, user: users[userIdx] });
});

// POST /api/admin/bulk-discount

router.post('/bulk-discount', authenticateToken, requireAdmin, (req, res) => {
  const { category, discountPercent } = req.body;
  if (!category || isNaN(discountPercent)) return res.status(400).json({ error: 'Invalid parameters' });
  
  let products = readProducts();
  const factor = (100 - discountPercent) / 100;
  
  let count = 0;
  products = products.map(p => {
    if (!category || category === 'all' || p.category === category) {
      if (!p.originalPrice) p.originalPrice = p.price;
      p.price = Math.round(p.originalPrice * factor);
      count++;
    }
    return p;
  });
  
  fs.writeFileSync(productsFile, JSON.stringify(products, null, 2));
  res.json({ message: `Applied ${discountPercent}% discount to ${count} products`, count });
});

// PUT /api/admin/orders/:id/assign-delivery
router.put('/orders/:id/assign-delivery', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { deliveryAgentId } = req.body;
  
  let orders = readOrders();
  const orderIdx = orders.findIndex(o => o.id === id);
  if (orderIdx === -1) return res.status(404).json({ error: 'Order not found' });
  
  let users = readUsers();
  const agent = users.find(u => u.id === deliveryAgentId && u.role === 'delivery');
  if (!agent && deliveryAgentId !== null) return res.status(400).json({ error: 'Invalid delivery agent' });
  
  orders[orderIdx].deliveryAgentId = deliveryAgentId;
  orders[orderIdx].deliveryAgentName = agent ? agent.name : null;
  
  fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));
  res.json({ message: 'Delivery agent assigned', order: orders[orderIdx] });
});

module.exports = router;

