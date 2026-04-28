const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { authenticateToken } = require('../middleware/auth');

const cartsFile = path.join(__dirname, '../data/carts.json');
const readCarts = () => JSON.parse(fs.readFileSync(cartsFile, 'utf8'));
const writeCarts = (data) => fs.writeFileSync(cartsFile, JSON.stringify(data, null, 2));
const productsFile = path.join(__dirname, '../data/products.json');
const readProducts = () => JSON.parse(fs.readFileSync(productsFile, 'utf8'));

// GET /api/cart
router.get('/', authenticateToken, (req, res) => {
  const carts = readCarts();
  const cart = carts[req.user.id] || [];
  const products = readProducts();
  const enriched = cart.map(item => {
    const product = products.find(p => p.id === item.productId);
    return product ? { ...item, product } : null;
  }).filter(Boolean);
  res.json(enriched);
});

// POST /api/cart
router.post('/', authenticateToken, (req, res) => {
  const { productId, quantity = 1, color } = req.body;
  const carts = readCarts();
  if (!carts[req.user.id]) carts[req.user.id] = [];
  const idx = carts[req.user.id].findIndex(i => i.productId === productId && i.color === color);
  if (idx > -1) {
    carts[req.user.id][idx].quantity += quantity;
  } else {
    carts[req.user.id].push({ productId, quantity, color: color || null });
  }
  writeCarts(carts);
  res.json(carts[req.user.id]);
});

// PUT /api/cart/:productId
router.put('/:productId', authenticateToken, (req, res) => {
  const { quantity } = req.body;
  const carts = readCarts();
  if (!carts[req.user.id]) return res.status(404).json({ error: 'Cart empty.' });
  const idx = carts[req.user.id].findIndex(i => i.productId === req.params.productId);
  if (idx === -1) return res.status(404).json({ error: 'Item not in cart.' });
  if (quantity <= 0) {
    carts[req.user.id].splice(idx, 1);
  } else {
    carts[req.user.id][idx].quantity = quantity;
  }
  writeCarts(carts);
  res.json(carts[req.user.id]);
});

// DELETE /api/cart/:productId
router.delete('/:productId', authenticateToken, (req, res) => {
  const carts = readCarts();
  if (!carts[req.user.id]) return res.json([]);
  carts[req.user.id] = carts[req.user.id].filter(i => i.productId !== req.params.productId);
  writeCarts(carts);
  res.json(carts[req.user.id]);
});

// DELETE /api/cart (clear cart)
router.delete('/', authenticateToken, (req, res) => {
  const carts = readCarts();
  carts[req.user.id] = [];
  writeCarts(carts);
  res.json([]);
});

module.exports = router;
