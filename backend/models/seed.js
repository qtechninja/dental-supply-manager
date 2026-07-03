function seed(db) {
  const clinicCount = db.prepare('SELECT COUNT(*) as cnt FROM clinics').get();
  if (clinicCount.cnt > 0) return;

  const clinics = [
    { name: 'Downtown Dental Center', address: '123 Main St, New York, NY 10001', phone: '(212) 555-0100' },
    { name: 'Westside Family Dentistry', address: '456 Oak Ave, Los Angeles, CA 90001', phone: '(310) 555-0200' },
    { name: 'Northgate Dental Associates', address: '789 Pine Rd, Chicago, IL 60601', phone: '(312) 555-0300' },
    { name: 'Riverside Orthodontics', address: '321 River Blvd, Houston, TX 77001', phone: '(713) 555-0400' },
    { name: 'Lakewood Dental Clinic', address: '654 Lake Dr, Phoenix, AZ 85001', phone: '(602) 555-0500' },
  ];

  const insertClinic = db.prepare('INSERT INTO clinics (name, address, phone) VALUES (?, ?, ?)');
  for (const c of clinics) insertClinic.run(c.name, c.address, c.phone);

  const products = [
    { name: 'Nitrile Exam Gloves (S)', sku: 'PPE-001', category: 'PPE', supplier: 'MedLine', unitCost: 8.50, parLevel: 20 },
    { name: 'Nitrile Exam Gloves (M)', sku: 'PPE-002', category: 'PPE', supplier: 'MedLine', unitCost: 8.50, parLevel: 30 },
    { name: 'N95 Respirator Masks', sku: 'PPE-003', category: 'PPE', supplier: '3M Medical', unitCost: 45.00, parLevel: 10 },
    { name: 'Composite Resin A2', sku: 'RES-001', category: 'Restorative', supplier: 'Dentsply Sirona', unitCost: 89.00, parLevel: 15 },
    { name: 'Glass Ionomer Cement', sku: 'RES-002', category: 'Restorative', supplier: 'GC America', unitCost: 62.00, parLevel: 10 },
    { name: 'Dental Bonding Agent', sku: 'RES-003', category: 'Restorative', supplier: 'Kerr Dental', unitCost: 74.50, parLevel: 12 },
    { name: 'Alginate Impression Material', sku: 'IMP-001', category: 'Impression', supplier: 'Dentsply Sirona', unitCost: 28.00, parLevel: 20 },
    { name: 'Polyvinyl Siloxane Medium Body', sku: 'IMP-002', category: 'Impression', supplier: '3M Medical', unitCost: 95.00, parLevel: 8 },
    { name: 'Autoclave Pouches 3.5x5.25', sku: 'STR-001', category: 'Sterilization', supplier: 'Crosstex', unitCost: 22.00, parLevel: 25 },
    { name: 'Chemical Indicator Strips', sku: 'STR-002', category: 'Sterilization', supplier: 'Propper Mfg', unitCost: 18.50, parLevel: 20 },
    { name: 'Enzymatic Cleaner Spray', sku: 'STR-003', category: 'Sterilization', supplier: 'Mopec', unitCost: 31.00, parLevel: 15 },
    { name: 'Dental Explorer Set', sku: 'INS-001', category: 'Instruments', supplier: 'Hu-Friedy', unitCost: 145.00, parLevel: 8 },
    { name: 'Saliva Ejectors (100pk)', sku: 'INS-002', category: 'Instruments', supplier: 'Dentsply Sirona', unitCost: 15.00, parLevel: 20 },
    { name: 'Disposable Prophy Angles (144pk)', sku: 'INS-003', category: 'Instruments', supplier: 'Young Dental', unitCost: 38.00, parLevel: 12 },
    { name: 'Fluoride Varnish (200 units)', sku: 'PRV-001', category: 'Preventive', supplier: 'DENTSPLY', unitCost: 56.00, parLevel: 10 },
  ];

  const insertProduct = db.prepare(
    'INSERT INTO products (name, sku, category, supplier, unitCost, parLevel) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const p of products) insertProduct.run(p.name, p.sku, p.category, p.supplier, p.unitCost, p.parLevel);

  // Inventory: 5 clinics x 15 products. Mix of healthy, low, and critical stock.
  const inventoryData = [
    // clinicId, productId, quantity, reorderPoint
    // Downtown Dental Center (clinic 1)
    [1, 1, 18, 5], [1, 2, 4, 8],  // gloves S healthy, M low
    [1, 3, 6, 3],  [1, 4, 12, 4],
    [1, 5, 2, 3],  // glass ionomer low
    [1, 6, 9, 3],  [1, 7, 15, 6],
    [1, 8, 3, 2],  [1, 9, 20, 7],
    [1, 10, 5, 5], // indicator strips at reorder
    [1, 11, 14, 4], [1, 12, 6, 2],
    [1, 13, 18, 6], [1, 14, 8, 3],
    [1, 15, 7, 3],

    // Westside Family Dentistry (clinic 2)
    [2, 1, 25, 5], [2, 2, 28, 8],
    [2, 3, 2, 3],  // N95 critical
    [2, 4, 3, 4],  // composite resin low
    [2, 5, 8, 3],  [2, 6, 11, 3],
    [2, 7, 4, 6],  // alginate low
    [2, 8, 7, 2],  [2, 9, 22, 7],
    [2, 10, 16, 5], [2, 11, 10, 4],
    [2, 12, 7, 2], [2, 13, 14, 6],
    [2, 14, 11, 3], [2, 15, 9, 3],

    // Northgate Dental Associates (clinic 3)
    [3, 1, 16, 5], [3, 2, 22, 8],
    [3, 3, 8, 3],  [3, 4, 6, 4],
    [3, 5, 9, 3],  [3, 6, 2, 3],  // bonding agent low
    [3, 7, 18, 6], [3, 8, 5, 2],
    [3, 9, 3, 7],  // autoclave pouches critical
    [3, 10, 13, 5], [3, 11, 8, 4],
    [3, 12, 6, 2], [3, 13, 3, 6],  // saliva ejectors low
    [3, 14, 9, 3], [3, 15, 4, 3],

    // Riverside Orthodontics (clinic 4)
    [4, 1, 30, 5], [4, 2, 35, 8],
    [4, 3, 12, 3], [4, 4, 14, 4],
    [4, 5, 11, 3], [4, 6, 8, 3],
    [4, 7, 16, 6], [4, 8, 6, 2],
    [4, 9, 28, 7], [4, 10, 18, 5],
    [4, 11, 2, 4],  // enzymatic cleaner low
    [4, 12, 7, 2], [4, 13, 22, 6],
    [4, 14, 10, 3], [4, 15, 8, 3],

    // Lakewood Dental Clinic (clinic 5)
    [5, 1, 12, 5], [5, 2, 3, 8],  // gloves M low
    [5, 3, 4, 3],  [5, 4, 10, 4],
    [5, 5, 6, 3],  [5, 6, 7, 3],
    [5, 7, 1, 6],  // alginate critical
    [5, 8, 4, 2],  [5, 9, 19, 7],
    [5, 10, 15, 5], [5, 11, 9, 4],
    [5, 12, 5, 2], [5, 13, 16, 6],
    [5, 14, 2, 3],  // prophy angles low
    [5, 15, 8, 3],
  ];

  const insertInv = db.prepare(
    'INSERT INTO inventory_items (clinicId, productId, quantity, reorderPoint) VALUES (?, ?, ?, ?)'
  );
  for (const [clinicId, productId, quantity, reorderPoint] of inventoryData) {
    insertInv.run(clinicId, productId, quantity, reorderPoint);
  }

  // Orders with dates spanning 4 months
  const now = new Date();
  const monthsAgo = (n) => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - n);
    return d.toISOString().replace('T', ' ').split('.')[0];
  };

  const orders = [
    { clinicId: 1, status: 'received', totalCost: 487.50, notes: 'Monthly PPE restock', createdAt: monthsAgo(3) },
    { clinicId: 2, status: 'received', totalCost: 312.00, notes: 'Restorative materials order', createdAt: monthsAgo(3) },
    { clinicId: 3, status: 'received', totalCost: 625.00, notes: 'Q2 sterilization supplies', createdAt: monthsAgo(2) },
    { clinicId: 4, status: 'received', totalCost: 890.00, notes: 'Full inventory restock', createdAt: monthsAgo(2) },
    { clinicId: 5, status: 'received', totalCost: 278.50, notes: 'Impression material reorder', createdAt: monthsAgo(2) },
    { clinicId: 1, status: 'received', totalCost: 445.00, notes: 'Instruments & instruments', createdAt: monthsAgo(1) },
    { clinicId: 2, status: 'approved', totalCost: 563.00, notes: 'PPE bulk order', createdAt: monthsAgo(1) },
    { clinicId: 3, status: 'pending', totalCost: 334.50, notes: 'Low-stock reorder', createdAt: monthsAgo(0) },
    { clinicId: 4, status: 'pending', totalCost: 218.00, notes: 'Composite resin & bonding', createdAt: monthsAgo(0) },
    { clinicId: 5, status: 'approved', totalCost: 476.00, notes: 'Sterilization supplies', createdAt: monthsAgo(0) },
  ];

  const insertOrder = db.prepare(
    'INSERT INTO orders (clinicId, status, totalCost, notes, createdAt) VALUES (?, ?, ?, ?, ?)'
  );
  const orderIds = [];
  for (const o of orders) {
    const result = insertOrder.run(o.clinicId, o.status, o.totalCost, o.notes, o.createdAt);
    orderIds.push(result.lastInsertRowid);
  }

  const orderLines = [
    // Order 1
    [orderIds[0], 1, 10, 8.50], [orderIds[0], 2, 15, 8.50], [orderIds[0], 3, 5, 45.00],
    // Order 2
    [orderIds[1], 4, 8, 89.00], [orderIds[1], 5, 5, 62.00],
    // Order 3
    [orderIds[2], 9, 20, 22.00], [orderIds[2], 10, 15, 18.50], [orderIds[2], 11, 8, 31.00],
    // Order 4
    [orderIds[3], 1, 20, 8.50], [orderIds[3], 4, 10, 89.00], [orderIds[3], 8, 4, 95.00],
    // Order 5
    [orderIds[4], 7, 10, 28.00], [orderIds[4], 8, 3, 95.00],
    // Order 6
    [orderIds[5], 12, 4, 145.00], [orderIds[5], 13, 10, 15.00],
    // Order 7
    [orderIds[6], 1, 30, 8.50], [orderIds[6], 2, 30, 8.50], [orderIds[6], 3, 8, 45.00],
    // Order 8
    [orderIds[7], 6, 6, 74.50], [orderIds[7], 5, 4, 62.00],
    // Order 9
    [orderIds[8], 4, 6, 89.00], [orderIds[8], 6, 4, 74.50],
    // Order 10
    [orderIds[9], 9, 12, 22.00], [orderIds[9], 10, 10, 18.50], [orderIds[9], 11, 6, 31.00],
  ];

  const insertLine = db.prepare(
    'INSERT INTO order_lines (orderId, productId, quantity, unitCost) VALUES (?, ?, ?, ?)'
  );
  for (const [orderId, productId, quantity, unitCost] of orderLines) {
    insertLine.run(orderId, productId, quantity, unitCost);
  }

  console.log('[seed] Database seeded with clinics, products, inventory, and orders.');
}

module.exports = { seed };
