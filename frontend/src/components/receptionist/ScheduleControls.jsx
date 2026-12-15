import { RefreshCw } from 'lucide-react';
import { addDaysToDateString, getClinicTodayString } from '../../utils/dateFormat';
import './ScheduleControls.css';

export function ScheduleControls({
  dentists,
  selectedDentistId,
  selectedDate,
  includeCancelled,
  appointmentCount,
  loading,
  onDentistChange,
  onDateChange,
  onToggleCancelled,
  onRefresh,
}) {
  const today = getClinicTodayString();
  const tomorrow = addDaysToDateString(today, 1);

  return (
    <section className="schedule-controls" aria-label="Schedule filters">
      <div className="schedule-controls__group">
        <div className="control-field">
          <label htmlFor="reception-dentist" className="control-field__label">
            Dentist
          </label>
          <select
            id="reception-dentist"
            className="control-select"
            value={selectedDentistId}
            onChange={(e) => onDentistChange(e.target.value)}
            disabled={!dentists.length}
          >
            {dentists.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} — {d.specialization}
              </option>
            ))}
          </select>
        </div>

        <div className="control-field">
          <label htmlFor="reception-date" className="control-field__label">
            Schedule Date (IST)
          </label>
          <div className="date-control-row">
            <input
              id="reception-date"
              type="date"
              className="control-input"
              value={selectedDate}
              onChange={(e) => e.target.value && onDateChange(e.target.value)}
            />
            <button
              type="button"
              className={`quick-day-btn ${selectedDate === today ? 'quick-day-btn--active' : ''}`}
              onClick={() => onDateChange(today)}
            >
              Today
            </button>
            <button
              type="button"
              className={`quick-day-btn ${
                selectedDate === tomorrow ? 'quick-day-btn--active' : ''
              }`}
              onClick={() => onDateChange(tomorrow)}
            >
              Tomorrow
            </button>
          </div>
        </div>
      </div>

      <div className="schedule-controls__meta">
        <label className="checkbox-toggle">
          <input
            type="checkbox"
            checked={includeCancelled}
            onChange={(e) => onToggleCancelled(e.target.checked)}
          />
          <span>Show cancelled</span>
        </label>

        <div className="count-badge" aria-live="polite">
          <span className="count-badge__num">{loading ? '–' : appointmentCount}</span>
          <span className="count-badge__label">
            {appointmentCount === 1 ? 'Appointment' : 'Appointments'}
          </span>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-compact"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh daily schedule"
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>
    </section>
  );
}
