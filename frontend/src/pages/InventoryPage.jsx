import { useState, useEffect, useMemo } from 'react';
import { Search, SlidersHorizontal, TrendingDown, Plus, Minus } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { StockBadge } from '../components/ui/Badge';
import { useToast } from '../context/ToastContext';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function InventoryPage() {
  const { addToast } = useToast();
  const [clinics, setClinics] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedClinic, setSelectedClinic] = useState('');
  const [search, setSearch] = useState('');
  const [filterLowStock, setFilterLowStock] = useState(false);
  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ quantityChange: '', reason: '' });
  const [adjustDir, setAdjustDir] = useState(1);
  const [adjusting, setAdjusting] = useState(false);

  const loadClinics = () => {
    api.get('/clinics').then(r => setClinics(r.data)).catch(() => {});
  };

  const loadInventory = (clinicId) => {
    if (!clinicId) return;
    setLoading(true);
    api.get(`/clinics/${clinicId}/inventory`)
      .then(r => { setInventory(r.data); setError(null); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get('/clinics')
      .then(r => {
        setClinics(r.data);
        if (r.data.length > 0) {
          setSelectedClinic(String(r.data[0].id));
          return api.get(`/clinics/${r.data[0].id}/inventory`);
        }
      })
      .then(r => r && setInventory(r.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedClinic) loadInventory(selectedClinic);
  }, [selectedClinic]);

  const filtered = useMemo(() => {
    return inventory.filter(item => {
      const matchesSearch = !search ||
        item.productName.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase());
      const matchesLow = !filterLowStock || item.quantity <= item.reorderPoint;
      return matchesSearch && matchesLow;
    });
  }, [inventory, search, filterLowStock]);

  const openAdjust = (item) => {
    setAdjustItem(item);
    setAdjustForm({ quantityChange: '', reason: '' });
    setAdjustDir(1);
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    const qty = parseInt(adjustForm.quantityChange, 10);
    if (!qty || qty <= 0) return;
    setAdjusting(true);
    try {
      await api.post('/inventory/adjust', {
        clinicId: parseInt(selectedClinic),
        productId: adjustItem.productId,
        quantityChange: adjustDir * qty,
        reason: adjustForm.reason || null,
      });
      addToast(`Stock updated for ${adjustItem.productName}`, 'success');
      setAdjustItem(null);
      loadInventory(selectedClinic);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAdjusting(false);
    }
  };

  const lowStockCount = inventory.filter(i => i.quantity <= i.reorderPoint).length;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
          <p className="text-sm text-gray-500 mt-1">Track stock levels across your clinics</p>
        </div>
        {lowStockCount > 0 && (
          <div className="flex items-center gap-2 bg-red-50 text-red-700 px-3 py-2 rounded-lg text-sm font-medium shrink-0">
            <TrendingDown className="w-4 h-4" />
            {lowStockCount} low stock
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="card card-body">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <select
              value={selectedClinic}
              onChange={e => setSelectedClinic(e.target.value)}
              className="input-field"
            >
              {clinics.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by product, SKU, category..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
          <button
            onClick={() => setFilterLowStock(!filterLowStock)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors shrink-0 ${
              filterLowStock
                ? 'bg-red-50 border-red-300 text-red-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Low Stock Only
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingPage />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadInventory(selectedClinic)} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No inventory items"
          message={search || filterLowStock ? 'No items match your filters.' : 'No inventory found for this clinic.'}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Product</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">SKU</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Supplier</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Qty</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Reorder</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Par</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Unit Cost</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Updated</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((item, i) => (
                  <tr key={item.id} className={`hover:bg-gray-50 transition-colors ${i % 2 === 0 ? '' : 'bg-gray-50/40'}`}>
                    <td className="px-4 py-3 font-medium text-gray-900">{item.productName}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{item.sku}</td>
                    <td className="px-4 py-3 text-gray-600">{item.category}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{item.supplier}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{item.quantity}</td>
                    <td className="px-4 py-3 text-right text-gray-500">{item.reorderPoint}</td>
                    <td className="px-4 py-3 text-right text-gray-500">{item.parLevel}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{fmt(item.unitCost)}</td>
                    <td className="px-4 py-3">
                      <StockBadge quantity={item.quantity} reorderPoint={item.reorderPoint} parLevel={item.parLevel} />
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{fmtDate(item.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => openAdjust(item)}
                        className="text-xs text-primary-600 hover:text-primary-700 font-medium whitespace-nowrap transition-colors"
                      >
                        Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
            Showing {filtered.length} of {inventory.length} items
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      <Modal isOpen={!!adjustItem} onClose={() => setAdjustItem(null)} title="Adjust Stock">
        {adjustItem && (
          <form onSubmit={handleAdjust} className="p-6 space-y-5">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="font-semibold text-gray-900">{adjustItem.productName}</p>
              <p className="text-xs text-gray-500 mt-1">{adjustItem.sku} · Current stock: <strong>{adjustItem.quantity}</strong></p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Adjustment Direction</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setAdjustDir(1)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    adjustDir === 1 ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Plus className="w-4 h-4" /> Add Stock
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustDir(-1)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    adjustDir === -1 ? 'bg-red-50 border-red-300 text-red-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Minus className="w-4 h-4" /> Remove Stock
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Quantity</label>
              <input
                type="number"
                min="1"
                value={adjustForm.quantityChange}
                onChange={e => setAdjustForm(f => ({ ...f, quantityChange: e.target.value }))}
                placeholder="Enter quantity"
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Reason <span className="text-gray-400 font-normal">(optional)</span></label>
              <input
                type="text"
                value={adjustForm.reason}
                onChange={e => setAdjustForm(f => ({ ...f, reason: e.target.value }))}
                placeholder="e.g. Received delivery, Used in procedure..."
                className="input-field"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setAdjustItem(null)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button type="submit" disabled={adjusting || !adjustForm.quantityChange} className="btn-primary flex-1">
                {adjusting ? 'Saving...' : 'Save Adjustment'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
