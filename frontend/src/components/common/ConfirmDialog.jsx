import { AlertTriangle, X } from 'lucide-react';
import './ConfirmDialog.css';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep Appointment',
  isProcessing = false,
  error = null,
  onConfirm,
  onClose,
}) {
  if (!open) return null;

  return (
    <div
      className="dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="dialog-panel">
        <div className="dialog-panel__header">
          <span className="dialog-panel__icon" aria-hidden="true">
            <AlertTriangle size={20} strokeWidth={1.8} />
          </span>
          <button
            type="button"
            className="dialog-panel__close"
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <h3 id="confirm-dialog-title" className="dialog-panel__title">
          {title}
        </h3>
        <p className="dialog-panel__desc">{description}</p>

        {error && (
          <div className="notice-banner notice-banner--error dialog-panel__error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <div className="dialog-panel__actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isProcessing}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn btn-danger-solid"
            onClick={onConfirm}
            disabled={isProcessing}
          >
            {isProcessing ? 'Cancelling...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
