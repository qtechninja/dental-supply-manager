const express = require('express');
const router = express.Router();
const orders = require('../models/orders');

const VALID_STATUSES = ['pending', 'approved', 'received', 'cancelled'];

router.get('/', (req, res) => {
  try {
    const { status } = req.query;
    const data = orders.getAll(req.app.locals.db, { status });
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const data = orders.getById(req.app.locals.db, req.params.id);
    if (!data) return res.status(404).json({ error: 'Order not found' });
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

router.post('/', (req, res) => {
  try {
    const { clinicId, notes, lines } = req.body;
    if (!clinicId) return res.status(400).json({ error: 'clinicId is required' });
    if (!lines || !Array.isArray(lines) || lines.length === 0) {
      return res.status(400).json({ error: 'At least one order line is required' });
    }
    for (const line of lines) {
      if (!line.productId || !line.quantity || !line.unitCost) {
        return res.status(400).json({ error: 'Each line must have productId, quantity, and unitCost' });
      }
      if (!Number.isInteger(line.quantity) || line.quantity < 1) {
        return res.status(400).json({ error: 'Line quantity must be a positive integer' });
      }
    }
    const data = orders.create(req.app.locals.db, { clinicId, notes, lines });
    res.status(201).json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

router.put('/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
    }
    const existing = orders.getById(req.app.locals.db, req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found' });
    const data = orders.updateStatus(req.app.locals.db, req.params.id, status);
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

module.exports = router;
