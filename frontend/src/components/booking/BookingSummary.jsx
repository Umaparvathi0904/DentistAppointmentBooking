import { AlertCircle, Calendar, Clock, RefreshCw, Stethoscope, User } from 'lucide-react';
import { formatDisplayDate, formatTime12h } from '../../utils/dateFormat';
import './BookingSummary.css';

export function BookingSummary({
  dentist,
  selectedDate,
  selectedSlot,
  patientDetails,
  isSubmitting,
  submitError,
  onEditStep,
  onConfirm,
  onRefreshSlots,
}) {
  const isConflict = submitError?.status === 409;

  return (
    <div className="booking-summary">
      <div className="summary-sheet">
        <div className="summary-sheet__header">
          <div>
            <p className="eyebrow">Review Reservation</p>
            <h3 className="summary-sheet__title">Confirm Your Consultation</h3>
          </div>
          <span className="summary-sheet__duration">30 Min · IST</span>
        </div>

        <dl className="summary-list">
          <div className="summary-list__row">
            <dt>
              <Stethoscope size={15} />
              Dentist
            </dt>
            <dd>
              <strong>{dentist?.name}</strong>
              <span className="summary-list__sub">{dentist?.specialization}</span>
            </dd>
            <button
              type="button"
              className="summary-edit-link"
              onClick={() => onEditStep(1)}
              disabled={isSubmitting}
            >
              Change
            </button>
          </div>

          <div className="summary-list__row">
            <dt>
              <Calendar size={15} />
              Date
            </dt>
            <dd>
              <strong>{formatDisplayDate(selectedDate)}</strong>
            </dd>
            <button
              type="button"
              className="summary-edit-link"
              onClick={() => onEditStep(2)}
              disabled={isSubmitting}
            >
              Change
            </button>
          </div>

          <div className="summary-list__row">
            <dt>
              <Clock size={15} />
              Time Slot
            </dt>
            <dd>
              <strong>{formatTime12h(selectedSlot)}</strong>
              <span className="summary-list__sub">Asia/Kolkata (IST)</span>
            </dd>
            <button
              type="button"
              className="summary-edit-link"
              onClick={() => onEditStep(3)}
              disabled={isSubmitting}
            >
              Change
            </button>
          </div>

          <div className="summary-list__row">
            <dt>
              <User size={15} />
              Patient
            </dt>
            <dd>
              <strong>{patientDetails.patientName}</strong>
              <span className="summary-list__sub">
                +91 {patientDetails.phone} · {patientDetails.reason}
              </span>
            </dd>
            <button
              type="button"
              className="summary-edit-link"
              onClick={() => onEditStep(4)}
              disabled={isSubmitting}
            >
              Edit
            </button>
          </div>
        </dl>
      </div>

      {submitError && (
        <div className="notice-banner notice-banner--error" role="alert">
          <div className="notice-banner__body">
            <AlertCircle size={18} />
            <span>{submitError.message}</span>
          </div>
          {isConflict && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onRefreshSlots}
            >
              <RefreshCw size={15} />
              Choose Another Slot
            </button>
          )}
        </div>
      )}

      <div className="summary-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onEditStep(4)}
          disabled={isSubmitting}
        >
          Back to Details
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onConfirm}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Reserving Appointment...' : 'Confirm Appointment'}
        </button>
      </div>
    </div>
  );
}
