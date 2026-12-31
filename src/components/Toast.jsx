import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Toast() {
  const { toast, clearToast } = useAuth();
  if (!toast) return null;

  const Icon =
    toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;

  return (
    <div className={`toast ${toast.type}`} role="status" aria-live="polite">
      <Icon size={17} />
      <span>{toast.message}</span>
      <button
        type="button"
        onClick={clearToast}
        aria-label="Dismiss notification"
        style={{
          background: 'transparent',
          border: 'none',
          color: 'inherit',
          cursor: 'pointer',
          padding: 2,
          display: 'inline-flex',
          opacity: 0.8
        }}
      >
        <X size={15} />
      </button>
    </div>
  );
}
