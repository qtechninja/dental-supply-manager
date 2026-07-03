function getAll(db) {
  return db.prepare('SELECT * FROM clinics ORDER BY name ASC').all();
}

function getById(db, id) {
  return db.prepare('SELECT * FROM clinics WHERE id = ?').get(id);
}

function getInventory(db, clinicId) {
  return db.prepare(`
    SELECT ii.id, ii.clinicId, ii.productId, ii.quantity, ii.reorderPoint, ii.updatedAt,
           p.name as productName, p.sku, p.category, p.supplier, p.unitCost, p.parLevel
    FROM inventory_items ii
    JOIN products p ON p.id = ii.productId
    WHERE ii.clinicId = ?
    ORDER BY p.category ASC, p.name ASC
  `).all(clinicId);
}

function create(db, { name, address, phone }) {
  const result = db.prepare(
    'INSERT INTO clinics (name, address, phone) VALUES (?, ?, ?)'
  ).run(name, address, phone);
  return getById(db, result.lastInsertRowid);
}

function update(db, id, { name, address, phone }) {
  db.prepare(
    'UPDATE clinics SET name = ?, address = ?, phone = ? WHERE id = ?'
  ).run(name, address, phone, id);
  return getById(db, id);
}

function remove(db, id) {
  return db.prepare('DELETE FROM clinics WHERE id = ?').run(id);
}

module.exports = { getAll, getById, getInventory, create, update, remove };
