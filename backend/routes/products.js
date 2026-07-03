const express = require('express');
const router = express.Router();
const products = require('../models/products');

router.get('/', (req, res) => {
  try {
    const data = products.getAll(req.app.locals.db);
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const data = products.getById(req.app.locals.db, req.params.id);
    if (!data) return res.status(404).json({ error: 'Product not found' });
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

router.post('/', (req, res) => {
  try {
    const { name, sku, category, supplier, unitCost, parLevel } = req.body;
    if (!name || !sku || !category || !supplier || unitCost == null || parLevel == null) {
      return res.status(400).json({ error: 'All fields are required: name, sku, category, supplier, unitCost, parLevel' });
    }
    if (typeof unitCost !== 'number' || unitCost < 0) {
      return res.status(400).json({ error: 'unitCost must be a non-negative number' });
    }
    if (!Number.isInteger(parLevel) || parLevel < 1) {
      return res.status(400).json({ error: 'parLevel must be a positive integer' });
    }
    const data = products.create(req.app.locals.db, { name, sku, category, supplier, unitCost, parLevel });
    res.status(201).json({ data });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'SKU already exists' });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { name, sku, category, supplier, unitCost, parLevel } = req.body;
    if (!name || !sku || !category || !supplier || unitCost == null || parLevel == null) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const existing = products.getById(req.app.locals.db, req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    const data = products.update(req.app.locals.db, req.params.id, { name, sku, category, supplier, unitCost, parLevel });
    res.json({ data });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'SKU already exists' });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const existing = products.getById(req.app.locals.db, req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    products.remove(req.app.locals.db, req.params.id);
    res.json({ data: { deleted: true } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
