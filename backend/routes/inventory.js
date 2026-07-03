const express = require('express');
const router = express.Router();
const inventory = require('../models/inventory');

router.get('/low-stock', (req, res) => {
  try {
    const data = inventory.getLowStock(req.app.locals.db);
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch low stock items' });
  }
});

router.post('/adjust', (req, res) => {
  try {
    const { clinicId, productId, quantityChange, reason } = req.body;
    if (!clinicId || !productId || quantityChange == null) {
      return res.status(400).json({ error: 'clinicId, productId, and quantityChange are required' });
    }
    if (!Number.isInteger(quantityChange) || quantityChange === 0) {
      return res.status(400).json({ error: 'quantityChange must be a non-zero integer' });
    }
    const data = inventory.adjust(req.app.locals.db, { clinicId, productId, quantityChange, reason });
    res.json({ data });
  } catch (err) {
    if (err.message === 'Adjustment would result in negative stock') {
      return res.status(400).json({ error: err.message });
    }
    if (err.message === 'Inventory item not found for this clinic/product') {
      return res.status(404).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to adjust inventory' });
  }
});

module.exports = router;
