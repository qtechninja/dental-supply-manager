const express = require('express');
const router = express.Router();
const clinics = require('../models/clinics');

router.get('/', (req, res) => {
  try {
    const data = clinics.getAll(req.app.locals.db);
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch clinics' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const clinic = clinics.getById(req.app.locals.db, req.params.id);
    if (!clinic) return res.status(404).json({ error: 'Clinic not found' });
    res.json({ data: clinic });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch clinic' });
  }
});

router.get('/:id/inventory', (req, res) => {
  try {
    const clinic = clinics.getById(req.app.locals.db, req.params.id);
    if (!clinic) return res.status(404).json({ error: 'Clinic not found' });
    const data = clinics.getInventory(req.app.locals.db, req.params.id);
    res.json({ data, clinic });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
});

router.post('/', (req, res) => {
  try {
    const { name, address, phone } = req.body;
    if (!name || !address || !phone) {
      return res.status(400).json({ error: 'name, address, and phone are required' });
    }
    const data = clinics.create(req.app.locals.db, { name, address, phone });
    res.status(201).json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create clinic' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { name, address, phone } = req.body;
    if (!name || !address || !phone) {
      return res.status(400).json({ error: 'name, address, and phone are required' });
    }
    const clinic = clinics.getById(req.app.locals.db, req.params.id);
    if (!clinic) return res.status(404).json({ error: 'Clinic not found' });
    const data = clinics.update(req.app.locals.db, req.params.id, { name, address, phone });
    res.json({ data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update clinic' });
  }
});

module.exports = router;
