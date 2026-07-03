import { useState, useEffect } from 'react';
import { Building2, Phone, MapPin, ChevronDown, ChevronUp, Package } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import { StockBadge } from '../components/ui/Badge';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function ClinicCard({ clinic }) {
  const [expanded, setExpanded] = useState(false);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const toggle = () => {
    if (!expanded && !inventory) {
      setLoading(true);
      api.get(`/clinics/${clinic.id}/inventory`)
        .then(r => setInventory(r.data))
        .catch(err => setError(err.message))
        .finally(() => setLoading(false));
    }
    setExpanded(v => !v);
  };

  const lowStockCount = inventory ? inventory.filter(i => i.quantity <= i.reorderPoint).length : 0;

  return (
    <div className="card overflow-hidden">
      <div className="card-body">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">{clinic.name}</h3>
              <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                <MapPin className="w-3 h-3" />
                {clinic.address}
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                <Phone className="w-3 h-3" />
                {clinic.phone}
              </div>
            </div>
          </div>
          <button
            onClick={toggle}
            className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors shrink-0"
          >
            <Package className="w-4 h-4" />
            Inventory
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {inventory && !loading && (
          <div className="mt-3 flex items-center gap-4 text-sm">
            <span className="text-gray-500">{inventory.length} products</span>
            {lowStockCount > 0 && (
              <span className="text-red-600 font-medium">{lowStockCount} low stock</span>
            )}
          </div>
        )}
      </div>

      {expanded && (
        <div className="border-t border-gray-100">
          {loading ? (
            <div className="px-6 py-8 text-center text-sm text-gray-500">Loading inventory...</div>
          ) : error ? (
            <div className="px-6 py-6 text-center text-sm text-red-500">{error}</div>
          ) : inventory && inventory.length === 0 ? (
            <div className="px-6 py-8 text-center text-sm text-gray-500">No inventory items</div>
          ) : inventory ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Product</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Qty</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Reorder Pt.</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Value</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {inventory.map((item, i) => (
                    <tr key={item.id} className={`hover:bg-gray-50/60 ${i % 2 === 0 ? '' : 'bg-gray-50/30'}`}>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{item.productName}</td>
                      <td className="px-4 py-2.5 text-gray-500">{item.category}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-gray-900">{item.quantity}</td>
                      <td className="px-4 py-2.5 text-right text-gray-500">{item.reorderPoint}</td>
                      <td className="px-4 py-2.5 text-right text-gray-600">{fmt(item.quantity * item.unitCost)}</td>
                      <td className="px-4 py-2.5">
                        <StockBadge quantity={item.quantity} reorderPoint={item.reorderPoint} parLevel={item.parLevel} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 border-t border-gray-200">
                    <td colSpan={4} className="px-4 py-2.5 text-xs font-semibold text-gray-600">Total Inventory Value</td>
                    <td className="px-4 py-2.5 text-right text-sm font-bold text-gray-900">
                      {fmt(inventory.reduce((s, i) => s + i.quantity * i.unitCost, 0))}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function ClinicsPage() {
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api.get('/clinics')
      .then(r => setClinics(r.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Clinics</h1>
        <p className="text-sm text-gray-500 mt-1">{clinics.length} clinic location{clinics.length !== 1 ? 's' : ''} — click "Inventory" to expand stock details</p>
      </div>

      {clinics.length === 0 ? (
        <EmptyState icon={Building2} title="No clinics yet" message="Add your first clinic to get started." />
      ) : (
        <div className="space-y-4">
          {clinics.map(clinic => (
            <ClinicCard key={clinic.id} clinic={clinic} />
          ))}
        </div>
      )}
    </div>
  );
}
