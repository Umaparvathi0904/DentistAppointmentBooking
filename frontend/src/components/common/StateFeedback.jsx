import { AlertCircle, CalendarX2, RefreshCw } from 'lucide-react';
import './StateFeedback.css';

export function LoadingState({ message = 'Loading clinic records...' }) {
  return (
    <div className="state-box state-box--loading" role="status" aria-live="polite">
      <div className="state-spinner" aria-hidden="true" />
      <p className="state-box__text">{message}</p>
    </div>
  );
}

export function EmptyState({
  icon: Icon = CalendarX2,
  title = 'Nothing here yet',
  description = '',
  action = null,
}) {
  return (
    <div className="state-box state-box--empty">
      <span className="state-box__icon" aria-hidden="true">
        <Icon size={22} strokeWidth={1.7} />
      </span>
      <h3 className="state-box__title">{title}</h3>
      {description && <p className="state-box__text">{description}</p>}
      {action && <div className="state-box__action">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message = 'Unable to load this information.',
  onRetry = null,
}) {
  return (
    <div className="notice-banner notice-banner--error" role="alert">
      <div className="notice-banner__body">
        <AlertCircle size={18} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <RefreshCw size={15} />
          Retry
        </button>
      )}
    </div>
  );
}
