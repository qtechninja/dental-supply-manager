export function LoadingSpinner({ className = '' }) {
  return (
    <svg
      className={`animate-spin ${className || 'w-5 h-5 text-primary-600'}`}
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  );
}

export function LoadingPage() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <LoadingSpinner className="w-8 h-8 text-primary-600" />
      <p className="text-sm text-gray-500">Loading...</p>
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex gap-4 animate-pulse py-3">
      <div className="h-4 bg-gray-200 rounded flex-1" />
      <div className="h-4 bg-gray-200 rounded w-24" />
      <div className="h-4 bg-gray-200 rounded w-20" />
      <div className="h-4 bg-gray-200 rounded w-16" />
    </div>
  );
}
