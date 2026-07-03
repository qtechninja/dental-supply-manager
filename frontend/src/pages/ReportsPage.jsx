import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Package, Building2, DollarSign } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import StatCard from '../components/ui/StatCard';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function fmtMonth(m) {
  if (!m) return '';
  const [year, month] = m.split('-');
  return new Date(year, month - 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function BarChart({ data, labelKey, valueKey, formatValue, color = 'bg-primary-500' }) {
  if (!data || data.length === 0) return <p className="text-sm text-gray-400 py-4">No data available</p>;
  const max = Math.max(...data.map(d => d[valueKey]), 1);

  return (
    <div className="space-y-3">
      {data.map((item, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="w-36 text-xs text-gray-600 text-right truncate shrink-0" title={item[labelKey]}>
            {item[labelKey]}
          </div>
          <div className="flex-1 h-7 bg-gray-100 rounded-md relative overflow-hidden">
            <div
              className={`h-full ${color} rounded-md transition-all duration-700`}
              style={{ width: `${Math.max((item[valueKey] / max) * 100, 2)}%` }}
            />
            <span className="absolute inset-0 flex items-center pl-2.5 text-xs font-medium text-gray-700">
              {formatValue ? formatValue(item[valueKey]) : item[valueKey]}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api.get('/reports/usage')
      .then(r => setData(r.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { usageByCategory, usageByClinic, monthlyOrders, topProducts, summary } = data;

  const totalOrders = monthlyOrders.reduce((s, m) => s + m.orderCount, 0);
  const totalSpent = monthlyOrders.reduce((s, m) => s + m.totalCost, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500 mt-1">Usage trends and inventory analytics</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Orders" value={totalOrders} icon={BarChart3} color="primary" />
        <StatCard label="Total Spent" value={fmt(totalSpent)} icon={DollarSign} color="success" />
        <StatCard label="Low Stock Items" value={summary.lowStockCount} icon={TrendingUp} color={summary.lowStockCount > 0 ? 'danger' : 'success'} />
        <StatCard label="Inventory Value" value={fmt(summary.totalInventoryValue)} icon={Package} color="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Usage by Category */}
        <div className="card card-body">
          <h2 className="text-base font-semibold text-gray-900 mb-1">Orders by Category</h2>
          <p className="text-xs text-gray-500 mb-5">Total units ordered per product category</p>
          <BarChart
            data={usageByCategory}
            labelKey="category"
            valueKey="totalQuantity"
            color="bg-primary-500"
          />
        </div>

        {/* Usage by Clinic */}
        <div className="card card-body">
          <h2 className="text-base font-semibold text-gray-900 mb-1">Spend by Clinic</h2>
          <p className="text-xs text-gray-500 mb-5">Total purchase order value per clinic</p>
          <BarChart
            data={usageByClinic}
            labelKey="clinicName"
            valueKey="totalSpent"
            formatValue={fmt}
            color="bg-emerald-500"
          />
        </div>

        {/* Monthly Trends */}
        <div className="card card-body">
          <h2 className="text-base font-semibold text-gray-900 mb-1">Monthly Order Volume</h2>
          <p className="text-xs text-gray-500 mb-5">Number of purchase orders placed each month</p>
          <BarChart
            data={monthlyOrders.map(m => ({ ...m, label: fmtMonth(m.month) }))}
            labelKey="label"
            valueKey="orderCount"
            color="bg-violet-500"
          />
        </div>

        {/* Top Products */}
        <div className="card card-body">
          <h2 className="text-base font-semibold text-gray-900 mb-1">Top Products by Volume</h2>
          <p className="text-xs text-gray-500 mb-5">Most frequently ordered products</p>
          <BarChart
            data={topProducts}
            labelKey="name"
            valueKey="totalQuantity"
            color="bg-amber-500"
          />
        </div>
      </div>

      {/* Top Products Table */}
      <div className="card overflow-hidden">
        <div className="px-6 pt-5 pb-3 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Product Order Summary</h2>
          <p className="text-xs text-gray-500 mt-0.5">All products ranked by total spend</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">#</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Product</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Supplier</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Units Ordered</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {topProducts.map((p, i) => (
                <tr key={i} className={`hover:bg-gray-50 transition-colors ${i % 2 === 0 ? '' : 'bg-gray-50/40'}`}>
                  <td className="px-4 py-3 text-gray-400 font-medium text-xs">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                  <td className="px-4 py-3 text-gray-500">{p.category}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{p.supplier}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">{p.totalQuantity}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">{fmt(p.totalCost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
