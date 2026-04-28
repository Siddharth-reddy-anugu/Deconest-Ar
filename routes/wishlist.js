const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { authenticateToken } = require('../middleware/auth');

const wishlistsFile = path.join(__dirname, '../data/wishlists.json');
const readWishlists = () => JSON.parse(fs.readFileSync(wishlistsFile, 'utf8'));
const writeWishlists = (data) => fs.writeFileSync(wishlistsFile, JSON.stringify(data, null, 2));
const productsFile = path.join(__dirname, '../data/products.json');
const readProducts = () => JSON.parse(fs.readFileSync(productsFile, 'utf8'));

// GET /api/wishlist
router.get('/', authenticateToken, (req, res) => {
  const wishlists = readWishlists();
  const list = wishlists[req.user.id] || [];
  const products = readProducts();
  const enriched = list.map(id => products.find(p => p.id === id)).filter(Boolean);
  res.json(enriched);
});

// POST /api/wishlist
router.post('/', authenticateToken, (req, res) => {
  const { productId } = req.body;
  const wishlists = readWishlists();
  if (!wishlists[req.user.id]) wishlists[req.user.id] = [];
  if (!wishlists[req.user.id].includes(productId)) {
    wishlists[req.user.id].push(productId);
  }
  writeWishlists(wishlists);
  res.json(wishlists[req.user.id]);
});

// DELETE /api/wishlist/:productId
router.delete('/:productId', authenticateToken, (req, res) => {
  const wishlists = readWishlists();
  if (!wishlists[req.user.id]) return res.json([]);
  wishlists[req.user.id] = wishlists[req.user.id].filter(id => id !== req.params.productId);
  writeWishlists(wishlists);
  res.json(wishlists[req.user.id]);
});

module.exports = router;
