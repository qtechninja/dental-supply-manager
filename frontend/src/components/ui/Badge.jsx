const variants = {
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  gray: 'badge bg-gray-100 text-gray-700',
};

export default function Badge({ children, variant = 'gray' }) {
  return (
    <span className={variants[variant] || variants.gray}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const map = {
    pending: { variant: 'warning', label: 'Pending' },
    approved: { variant: 'primary', label: 'Approved' },
    received: { variant: 'success', label: 'Received' },
    cancelled: { variant: 'danger', label: 'Cancelled' },
  };
  const { variant, label } = map[status] || { variant: 'gray', label: status };
  return <Badge variant={variant}>{label}</Badge>;
}

export function StockBadge({ quantity, reorderPoint, parLevel }) {
  if (quantity === 0) return <Badge variant="danger">Out of Stock</Badge>;
  if (quantity <= reorderPoint) return <Badge variant="danger">Critical</Badge>;
  if (parLevel && quantity < parLevel * 0.5) return <Badge variant="warning">Low Stock</Badge>;
  return <Badge variant="success">In Stock</Badge>;
}
