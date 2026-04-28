const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const reviewsFile = path.join(__dirname, '../data/reviews.json');
const productsFile = path.join(__dirname, '../data/products.json');
const readReviews = () => JSON.parse(fs.readFileSync(reviewsFile, 'utf8'));
const writeReviews = (data) => fs.writeFileSync(reviewsFile, JSON.stringify(data, null, 2));
const readProducts = () => JSON.parse(fs.readFileSync(productsFile, 'utf8'));
const writeProducts = (data) => fs.writeFileSync(productsFile, JSON.stringify(data, null, 2));

const updateProductRating = (productId) => {
  const reviews = readReviews();
  const products = readProducts();
  const productReviews = reviews.filter(r => r.productId === productId);
  const idx = products.findIndex(p => p.id === productId);
  if (idx !== -1) {
    products[idx].reviewCount = productReviews.length;
    products[idx].rating = productReviews.length > 0
      ? Math.round((productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length) * 10) / 10
      : 0;
    writeProducts(products);
  }
};

// GET /api/reviews/:productId
router.get('/:productId', (req, res) => {
  const reviews = readReviews();
  const productReviews = reviews.filter(r => r.productId === req.params.productId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(productReviews);
});

// POST /api/reviews/:productId
router.post('/:productId', authenticateToken, (req, res) => {
  const { rating, title, comment } = req.body;
  if (!rating || !comment) return res.status(400).json({ error: 'Rating and comment required.' });
  const reviews = readReviews();
  const existing = reviews.find(r => r.productId === req.params.productId && r.userId === req.user.id);
  if (existing) return res.status(409).json({ error: 'You have already reviewed this product.' });
  const newReview = {
    id: uuidv4(), productId: req.params.productId,
    userId: req.user.id, userName: req.user.name,
    rating: parseInt(rating), title: title || '', comment,
    createdAt: new Date().toISOString(), approved: true
  };
  reviews.push(newReview);
  writeReviews(reviews);
  updateProductRating(req.params.productId);
  res.status(201).json(newReview);
});

// DELETE /api/reviews/:id (admin)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  let reviews = readReviews();
  const review = reviews.find(r => r.id === req.params.id);
  if (!review) return res.status(404).json({ error: 'Review not found.' });
  reviews = reviews.filter(r => r.id !== req.params.id);
  writeReviews(reviews);
  updateProductRating(review.productId);
  res.json({ message: 'Review deleted.' });
});

// GET /api/reviews (admin - all)
router.get('/', authenticateToken, requireAdmin, (req, res) => {
  const reviews = readReviews();
  res.json(reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

module.exports = router;
