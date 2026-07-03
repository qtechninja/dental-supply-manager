function getLowStock(db) {
  return db.prepare(`
    SELECT ii.id, ii.clinicId, ii.productId, ii.quantity, ii.reorderPoint, ii.updatedAt,
           p.name as productName, p.sku, p.category, p.supplier, p.unitCost, p.parLevel,
           c.name as clinicName
    FROM inventory_items ii
    JOIN products p ON p.id = ii.productId
    JOIN clinics c ON c.id = ii.clinicId
    WHERE ii.quantity <= ii.reorderPoint
    ORDER BY (CAST(ii.quantity AS REAL) / ii.reorderPoint) ASC
  `).all();
}

function adjust(db, { clinicId, productId, quantityChange, reason }) {
  const item = db.prepare(
    'SELECT * FROM inventory_items WHERE clinicId = ? AND productId = ?'
  ).get(clinicId, productId);

  if (!item) throw new Error('Inventory item not found for this clinic/product');

  const newQty = item.quantity + quantityChange;
  if (newQty < 0) throw new Error('Adjustment would result in negative stock');

  db.prepare(`
    UPDATE inventory_items SET quantity = ?, updatedAt = datetime('now')
    WHERE clinicId = ? AND productId = ?
  `).run(newQty, clinicId, productId);

  db.prepare(`
    INSERT INTO inventory_adjustments (clinicId, productId, quantityChange, reason)
    VALUES (?, ?, ?, ?)
  `).run(clinicId, productId, quantityChange, reason || null);

  return db.prepare(`
    SELECT ii.*, p.name as productName, p.sku, c.name as clinicName
    FROM inventory_items ii
    JOIN products p ON p.id = ii.productId
    JOIN clinics c ON c.id = ii.clinicId
    WHERE ii.clinicId = ? AND ii.productId = ?
  `).get(clinicId, productId);
}

function upsert(db, { clinicId, productId, quantity, reorderPoint }) {
  db.prepare(`
    INSERT INTO inventory_items (clinicId, productId, quantity, reorderPoint)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(clinicId, productId) DO UPDATE SET
      quantity = excluded.quantity,
      reorderPoint = excluded.reorderPoint,
      updatedAt = datetime('now')
  `).run(clinicId, productId, quantity, reorderPoint);
}

module.exports = { getLowStock, adjust, upsert };
