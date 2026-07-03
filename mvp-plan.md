# MVP Plan: Dental Supply Manager

## Description
A multi-clinic dental supply tracking app with inventory management, low-stock alerts, and automated reorder workflows.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Multi-clinic inventory dashboard — view stock levels across all clinic locations in one place
2. Low-stock alerts — automatic flagging when items fall below reorder threshold
3. One-click reorder — generate purchase orders for suppliers with quantity suggestions
4. Real-time usage reporting — charts showing consumption trends per clinic and product category
5. Product catalog — manage dental supply items with SKU, supplier, unit cost, and par levels

## Pages
- Dashboard
- Inventory
- Clinics
- Orders
- Reports

## API Endpoints
- GET /api/clinics
- GET /api/clinics/:id/inventory
- GET /api/products
- POST /api/products
- PUT /api/products/:id
- GET /api/inventory/low-stock
- POST /api/inventory/adjust
- GET /api/orders
- POST /api/orders
- PUT /api/orders/:id/status
- GET /api/reports/usage

## Data Models
### Clinic
Fields: id, name, address, phone, createdAt

### Product
Fields: id, name, sku, category, supplier, unitCost, parLevel, createdAt

### InventoryItem
Fields: id, clinicId, productId, quantity, reorderPoint, updatedAt

### Order
Fields: id, clinicId, status, totalCost, notes, createdAt

### OrderLine
Fields: id, orderId, productId, quantity, unitCost
