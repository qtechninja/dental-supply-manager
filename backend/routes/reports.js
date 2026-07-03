const express = require('express');
const router = express.Router();

router.get('/usage', (req, res) => {
  try {
    const db = req.app.locals.db;

    const usageByCategory = db.prepare(`
      SELECT p.category, SUM(ol.quantity) as totalQuantity, SUM(ol.quantity * ol.unitCost) as totalCost
      FROM order_lines ol
      JOIN products p ON p.id = ol.productId
      JOIN orders o ON o.id = ol.orderId
      WHERE o.status != 'cancelled'
      GROUP BY p.category
      ORDER BY totalQuantity DESC
    `).all();

    const usageByClinic = db.prepare(`
      SELECT c.name as clinicName, COUNT(o.id) as orderCount, SUM(o.totalCost) as totalSpent
      FROM orders o
      JOIN clinics c ON c.id = o.clinicId
      WHERE o.status != 'cancelled'
      GROUP BY o.clinicId
      ORDER BY totalSpent DESC
    `).all();

    const monthlyOrders = db.prepare(`
      SELECT strftime('%Y-%m', o.createdAt) as month,
             COUNT(o.id) as orderCount,
             SUM(o.totalCost) as totalCost
      FROM orders o
      WHERE o.status != 'cancelled'
      GROUP BY month
      ORDER BY month ASC
      LIMIT 12
    `).all();

    const topProducts = db.prepare(`
      SELECT p.name, p.category, p.supplier, SUM(ol.quantity) as totalQuantity, SUM(ol.quantity * ol.unitCost) as totalCost
      FROM order_lines ol
      JOIN products p ON p.id = ol.productId
      JOIN orders o ON o.id = ol.orderId
      WHERE o.status != 'cancelled'
      GROUP BY ol.productId
      ORDER BY totalQuantity DESC
      LIMIT 10
    `).all();

    const lowStockCount = db.prepare(`
      SELECT COUNT(*) as cnt FROM inventory_items WHERE quantity <= reorderPoint
    `).get();

    const totalInventoryValue = db.prepare(`
      SELECT SUM(ii.quantity * p.unitCost) as totalValue
      FROM inventory_items ii
      JOIN products p ON p.id = ii.productId
    `).get();

    res.json({
      data: {
        usageByCategory,
        usageByClinic,
        monthlyOrders,
        topProducts,
        summary: {
          lowStockCount: lowStockCount.cnt,
          totalInventoryValue: totalInventoryValue.totalValue || 0,
        },
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch usage report' });
  }
});

module.exports = router;
