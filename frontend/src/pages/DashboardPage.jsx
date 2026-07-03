import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Package, AlertTriangle, ShoppingCart, ChevronRight, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import StatCard from '../components/ui/StatCard';
import { StatusBadge, StockBadge } from '../components/ui/Badge';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.get('/clinics'),
      api.get('/products'),
      api.get('/inventory/low-stock'),
      api.get('/orders'),
    ])
      .then(([clinics, products, lowStock, orders]) => {
        setData({ clinics: clinics.data, products: products.data, lowStock: lowStock.data, orders: orders.data });
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { clinics, products, lowStock, orders } = data;
  const pendingOrders = orders.filter(o => o.status === 'pending');
  const recentLowStock = lowStock.slice(0, 5);
  const recentOrders = orders.slice(0, 6);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Overview of your dental supply operations</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Clinics" value={clinics.length} icon={Building2} color="primary" />
        <StatCard label="Total Products" value={products.length} icon={Package} color="success" />
        <StatCard
          label="Low Stock Alerts"
          value={lowStock.length}
          icon={AlertTriangle}
          color={lowStock.length > 0 ? 'danger' : 'success'}
          trend={lowStock.length > 0 ? 'Needs attention' : 'All stocked'}
        />
        <StatCard
          label="Pending Orders"
          value={pendingOrders.length}
          icon={ShoppingCart}
          color="warning"
          trend={pendingOrders.length > 0 ? 'Awaiting approval' : 'None pending'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alerts */}
        <div className="card">
          <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <h2 className="text-base font-semibold text-gray-900">Low Stock Alerts</h2>
              {lowStock.length > 0 && (
                <span className="badge badge-danger">{lowStock.length}</span>
              )}
            </div>
            <Link to="/inventory" className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
              View all <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          {recentLowStock.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-gray-500">All items are well stocked</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentLowStock.map(item => (
                <div key={item.id} className="px-6 py-3.5 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{item.productName}</p>
                    <p className="text-xs text-gray-500 truncate">{item.clinicName} · {item.sku}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-gray-900">{item.quantity} / {item.reorderPoint}</p>
                    <StockBadge quantity={item.quantity} reorderPoint={item.reorderPoint} parLevel={item.parLevel} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="card">
          <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-primary-500" />
              <h2 className="text-base font-semibold text-gray-900">Recent Orders</h2>
            </div>
            <Link to="/orders" className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
              View all <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-gray-500">No orders yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentOrders.map(order => (
                <div key={order.id} className="px-6 py-3.5 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{order.clinicName}</p>
                    <p className="text-xs text-gray-500">{fmtDate(order.createdAt)}</p>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                    <p className="text-sm font-semibold text-gray-900">{fmt(order.totalCost)}</p>
                    <StatusBadge status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card card-body">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/inventory" className="btn-secondary gap-2">
            <Package className="w-4 h-4" />
            View Inventory
          </Link>
          <Link to="/orders" className="btn-primary gap-2">
            <ShoppingCart className="w-4 h-4" />
            Create Order
          </Link>
          <Link to="/clinics" className="btn-secondary gap-2">
            <Building2 className="w-4 h-4" />
            Manage Clinics
          </Link>
        </div>
      </div>
    </div>
  );
}
