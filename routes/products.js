const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const productsFile = path.join(__dirname, '../data/products.json');
const readProducts = () => JSON.parse(fs.readFileSync(productsFile, 'utf8'));
const writeProducts = (data) => fs.writeFileSync(productsFile, JSON.stringify(data, null, 2));

// GET /api/products
router.get('/', (req, res) => {
  let products = readProducts();
  const { category, search, sort, featured, isNew, minPrice, maxPrice, page = 1, limit = 12 } = req.query;
  if (category) products = products.filter(p => p.category === category);
  if (search) {
    const q = search.toLowerCase();
    products = products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.tags && p.tags.some(t => t.includes(q))));
  }
  if (featured === 'true') products = products.filter(p => p.featured);
  if (isNew === 'true') products = products.filter(p => p.isNew);
  if (minPrice) products = products.filter(p => p.price >= parseFloat(minPrice));
  if (maxPrice) products = products.filter(p => p.price <= parseFloat(maxPrice));
  if (sort === 'price-asc') products.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') products.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') products.sort((a, b) => b.rating - a.rating);
  else if (sort === 'newest') products.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
  const total = products.length;
  const start = (parseInt(page) - 1) * parseInt(limit);
  const paginated = products.slice(start, start + parseInt(limit));
  res.json({ products: paginated, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
});

// GET /api/products/search-suggestions
router.get('/search-suggestions', (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 2) return res.json([]);
  const products = readProducts();
  const lower = q.toLowerCase();
  const matches = products.filter(p => p.name.toLowerCase().includes(lower) || p.category.includes(lower)).slice(0, 6).map(p => ({ id: p.id, name: p.name, category: p.category, price: p.price, image: p.images[0] }));
  res.json(matches);
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const products = readProducts();
  const product = products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const related = products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
  res.json({ product, related });
});

// POST /api/products (admin)
router.post('/', authenticateToken, requireAdmin, (req, res) => {
  const products = readProducts();
  const newProduct = { id: uuidv4(), ...req.body, rating: 0, reviewCount: 0, createdAt: new Date().toISOString() };
  products.push(newProduct);
  writeProducts(products);
  res.status(201).json(newProduct);
});

// PUT /api/products/:id (admin)
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
  const products = readProducts();
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
  products[idx] = { ...products[idx], ...req.body, id: req.params.id };
  writeProducts(products);
  res.json(products[idx]);
});

// DELETE /api/products/:id (admin)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  let products = readProducts();
  products = products.filter(p => p.id !== req.params.id);
  writeProducts(products);
  res.json({ message: 'Product deleted.' });
});

module.exports = router;
