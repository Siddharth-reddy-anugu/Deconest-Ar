const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const ordersFile = path.join(__dirname, '../data/orders.json');
const cartsFile = path.join(__dirname, '../data/carts.json');
const readOrders = () => JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
const writeOrders = (data) => fs.writeFileSync(ordersFile, JSON.stringify(data, null, 2));
const readCarts = () => JSON.parse(fs.readFileSync(cartsFile, 'utf8'));
const writeCarts = (data) => fs.writeFileSync(cartsFile, JSON.stringify(data, null, 2));

// GET /api/orders (user's own orders OR all orders for admin/delivery)
router.get('/', authenticateToken, (req, res) => {
  const orders = readOrders();
  let result;
  if (req.user.role === 'admin' || req.user.role === 'delivery') {
    result = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else {
    result = orders.filter(o => o.userId === req.user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  res.json(result);
});

// GET /api/orders/:id
router.get('/:id', authenticateToken, (req, res) => {
  const orders = readOrders();
  const order = orders.find(o => o.id === req.params.id && (o.userId === req.user.id || req.user.role === 'admin' || req.user.role === 'delivery'));
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json(order);
});

// POST /api/orders
router.post('/', authenticateToken, (req, res) => {
  const { items, shippingAddress, paymentMethod, subtotal, shipping, discount, total, coupon } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ error: 'No items in order.' });
  const orders = readOrders();
  const newOrder = {
    id: 'ORD-' + uuidv4().slice(0, 8).toUpperCase(),
    userId: req.user.id,
    userName: req.user.name,
    userEmail: req.user.email,
    items, shippingAddress, paymentMethod,
    subtotal, shipping, discount, total, coupon: coupon || null,
    status: 'Processing',
    statusHistory: [{ status: 'Processing', date: new Date().toISOString() }],
    createdAt: new Date().toISOString()
  };
  orders.push(newOrder);
  writeOrders(orders);
  // Clear cart
  const carts = readCarts();
  carts[req.user.id] = [];
  writeCarts(carts);
  res.status(201).json(newOrder);
});

// PUT /api/orders/:id/status (admin or delivery)

router.put('/:id/status', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'delivery') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const { status } = req.body;
  const orders = readOrders();
  const idx = orders.findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found.' });
  orders[idx].status = status;
  orders[idx].statusHistory = orders[idx].statusHistory || [];
  orders[idx].statusHistory.push({ status, date: new Date().toISOString() });
  writeOrders(orders);
  res.json(orders[idx]);
});


module.exports = router;
