import { Calendar, Clock, Stethoscope } from 'lucide-react';
import { formatDisplayDate, formatTime12h } from '../../utils/dateFormat';
import './AppointmentCard.css';

export function AppointmentCard({
  appointment,
  category = 'upcoming',
  cancelling = false,
  onRequestCancel = null,
}) {
  const isCancelled = appointment.status === 'CANCELLED';

  return (
    <article
      className={`appt-card ${isCancelled ? 'appt-card--cancelled' : ''} ${
        category === 'past' ? 'appt-card--past' : ''
      }`}
    >
      <div className="appt-card__top">
        <div>
          <h3 className="appt-card__doctor">{appointment.dentistName}</h3>
          <p className="appt-card__spec">
            <Stethoscope size={13} strokeWidth={1.8} />
            <span>{appointment.dentistSpecialization}</span>
          </p>
        </div>

        <span
          className={`appt-status ${
            isCancelled
              ? 'appt-status--cancelled'
              : category === 'past'
                ? 'appt-status--past'
                : 'appt-status--upcoming'
          }`}
        >
          {isCancelled ? 'CANCELLED' : category === 'past' ? 'COMPLETED' : 'BOOKED'}
        </span>
      </div>

      <div className="appt-card__schedule">
        <span className="appt-card__meta">
          <Calendar size={14} strokeWidth={1.8} />
          <strong>{formatDisplayDate(appointment.appointmentDate)}</strong>
        </span>

        <span className="appt-card__meta">
          <Clock size={14} strokeWidth={1.8} />
          <strong>
            {formatTime12h(appointment.startTime)} – {formatTime12h(appointment.endTime)} IST
          </strong>
        </span>
      </div>

      <p className="appt-card__reason">
        <span className="appt-card__reason-label">Reason:</span> {appointment.reason}
      </p>

      {appointment.canCancel && typeof onRequestCancel === 'function' && (
        <div className="appt-card__actions">
          <button
            type="button"
            className="btn btn-danger-outline"
            disabled={cancelling}
            onClick={() => onRequestCancel(appointment)}
          >
            {cancelling ? 'Cancelling...' : 'Cancel Appointment'}
          </button>
        </div>
      )}
    </article>
  );
}
