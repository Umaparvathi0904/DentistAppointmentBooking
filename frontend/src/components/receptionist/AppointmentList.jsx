import { AlertCircle, CalendarX2, Phone, RefreshCw } from 'lucide-react';
import { formatDisplayDate, formatTime12h } from '../../utils/dateFormat';
import './AppointmentList.css';

export function AppointmentList({
  appointments,
  selectedDate,
  dentistName,
  loading,
  error,
  cancellingId,
  onRequestCancel,
  onRetry,
}) {
  if (loading) {
    return (
      <div className="schedule-sheet" aria-busy="true" aria-label="Loading daily schedule">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="schedule-row schedule-row--skeleton">
            <div className="skeleton" style={{ width: 110, height: 22 }} />
            <div className="skeleton" style={{ width: '45%', height: 22 }} />
            <div className="skeleton" style={{ width: 90, height: 22 }} />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="notice-banner notice-banner--error" role="alert">
        <div className="notice-banner__body">
          <AlertCircle size={18} />
          <span>{error.message}</span>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <RefreshCw size={15} />
          Retry
        </button>
      </div>
    );
  }

  if (!appointments.length) {
    return (
      <div className="schedule-empty">
        <span className="schedule-empty__icon" aria-hidden="true">
          <CalendarX2 size={24} strokeWidth={1.6} />
        </span>
        <h3>No Appointments Scheduled</h3>
        <p>
          {dentistName ? `${dentistName} has` : 'There are'} no appointments recorded for{' '}
          <strong>{formatDisplayDate(selectedDate)}</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="schedule-sheet">
      <div className="schedule-table-head" aria-hidden="true">
        <span>Time (IST)</span>
        <span>Patient &amp; Reason</span>
        <span>Mobile</span>
        <span>Status</span>
        <span className="schedule-table-head__action">Action</span>
      </div>

      <ul className="schedule-rows">
        {appointments.map((appt) => {
          const isCancelled = appt.status === 'CANCELLED';
          const isCancelling = cancellingId === appt._id;

          return (
            <li
              key={appt._id}
              className={`schedule-row ${isCancelled ? 'schedule-row--cancelled' : ''}`}
            >
              <div className="schedule-row__time">
                <strong>{formatTime12h(appt.startTime)}</strong>
                <span>to {formatTime12h(appt.endTime)}</span>
              </div>

              <div className="schedule-row__patient">
                <p className="schedule-row__name">{appt.patientName}</p>
                <p className="schedule-row__reason">{appt.reason}</p>
              </div>

              <div className="schedule-row__phone">
                <a href={`tel:+91${appt.phone}`} className="phone-link">
                  <Phone size={14} strokeWidth={1.8} />
                  <span>+91 {appt.phone}</span>
                </a>
              </div>

              <div className="schedule-row__status">
                <span
                  className={`status-pill ${
                    isCancelled ? 'status-pill--cancelled' : 'status-pill--booked'
                  }`}
                >
                  {appt.status}
                </span>
              </div>

              <div className="schedule-row__action">
                {!isCancelled ? (
                  <button
                    type="button"
                    className="btn btn-danger-outline"
                    disabled={isCancelling}
                    onClick={() => onRequestCancel(appt)}
                  >
                    {isCancelling ? 'Cancelling...' : 'Cancel'}
                  </button>
                ) : (
                  <span className="cancelled-note">Released</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
