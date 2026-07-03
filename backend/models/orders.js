function getAll(db, { status } = {}) {
  const where = status ? 'WHERE o.status = ?' : '';
  const params = status ? [status] : [];
  return db.prepare(`
    SELECT o.*, c.name as clinicName
    FROM orders o
    JOIN clinics c ON c.id = o.clinicId
    ${where}
    ORDER BY o.createdAt DESC
  `).all(...params);
}

function getById(db, id) {
  const order = db.prepare(`
    SELECT o.*, c.name as clinicName
    FROM orders o
    JOIN clinics c ON c.id = o.clinicId
    WHERE o.id = ?
  `).get(id);

  if (!order) return null;

  order.lines = db.prepare(`
    SELECT ol.*, p.name as productName, p.sku, p.category
    FROM order_lines ol
    JOIN products p ON p.id = ol.productId
    WHERE ol.orderId = ?
  `).all(id);

  return order;
}

function create(db, { clinicId, notes, lines }) {
  const totalCost = lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0);

  const result = db.prepare(
    'INSERT INTO orders (clinicId, status, totalCost, notes) VALUES (?, ?, ?, ?)'
  ).run(clinicId, 'pending', totalCost, notes || null);

  const orderId = result.lastInsertRowid;
  const insertLine = db.prepare(
    'INSERT INTO order_lines (orderId, productId, quantity, unitCost) VALUES (?, ?, ?, ?)'
  );
  for (const line of lines) {
    insertLine.run(orderId, line.productId, line.quantity, line.unitCost);
  }

  return getById(db, orderId);
}

function updateStatus(db, id, status) {
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  return getById(db, id);
}

module.exports = { getAll, getById, create, updateStatus };
