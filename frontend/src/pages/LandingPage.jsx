import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDentists } from '../hooks/useDentists';
import { extractApiError, fetchAvailability } from '../services/api';
import { getClinicTodayString } from '../utils/dateFormat';
import { DentistSelector } from '../components/booking/DentistSelector';
import { DateSelector } from '../components/booking/DateSelector';
import { SlotSelector } from '../components/booking/SlotSelector';
import './LandingPage.css';

export function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const {
    dentists,
    loading: dentistsLoading,
    error: dentistsError,
    reload: reloadDentists,
  } = useDentists();

  const [selectedDentist, setSelectedDentist] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => getClinicTodayString());
  const [selectedSlot, setSelectedSlot] = useState('');
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(null);

  const loadAvailability = useCallback(async (dentistId, date) => {
    if (!dentistId || !date) return;
    setAvailabilityLoading(true);
    setAvailabilityError(null);
    try {
      const data = await fetchAvailability({ dentistId, date });
      setAvailability(data);
    } catch (err) {
      setAvailabilityError(extractApiError(err, 'Unable to load available time slots.'));
      setAvailability(null);
    } finally {
      setAvailabilityLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedDentist?._id && selectedDate) {
      loadAvailability(selectedDentist._id, selectedDate);
    }
  }, [selectedDentist, selectedDate, loadAvailability]);

  const handleGoToBooking = (withSelection = false) => {
    const prefillBooking =
      withSelection && selectedDentist
        ? {
            dentist: selectedDentist,
            date: selectedDate,
            slot: selectedSlot,
          }
        : null;

    navigate('/book-appointment', {
      state: prefillBooking ? { prefillBooking } : undefined,
    });
  };

  return (
    <main className="landing-page">
      {/* Editorial Asymmetric Hero */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Private Dental Care · Asia/Kolkata (IST)</p>
            <h1 className="hero-title">Your Smile Deserves Time.</h1>
            <p className="hero-subtitle">
              Book your dental consultation with ease. Choose your dentist, find a convenient
              time, and leave the rest to us.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleGoToBooking(false)}
              >
                {isAuthenticated ? 'Book an Appointment' : 'Sign In & Book Appointment'}
                <ArrowRight size={16} />
              </button>
              <span className="hero-guarantee">
                <ShieldCheck size={16} strokeWidth={1.8} />
                Instant confirmed 30-min reservation
              </span>
            </div>
          </div>

          <aside className="hero-ledger" aria-label="Clinic hours and booking policy">
            <div className="hero-ledger__head">
              <Clock size={16} strokeWidth={1.8} />
              <span>Studio Consultation Hours</span>
            </div>

            <dl className="hero-ledger__rows">
              <div>
                <dt>Morning Session</dt>
                <dd>10:00 AM – 1:00 PM</dd>
              </div>
              <div>
                <dt>Midday Break</dt>
                <dd>1:00 PM – 4:00 PM</dd>
              </div>
              <div>
                <dt>Evening Session</dt>
                <dd>4:00 PM – 7:00 PM</dd>
              </div>
              <div>
                <dt>Slot Duration</dt>
                <dd>30 Minutes</dd>
              </div>
              <div>
                <dt>Advance Window</dt>
                <dd>Up to 14 Days</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      {/* Public Live Availability Explorer */}
      <section className="explorer-section" aria-label="Dentists and live availability">
        <div className="container">
          <div className="explorer-head">
            <div>
              <p className="eyebrow">Our Specialists &amp; Live Schedule</p>
              <h2 className="explorer-title">Check Live Availability Before You Book</h2>
            </div>
            {!isAuthenticated && (
              <p className="explorer-note">
                Preview open 30-minute slots below. Sign in or create a patient account when ready
                to confirm.
              </p>
            )}
          </div>

          <div className="explorer-panel">
            <div className="explorer-block">
              <h3 className="explorer-block__title">01. Studio Dentists</h3>
              <DentistSelector
                dentists={dentists}
                selectedDentistId={selectedDentist?._id}
                loading={dentistsLoading}
                error={dentistsError}
                onSelect={(dentist) => {
                  setSelectedDentist(dentist);
                  setSelectedSlot('');
                }}
                onRetry={reloadDentists}
              />
            </div>

            {selectedDentist && (
              <>
                <div className="explorer-block">
                  <h3 className="explorer-block__title">02. Select Date</h3>
                  <DateSelector
                    dentist={selectedDentist}
                    selectedDate={selectedDate}
                    onSelectDate={(iso) => {
                      setSelectedDate(iso);
                      setSelectedSlot('');
                    }}
                  />
                </div>

                <div className="explorer-block">
                  <h3 className="explorer-block__title">03. Available Time Slots</h3>
                  <SlotSelector
                    dentist={selectedDentist}
                    selectedDate={selectedDate}
                    availability={availability}
                    selectedSlot={selectedSlot}
                    loading={availabilityLoading}
                    error={availabilityError}
                    onSelectSlot={setSelectedSlot}
                    onRetry={() => loadAvailability(selectedDentist._id, selectedDate)}
                  />
                </div>

                <div className="explorer-cta">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleGoToBooking(true)}
                  >
                    {isAuthenticated
                      ? 'Continue to Confirm Booking'
                      : 'Sign In to Book This Slot'}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
