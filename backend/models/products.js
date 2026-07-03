function getAll(db) {
  return db.prepare('SELECT * FROM products ORDER BY category ASC, name ASC').all();
}

function getById(db, id) {
  return db.prepare('SELECT * FROM products WHERE id = ?').get(id);
}

function create(db, { name, sku, category, supplier, unitCost, parLevel }) {
  const result = db.prepare(
    'INSERT INTO products (name, sku, category, supplier, unitCost, parLevel) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, sku, category, supplier, unitCost, parLevel);
  return getById(db, result.lastInsertRowid);
}

function update(db, id, { name, sku, category, supplier, unitCost, parLevel }) {
  db.prepare(`
    UPDATE products SET name = ?, sku = ?, category = ?, supplier = ?, unitCost = ?, parLevel = ?
    WHERE id = ?
  `).run(name, sku, category, supplier, unitCost, parLevel, id);
  return getById(db, id);
}

function remove(db, id) {
  return db.prepare('DELETE FROM products WHERE id = ?').run(id);
}

module.exports = { getAll, getById, create, update, remove };
