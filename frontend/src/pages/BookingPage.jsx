import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowDown, ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDentists } from '../hooks/useDentists';
import {
  bookAppointment,
  extractApiError,
  fetchAvailability,
} from '../services/api';
import {
  formatDisplayDate,
  formatTime12h,
  getClinicTodayString,
} from '../utils/dateFormat';
import { StepIndicator } from '../components/booking/StepIndicator';
import { DentistSelector } from '../components/booking/DentistSelector';
import { DateSelector } from '../components/booking/DateSelector';
import { SlotSelector } from '../components/booking/SlotSelector';
import { PatientDetailsForm } from '../components/booking/PatientDetailsForm';
import { BookingSummary } from '../components/booking/BookingSummary';
import { BookingConfirmation } from '../components/booking/BookingConfirmation';
import './BookingPage.css';

function validateField(name, value) {
  const trimmed = (value || '').trim();
  if (name === 'patientName') {
    if (!trimmed || trimmed.length < 2) return 'Please enter your full name (at least 2 characters).';
    if (trimmed.length > 100) return 'Name cannot exceed 100 characters.';
  }
  if (name === 'phone') {
    if (!/^[6-9]\d{9}$/.test(trimmed)) {
      return 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
  }
  if (name === 'reason') {
    if (!trimmed || trimmed.length < 2) return 'Please briefly state the reason for your visit.';
    if (trimmed.length > 300) return 'Reason cannot exceed 300 characters.';
  }
  return '';
}

export function BookingPage() {
  const bookingSectionRef = useRef(null);
  const location = useLocation();
  const { user } = useAuth();
  const prefill = location.state?.prefillBooking || null;

  const { dentists, loading: dentistsLoading, error: dentistsError, reload: reloadDentists } =
    useDentists();

  const initialStep = prefill?.slot ? 4 : prefill?.dentist ? 3 : 1;
  const initialMaxStep = prefill?.slot ? 3 : prefill?.dentist ? 2 : 0;

  const [currentStep, setCurrentStep] = useState(initialStep);
  const [maxCompletedStep, setMaxCompletedStep] = useState(initialMaxStep);

  const [selectedDentist, setSelectedDentist] = useState(() => prefill?.dentist || null);
  const [selectedDate, setSelectedDate] = useState(
    () => prefill?.date || getClinicTodayString()
  );
  const [selectedSlot, setSelectedSlot] = useState(() => prefill?.slot || '');

  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(null);

  const [patientDetails, setPatientDetails] = useState(() => ({
    patientName: user?.name || '',
    phone: user?.phone || '',
    reason: '',
  }));
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (user) {
      setPatientDetails((prev) => ({
        ...prev,
        patientName: prev.patientName || user.name || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  const formErrors = useMemo(
    () => ({
      patientName: validateField('patientName', patientDetails.patientName),
      phone: validateField('phone', patientDetails.phone),
      reason: validateField('reason', patientDetails.reason),
    }),
    [patientDetails]
  );

  const isFormValid = !formErrors.patientName && !formErrors.phone && !formErrors.reason;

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

  const scrollToBooking = () => {
    bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectDentist = (dentist) => {
    const changed = selectedDentist?._id !== dentist._id;
    setSelectedDentist(dentist);
    if (changed) {
      setSelectedSlot('');
      setMaxCompletedStep(1);
    }
    setSubmitError(null);
    setCurrentStep(2);
  };

  const handleSelectDate = (dateIso) => {
    if (dateIso !== selectedDate) {
      setSelectedDate(dateIso);
      setSelectedSlot('');
    }
    setSubmitError(null);
    setMaxCompletedStep((prev) => Math.max(prev, 2));
  };

  const handleSelectSlot = (slotTime) => {
    setSelectedSlot(slotTime);
    setSubmitError(null);
    setMaxCompletedStep((prev) => Math.max(prev, 3));
  };

  const handleFieldChange = (field, value) => {
    setPatientDetails((prev) => ({ ...prev, [field]: value }));
    setSubmitError(null);
  };

  const handleFieldBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleProceedToSummary = (e) => {
    e.preventDefault();
    setTouched({ patientName: true, phone: true, reason: true });
    if (!isFormValid) return;
    setMaxCompletedStep(4);
    setCurrentStep(5);
  };

  const handleConfirmBooking = async () => {
    if (isSubmitting || !selectedDentist || !selectedDate || !selectedSlot || !isFormValid) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await bookAppointment({
        dentistId: selectedDentist._id,
        patientName: patientDetails.patientName.trim(),
        phone: patientDetails.phone.trim(),
        reason: patientDetails.reason.trim(),
        appointmentDate: selectedDate,
        startTime: selectedSlot,
      });

      setConfirmedAppointment(result.appointment);
      // Refresh slot availability immediately in background
      loadAvailability(selectedDentist._id, selectedDate);
    } catch (err) {
      const parsed = extractApiError(err, 'Could not complete your booking. Please try again.');
      setSubmitError(parsed);
      if (parsed.status === 409) {
        loadAvailability(selectedDentist._id, selectedDate);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRefreshAfterConflict = () => {
    setSelectedSlot('');
    setSubmitError(null);
    setCurrentStep(3);
    if (selectedDentist?._id && selectedDate) {
      loadAvailability(selectedDentist._id, selectedDate);
    }
  };

  const handleBookAnother = () => {
    setConfirmedAppointment(null);
    setSelectedSlot('');
    setPatientDetails({
      patientName: user?.name || '',
      phone: user?.phone || '',
      reason: '',
    });
    setTouched({});
    setSubmitError(null);
    setMaxCompletedStep(0);
    setCurrentStep(1);
    scrollToBooking();
  };

  return (
    <main className="booking-page">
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
              <button type="button" className="btn btn-primary" onClick={scrollToBooking}>
                Book an Appointment
                <ArrowDown size={16} />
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

      {/* Step-by-Step Booking Interface */}
      <section
        id="booking-studio"
        ref={bookingSectionRef}
        className="booking-studio"
        aria-label="Appointment reservation"
      >
        <div className="container">
          <div className="booking-studio__header">
            <div>
              <p className="eyebrow">Online Reservation</p>
              <h2 className="booking-studio__title">Reserve Your Consultation</h2>
            </div>

            {selectedDentist && !confirmedAppointment && (
              <div className="selection-crumb" aria-live="polite">
                <span>{selectedDentist.name}</span>
                {selectedDate && <span>· {formatDisplayDate(selectedDate)}</span>}
                {selectedSlot && <span>· {formatTime12h(selectedSlot)}</span>}
              </div>
            )}
          </div>

          {confirmedAppointment ? (
            <BookingConfirmation
              appointment={confirmedAppointment}
              onBookAnother={handleBookAnother}
            />
          ) : (
            <div className="booking-panel">
              <StepIndicator
                currentStep={currentStep}
                maxCompletedStep={maxCompletedStep}
                onStepClick={(step) => {
                  setSubmitError(null);
                  setCurrentStep(step);
                }}
              />

              {/* Step 1: Select Dentist */}
              {currentStep === 1 && (
                <div className="step-stage">
                  <div className="step-stage__head">
                    <h3>01. Choose Your Dentist</h3>
                    <p>Select one of our specialists to view their consultation days and open slots.</p>
                  </div>

                  <DentistSelector
                    dentists={dentists}
                    selectedDentistId={selectedDentist?._id}
                    loading={dentistsLoading}
                    error={dentistsError}
                    onSelect={handleSelectDentist}
                    onRetry={reloadDentists}
                  />

                  {selectedDentist && (
                    <div className="step-stage__footer">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setCurrentStep(2)}
                      >
                        Continue to Date
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Select Date */}
              {currentStep === 2 && (
                <div className="step-stage">
                  <div className="step-stage__head">
                    <h3>02. Select Appointment Date</h3>
                    <p>
                      Pick a date within the next 14 days. Days marked <em>Off</em> indicate when{' '}
                      {selectedDentist?.name} is unavailable.
                    </p>
                  </div>

                  <DateSelector
                    dentist={selectedDentist}
                    selectedDate={selectedDate}
                    onSelectDate={handleSelectDate}
                  />

                  <div className="step-stage__footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setCurrentStep(1)}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!selectedDate}
                      onClick={() => {
                        setMaxCompletedStep((prev) => Math.max(prev, 2));
                        setCurrentStep(3);
                      }}
                    >
                      View Available Slots
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Select Time Slot */}
              {currentStep === 3 && (
                <div className="step-stage">
                  <div className="step-stage__head">
                    <h3>03. Select a 30-Minute Time Slot</h3>
                    <p>
                      Slots update in real time. Lunch hours (1:00 PM – 4:00 PM) are reserved for
                      clinic breaks.
                    </p>
                  </div>

                  <SlotSelector
                    dentist={selectedDentist}
                    selectedDate={selectedDate}
                    availability={availability}
                    selectedSlot={selectedSlot}
                    loading={availabilityLoading}
                    error={availabilityError}
                    onSelectSlot={handleSelectSlot}
                    onRetry={() => loadAvailability(selectedDentist?._id, selectedDate)}
                  />

                  <div className="step-stage__footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setCurrentStep(2)}
                    >
                      Change Date
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!selectedSlot}
                      onClick={() => {
                        setMaxCompletedStep((prev) => Math.max(prev, 3));
                        setCurrentStep(4);
                      }}
                    >
                      Continue to Patient Details
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Patient Details */}
              {currentStep === 4 && (
                <form className="step-stage" onSubmit={handleProceedToSummary} noValidate>
                  <div className="step-stage__head">
                    <h3>04. Patient Details</h3>
                    <p>
                      Provide your name and mobile number so our receptionist can prepare your file.
                    </p>
                  </div>

                  <PatientDetailsForm
                    values={patientDetails}
                    touched={touched}
                    errors={formErrors}
                    onChange={handleFieldChange}
                    onBlur={handleFieldBlur}
                    onSelectQuickReason={(reason) => {
                      handleFieldChange('reason', reason);
                      setTouched((prev) => ({ ...prev, reason: true }));
                    }}
                  />

                  <div className="step-stage__footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setCurrentStep(3)}
                    >
                      Change Time Slot
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Review Appointment
                      <CheckCircle2 size={16} />
                    </button>
                  </div>
                </form>
              )}

              {/* Step 5: Booking Confirmation Review */}
              {currentStep === 5 && (
                <div className="step-stage">
                  <div className="step-stage__head">
                    <h3>05. Confirm &amp; Reserve</h3>
                    <p>Please review your consultation summary below before confirming.</p>
                  </div>

                  <BookingSummary
                    dentist={selectedDentist}
                    selectedDate={selectedDate}
                    selectedSlot={selectedSlot}
                    patientDetails={patientDetails}
                    isSubmitting={isSubmitting}
                    submitError={submitError}
                    onEditStep={(step) => {
                      setSubmitError(null);
                      setCurrentStep(step);
                    }}
                    onConfirm={handleConfirmBooking}
                    onRefreshSlots={handleRefreshAfterConflict}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
