import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/Badge';
import { useToast } from '../context/ToastContext';

const STATUS_FILTERS = ['all', 'pending', 'approved', 'received', 'cancelled'];

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function OrderRow({ order, onStatusChange, products }) {
  const [expanded, setExpanded] = useState(false);
  const [lines, setLines] = useState(null);
  const [updating, setUpdating] = useState(false);

  const toggleExpand = () => {
    if (!expanded && !lines) {
      api.get(`/orders/${order.id}`).then(r => setLines(r.data.lines)).catch(() => {});
    }
    setExpanded(v => !v);
  };

  const nextStatus = { pending: 'approved', approved: 'received' };
  const nextLabel = { pending: 'Approve', approved: 'Mark Received' };

  const handleStatusChange = async (status) => {
    setUpdating(true);
    try {
      await onStatusChange(order.id, status);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <>
      <tr className="hover:bg-gray-50 transition-colors">
        <td className="px-4 py-3.5 text-gray-500 font-mono text-xs">#{String(order.id).padStart(4, '0')}</td>
        <td className="px-4 py-3.5 font-medium text-gray-900">{order.clinicName}</td>
        <td className="px-4 py-3.5 text-gray-500 text-xs">{fmtDate(order.createdAt)}</td>
        <td className="px-4 py-3.5"><StatusBadge status={order.status} /></td>
        <td className="px-4 py-3.5 text-right font-semibold text-gray-900">{fmt(order.totalCost)}</td>
        <td className="px-4 py-3.5 text-gray-500 text-sm max-w-xs truncate">{order.notes || '—'}</td>
        <td className="px-4 py-3.5">
          <div className="flex items-center gap-2">
            {nextStatus[order.status] && (
              <button
                onClick={() => handleStatusChange(nextStatus[order.status])}
                disabled={updating}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {updating ? '...' : nextLabel[order.status]}
              </button>
            )}
            {order.status === 'pending' && (
              <button
                onClick={() => handleStatusChange('cancelled')}
                disabled={updating}
                className="text-xs font-medium text-red-500 hover:text-red-600 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
            )}
            <button
              onClick={toggleExpand}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              title="View line items"
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-gray-50">
          <td colSpan={7} className="px-4 pb-3 pt-0">
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mt-1">
              {!lines ? (
                <p className="text-xs text-gray-500 p-3">Loading...</p>
              ) : lines.length === 0 ? (
                <p className="text-xs text-gray-500 p-3">No line items</p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="text-left px-3 py-2 text-gray-500 font-medium">Product</th>
                      <th className="text-left px-3 py-2 text-gray-500 font-medium">SKU</th>
                      <th className="text-right px-3 py-2 text-gray-500 font-medium">Qty</th>
                      <th className="text-right px-3 py-2 text-gray-500 font-medium">Unit Cost</th>
                      <th className="text-right px-3 py-2 text-gray-500 font-medium">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {lines.map(line => (
                      <tr key={line.id}>
                        <td className="px-3 py-2 font-medium text-gray-800">{line.productName}</td>
                        <td className="px-3 py-2 text-gray-500 font-mono">{line.sku}</td>
                        <td className="px-3 py-2 text-right text-gray-700">{line.quantity}</td>
                        <td className="px-3 py-2 text-right text-gray-600">{fmt(line.unitCost)}</td>
                        <td className="px-3 py-2 text-right font-semibold text-gray-800">{fmt(line.quantity * line.unitCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function OrdersPage() {
  const { addToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ clinicId: '', notes: '', lines: [] });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get('/orders'),
      api.get('/clinics'),
      api.get('/products'),
    ])
      .then(([o, c, p]) => {
        setOrders(o.data);
        setClinics(c.data);
        setProducts(p.data);
        setForm(f => ({ ...f, clinicId: c.data[0]?.id || '' }));
        setError(null);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = useMemo(() => {
    return orders.filter(o => {
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const matchSearch = !search || o.clinicName.toLowerCase().includes(search.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, search]);

  const handleStatusChange = async (orderId, status) => {
    try {
      const res = await api.put(`/orders/${orderId}/status`, { status });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: res.data.status } : o));
      addToast(`Order ${status}`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const addLine = () => {
    if (products.length === 0) return;
    const p = products[0];
    setForm(f => ({
      ...f,
      lines: [...f.lines, { productId: p.id, quantity: 1, unitCost: p.unitCost }],
    }));
  };

  const updateLine = (i, field, value) => {
    setForm(f => {
      const lines = [...f.lines];
      lines[i] = { ...lines[i], [field]: value };
      if (field === 'productId') {
        const prod = products.find(p => p.id === parseInt(value));
        if (prod) lines[i].unitCost = prod.unitCost;
      }
      return { ...f, lines };
    });
  };

  const removeLine = (i) => {
    setForm(f => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) }));
  };

  const totalCost = form.lines.reduce((s, l) => s + (l.quantity || 0) * (l.unitCost || 0), 0);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.lines.length === 0) {
      addToast('Add at least one product to the order', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/orders', {
        clinicId: parseInt(form.clinicId),
        notes: form.notes || undefined,
        lines: form.lines.map(l => ({
          productId: parseInt(l.productId),
          quantity: parseInt(l.quantity),
          unitCost: parseFloat(l.unitCost),
        })),
      });
      addToast('Order created successfully', 'success');
      setShowCreate(false);
      setForm({ clinicId: clinics[0]?.id || '', notes: '', lines: [] });
      load();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500 mt-1">Purchase orders and restock requests</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          Create Order
        </button>
      </div>

      {/* Filters */}
      <div className="card card-body">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex gap-1.5 flex-wrap">
            {STATUS_FILTERS.map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${
                  statusFilter === s
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by clinic..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No orders found"
          message={statusFilter !== 'all' ? `No ${statusFilter} orders` : 'Create your first order to get started.'}
          action={{ label: 'Create Order', onClick: () => setShowCreate(true) }}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Order #</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Clinic</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Total</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Notes</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(order => (
                  <OrderRow key={order.id} order={order} onStatusChange={handleStatusChange} products={products} />
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
            {filtered.length} order{filtered.length !== 1 ? 's' : ''}
            {' · '}
            Total: <strong className="text-gray-700">{fmt(filtered.reduce((s, o) => s + o.totalCost, 0))}</strong>
          </div>
        </div>
      )}

      {/* Create Order Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Purchase Order" size="lg">
        <form onSubmit={handleCreate} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Clinic</label>
              <select
                value={form.clinicId}
                onChange={e => setForm(f => ({ ...f, clinicId: e.target.value }))}
                className="input-field"
                required
              >
                {clinics.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
              <input
                type="text"
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="e.g. Monthly restock order"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700">Order Lines</h3>
              <button type="button" onClick={addLine} className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>

            {form.lines.length === 0 ? (
              <div className="border-2 border-dashed border-gray-200 rounded-lg py-8 text-center">
                <p className="text-sm text-gray-400 mb-3">No products added yet</p>
                <button type="button" onClick={addLine} className="btn-secondary text-xs py-1.5">
                  Add First Product
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {form.lines.map((line, i) => (
                  <div key={i} className="flex gap-2 items-start bg-gray-50 rounded-lg p-3">
                    <div className="flex-1">
                      <select
                        value={line.productId}
                        onChange={e => updateLine(i, 'productId', e.target.value)}
                        className="input-field text-xs py-2"
                      >
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                        ))}
                      </select>
                    </div>
                    <div className="w-20">
                      <input
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={e => updateLine(i, 'quantity', parseInt(e.target.value) || 1)}
                        className="input-field text-xs py-2 text-center"
                        placeholder="Qty"
                      />
                    </div>
                    <div className="w-24">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={line.unitCost}
                        onChange={e => updateLine(i, 'unitCost', parseFloat(e.target.value) || 0)}
                        className="input-field text-xs py-2"
                        placeholder="Cost"
                      />
                    </div>
                    <div className="w-20 text-right text-xs font-semibold text-gray-700 py-2.5">
                      {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format((line.quantity || 0) * (line.unitCost || 0))}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(i)}
                      className="text-gray-400 hover:text-red-500 transition-colors py-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <div className="flex justify-end pt-1">
                  <p className="text-sm font-bold text-gray-900">
                    Total: {fmt(totalCost)}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={submitting || form.lines.length === 0} className="btn-primary flex-1">
              {submitting ? 'Creating...' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
