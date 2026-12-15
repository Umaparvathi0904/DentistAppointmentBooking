import { Calendar } from 'lucide-react';
import { formatShortDay, getBookingDateWindow } from '../../utils/dateFormat';
import './DateSelector.css';

export function DateSelector({ dentist, selectedDate, onSelectDate }) {
  const { today, maxDate, dates } = getBookingDateWindow(14);
  const workingDaysSet = new Set(dentist?.workingDays || []);

  return (
    <div className="date-selector">
      <div className="date-selector__header">
        <div>
          <p className="date-selector__hint">
            Choose any date within the next 14 days (clinic timezone: Asia/Kolkata).
          </p>
          {dentist && (
            <p className="date-selector__schedule-note">
              {dentist.name} consults on{' '}
              <strong>{(dentist.workingDays || []).map(formatShortDay).join(', ')}</strong>.
            </p>
          )}
        </div>

        <label className="date-input-wrap">
          <span className="date-input-wrap__label">
            <Calendar size={14} />
            Jump to date
          </span>
          <input
            type="date"
            className="date-input"
            value={selectedDate || ''}
            min={today}
            max={maxDate}
            onChange={(e) => {
              if (e.target.value) {
                onSelectDate(e.target.value);
              }
            }}
          />
        </label>
      </div>

      <div className="date-strip" role="radiogroup" aria-label="14-day appointment calendar">
        {dates.map((item) => {
          const isWorking = workingDaysSet.has(item.dayEnum);
          const isSelected = selectedDate === item.iso;

          return (
            <button
              key={item.iso}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={`date-tile ${isSelected ? 'date-tile--selected' : ''} ${
                !isWorking ? 'date-tile--off' : ''
              }`}
              onClick={() => onSelectDate(item.iso)}
            >
              <span className="date-tile__weekday">
                {item.isToday ? 'Today' : item.shortWeekday}
              </span>
              <span className="date-tile__num">{item.dayNumber}</span>
              <span className="date-tile__month">{item.monthShort}</span>
              <span className="date-tile__status">{isWorking ? 'Open' : 'Off'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
