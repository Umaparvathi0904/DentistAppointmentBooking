import { AlertCircle, Check, Clock, RefreshCw } from 'lucide-react';
import { formatShortDay, getInitials } from '../../utils/dateFormat';
import './DentistSelector.css';

export function DentistSelector({
  dentists,
  selectedDentistId,
  loading,
  error,
  onSelect,
  onRetry,
}) {
  if (loading) {
    return (
      <div className="dentist-grid" aria-busy="true" aria-label="Loading dentists">
        {[1, 2].map((item) => (
          <div key={item} className="dentist-card dentist-card--skeleton">
            <div className="skeleton" style={{ width: 52, height: 52, borderRadius: '50%' }} />
            <div className="skeleton" style={{ width: '65%', height: 26, marginTop: 14 }} />
            <div className="skeleton" style={{ width: '48%', height: 16, marginTop: 8 }} />
            <div className="skeleton" style={{ width: '90%', height: 42, marginTop: 14 }} />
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

  if (!dentists.length) {
    return (
      <div className="notice-banner notice-banner--info">
        <div className="notice-banner__body">
          <AlertCircle size={18} />
          <span>No dentists are currently accepting online bookings. Please call the studio.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dentist-grid" role="radiogroup" aria-label="Select a dentist">
      {dentists.map((dentist) => {
        const isSelected = dentist._id === selectedDentistId;

        return (
          <button
            key={dentist._id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            className={`dentist-card ${isSelected ? 'dentist-card--selected' : ''}`}
            onClick={() => onSelect(dentist)}
          >
            <div className="dentist-card__top">
              <span className="dentist-card__monogram" aria-hidden="true">
                {getInitials(dentist.name)}
              </span>

              <span className="dentist-card__check">
                {isSelected ? (
                  <>
                    <Check size={14} strokeWidth={2.5} />
                    <span>Selected</span>
                  </>
                ) : (
                  <span>Select Doctor</span>
                )}
              </span>
            </div>

            <div className="dentist-card__identity">
              <h3 className="dentist-card__name">{dentist.name}</h3>
              <p className="dentist-card__spec">{dentist.specialization}</p>
            </div>

            {dentist.bio && <p className="dentist-card__bio">{dentist.bio}</p>}

            <div className="dentist-card__meta">
              <span className="dentist-card__exp">
                <Clock size={14} strokeWidth={1.8} />
                {dentist.experience} {dentist.experience === 1 ? 'year' : 'years'} experience
              </span>

              <div className="dentist-card__days" aria-label="Working days">
                {(dentist.workingDays || []).map((day) => (
                  <span key={day} className="day-pill">
                    {formatShortDay(day)}
                  </span>
                ))}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
