import { AlertCircle, Coffee, RefreshCw, Sun, Sunset } from 'lucide-react';
import { formatDisplayDate, formatShortDay, formatTime12h } from '../../utils/dateFormat';
import './SlotSelector.css';

export function SlotSelector({
  dentist,
  selectedDate,
  availability,
  selectedSlot,
  loading,
  error,
  onSelectSlot,
  onRetry,
}) {
  if (!dentist || !selectedDate) {
    return (
      <div className="slot-placeholder">
        Select a dentist and date above to view live 30-minute consultation slots.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="slot-loading" aria-busy="true" aria-label="Loading available time slots">
        <div className="skeleton" style={{ width: '42%', height: 18, marginBottom: 14 }} />
        <div className="slot-grid">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton" style={{ height: 52 }} />
          ))}
        </div>
        <div className="skeleton" style={{ width: '38%', height: 18, margin: '22px 0 14px' }} />
        <div className="slot-grid">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton" style={{ height: 52 }} />
          ))}
        </div>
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

  if (!availability) {
    return null;
  }

  if (!availability.workingDay) {
    return (
      <div className="slot-empty-card">
        <h4>Doctor Unavailable on {formatDisplayDate(selectedDate)}</h4>
        <p>
          {availability.message || `${dentist.name} does not hold consultations on this day.`}
        </p>
        <p className="slot-empty-card__days">
          Available weekdays:{' '}
          <strong>{(dentist.workingDays || []).map(formatShortDay).join(', ')}</strong>
        </p>
      </div>
    );
  }

  const allSlots = availability.slots || [];
  const morningSlots = allSlots.filter((s) => s.session === 'morning');
  const eveningSlots = allSlots.filter((s) => s.session === 'evening');
  const availableCount = availability.availableSlots?.length || 0;

  return (
    <div className="slot-selector">
      <div className="slot-selector__summary">
        <span>
          Showing live schedule for <strong>{formatDisplayDate(selectedDate)}</strong>
        </span>
        <span className="slot-count-pill">
          {availableCount} {availableCount === 1 ? 'slot' : 'slots'} available
        </span>
      </div>

      {availableCount === 0 && (
        <div className="notice-banner notice-banner--info" role="status">
          <div className="notice-banner__body">
            <AlertCircle size={18} />
            <span>
              All appointments for {formatDisplayDate(selectedDate)} are currently booked or have
              already passed. Please choose another date.
            </span>
          </div>
        </div>
      )}

      {morningSlots.length > 0 && (
        <section className="slot-session" aria-label="Morning session">
          <div className="slot-session__header">
            <span className="slot-session__title">
              <Sun size={16} strokeWidth={1.8} />
              Morning Session
            </span>
            <span className="slot-session__hours">
              {formatTime12h(availability.workingHours?.morning?.start || '10:00')} –{' '}
              {formatTime12h(availability.workingHours?.morning?.end || '13:00')}
            </span>
          </div>

          <div className="slot-grid">
            {morningSlots.map((slot) => {
              const isSelected = selectedSlot === slot.startTime;
              return (
                <button
                  key={slot.startTime}
                  type="button"
                  disabled={!slot.available}
                  aria-pressed={isSelected}
                  className={`slot-btn ${isSelected ? 'slot-btn--selected' : ''} ${
                    !slot.available ? 'slot-btn--disabled' : ''
                  }`}
                  onClick={() => slot.available && onSelectSlot(slot.startTime)}
                >
                  <span className="slot-btn__time">{formatTime12h(slot.startTime)}</span>
                  <span className="slot-btn__meta">
                    {slot.available
                      ? '30 min'
                      : slot.status === 'PAST'
                        ? 'Elapsed'
                        : 'Booked'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="lunch-divider" role="note" aria-label="Clinic lunch break">
        <span className="lunch-divider__line" />
        <span className="lunch-divider__badge">
          <Coffee size={14} strokeWidth={1.8} />
          Lunch Break · 1:00 PM – 4:00 PM (No appointments)
        </span>
        <span className="lunch-divider__line" />
      </div>

      {eveningSlots.length > 0 && (
        <section className="slot-session" aria-label="Evening session">
          <div className="slot-session__header">
            <span className="slot-session__title">
              <Sunset size={16} strokeWidth={1.8} />
              Evening Session
            </span>
            <span className="slot-session__hours">
              {formatTime12h(availability.workingHours?.evening?.start || '16:00')} –{' '}
              {formatTime12h(availability.workingHours?.evening?.end || '19:00')}
            </span>
          </div>

          <div className="slot-grid">
            {eveningSlots.map((slot) => {
              const isSelected = selectedSlot === slot.startTime;
              return (
                <button
                  key={slot.startTime}
                  type="button"
                  disabled={!slot.available}
                  aria-pressed={isSelected}
                  className={`slot-btn ${isSelected ? 'slot-btn--selected' : ''} ${
                    !slot.available ? 'slot-btn--disabled' : ''
                  }`}
                  onClick={() => slot.available && onSelectSlot(slot.startTime)}
                >
                  <span className="slot-btn__time">{formatTime12h(slot.startTime)}</span>
                  <span className="slot-btn__meta">
                    {slot.available
                      ? '30 min'
                      : slot.status === 'PAST'
                        ? 'Elapsed'
                        : 'Booked'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
