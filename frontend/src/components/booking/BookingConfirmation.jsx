import { Link } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, ClipboardList, LayoutDashboard } from 'lucide-react';
import { formatDisplayDate, formatTime12h } from '../../utils/dateFormat';
import './BookingConfirmation.css';

export function BookingConfirmation({ appointment, onBookAnother }) {
  return (
    <div className="confirmation-card" role="status" aria-live="polite">
      <div className="confirmation-card__badge">
        <CheckCircle2 size={24} strokeWidth={1.8} />
        <span>Appointment Confirmed</span>
      </div>

      <h3 className="confirmation-card__title">
        We look forward to seeing you, {appointment.patientName}.
      </h3>
      <p className="confirmation-card__subtitle">
        Your 30-minute dental consultation is reserved. Please arrive 10 minutes prior to your
        scheduled time.
      </p>

      <div className="confirmation-details">
        <div className="confirmation-details__item">
          <span className="confirmation-details__label">Booking Reference</span>
          <strong className="confirmation-details__mono">{appointment._id}</strong>
        </div>
        <div className="confirmation-details__item">
          <span className="confirmation-details__label">Dentist</span>
          <strong>{appointment.dentistName}</strong>
        </div>
        <div className="confirmation-details__item">
          <span className="confirmation-details__label">Date</span>
          <strong>{formatDisplayDate(appointment.appointmentDate)}</strong>
        </div>
        <div className="confirmation-details__item">
          <span className="confirmation-details__label">Time</span>
          <strong>
            {formatTime12h(appointment.startTime)} – {formatTime12h(appointment.endTime)} IST
          </strong>
        </div>
        <div className="confirmation-details__item">
          <span className="confirmation-details__label">Mobile</span>
          <strong>+91 {appointment.phone}</strong>
        </div>
        <div className="confirmation-details__item">
          <span className="confirmation-details__label">Reason for Visit</span>
          <strong>{appointment.reason}</strong>
        </div>
      </div>

      <div className="confirmation-card__footer">
        <Link to="/dashboard" className="btn btn-secondary">
          <LayoutDashboard size={16} />
          Dashboard
        </Link>
        <Link to="/my-appointments" className="btn btn-secondary">
          <ClipboardList size={16} />
          My Appointments
        </Link>
        <button type="button" className="btn btn-primary" onClick={onBookAnother}>
          <CalendarPlus size={17} />
          Book Another Appointment
        </button>
      </div>
    </div>
  );
}
