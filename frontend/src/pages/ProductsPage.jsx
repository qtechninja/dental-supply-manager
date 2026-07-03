import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import { useToast } from '../context/ToastContext';

const CATEGORIES = ['PPE', 'Restorative', 'Impression', 'Sterilization', 'Instruments', 'Preventive', 'Other'];

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

const EMPTY_FORM = { name: '', sku: '', category: 'PPE', supplier: '', unitCost: '', parLevel: '' };

export default function ProductsPage() {
  const { addToast } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modal, setModal] = useState(null); // null | 'create' | product object for edit
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/products')
      .then(r => { setProducts(r.data); setError(null); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const filtered = useMemo(() => {
    return products.filter(p => {
      const matchSearch = !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase()) ||
        p.supplier.toLowerCase().includes(search.toLowerCase());
      const matchCat = !catFilter || p.category === catFilter;
      return matchSearch && matchCat;
    });
  }, [products, search, catFilter]);

  const categories = useMemo(() => [...new Set(products.map(p => p.category))].sort(), [products]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModal('create');
  };

  const openEdit = (product) => {
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      supplier: product.supplier,
      unitCost: String(product.unitCost),
      parLevel: String(product.parLevel),
    });
    setFormErrors({});
    setModal(product);
  };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Name is required';
    if (!form.sku.trim()) errors.sku = 'SKU is required';
    if (!form.supplier.trim()) errors.supplier = 'Supplier is required';
    if (!form.unitCost || isNaN(parseFloat(form.unitCost)) || parseFloat(form.unitCost) < 0) errors.unitCost = 'Valid unit cost required';
    if (!form.parLevel || isNaN(parseInt(form.parLevel)) || parseInt(form.parLevel) < 1) errors.parLevel = 'Par level must be ≥ 1';
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setSubmitting(true);
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category,
      supplier: form.supplier.trim(),
      unitCost: parseFloat(form.unitCost),
      parLevel: parseInt(form.parLevel),
    };
    try {
      if (modal === 'create') {
        await api.post('/products', payload);
        addToast('Product created', 'success');
      } else {
        await api.put(`/products/${modal.id}`, payload);
        addToast('Product updated', 'success');
      }
      setModal(null);
      load();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/products/${deleteConfirm.id}`);
      addToast('Product deleted', 'success');
      setDeleteConfirm(null);
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Product Catalog</h1>
          <p className="text-sm text-gray-500 mt-1">{products.length} dental supply products</p>
        </div>
        <button onClick={openCreate} className="btn-primary gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      <div className="card card-body">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by name, SKU, supplier..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-9"
            />
          </div>
          <select
            value={catFilter}
            onChange={e => setCatFilter(e.target.value)}
            className="input-field sm:w-48"
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No products found"
          message={search || catFilter ? 'Try adjusting your filters.' : 'Add your first product to get started.'}
          action={!search && !catFilter ? { label: 'Add Product', onClick: openCreate } : undefined}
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
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Unit Cost</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Par Level</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((product, i) => (
                  <tr key={product.id} className={`hover:bg-gray-50 transition-colors ${i % 2 === 0 ? '' : 'bg-gray-50/40'}`}>
                    <td className="px-4 py-3 font-medium text-gray-900">{product.name}</td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{product.sku}</td>
                    <td className="px-4 py-3">
                      <Badge variant="primary">{product.category}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{product.supplier}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{fmt(product.unitCost)}</td>
                    <td className="px-4 py-3 text-right text-gray-700">{product.parLevel}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => openEdit(product)}
                          className="text-gray-400 hover:text-primary-600 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(product)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
            {filtered.length} of {products.length} products
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal isOpen={!!modal} onClose={() => setModal(null)} title={modal === 'create' ? 'Add Product' : 'Edit Product'}>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Product Name</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Nitrile Exam Gloves (M)"
              className={`input-field ${formErrors.name ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : ''}`}
            />
            {formErrors.name && <p className="text-xs text-red-500 mt-1">{formErrors.name}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">SKU</label>
              <input
                type="text"
                value={form.sku}
                onChange={e => setForm(f => ({ ...f, sku: e.target.value }))}
                placeholder="e.g. PPE-001"
                className={`input-field font-mono ${formErrors.sku ? 'border-red-300' : ''}`}
              />
              {formErrors.sku && <p className="text-xs text-red-500 mt-1">{formErrors.sku}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="input-field"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Supplier</label>
            <input
              type="text"
              value={form.supplier}
              onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))}
              placeholder="e.g. MedLine"
              className={`input-field ${formErrors.supplier ? 'border-red-300' : ''}`}
            />
            {formErrors.supplier && <p className="text-xs text-red-500 mt-1">{formErrors.supplier}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Unit Cost ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.unitCost}
                onChange={e => setForm(f => ({ ...f, unitCost: e.target.value }))}
                placeholder="0.00"
                className={`input-field ${formErrors.unitCost ? 'border-red-300' : ''}`}
              />
              {formErrors.unitCost && <p className="text-xs text-red-500 mt-1">{formErrors.unitCost}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Par Level</label>
              <input
                type="number"
                min="1"
                value={form.parLevel}
                onChange={e => setForm(f => ({ ...f, parLevel: e.target.value }))}
                placeholder="e.g. 20"
                className={`input-field ${formErrors.parLevel ? 'border-red-300' : ''}`}
              />
              {formErrors.parLevel && <p className="text-xs text-red-500 mt-1">{formErrors.parLevel}</p>}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(null)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1">
              {submitting ? 'Saving...' : modal === 'create' ? 'Add Product' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Product" size="sm">
        {deleteConfirm && (
          <div className="p-6 space-y-4">
            <p className="text-sm text-gray-600">
              Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleDelete} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
