import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, CheckCircle2 } from 'lucide-react';
import {
  cancelMyAppointment,
  extractApiError,
  fetchMyAppointments,
} from '../services/api';
import { formatDisplayDate, formatTime12h } from '../utils/dateFormat';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { ConfirmationModal } from '../components/common/ConfirmationModal';
import { AppointmentCard } from '../components/patient/AppointmentCard';
import './MyAppointmentsPage.css';

const TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function MyAppointmentsPage() {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [pendingCancel, setPendingCancel] = useState(null);
  const [cancellingId, setCancellingId] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [notice, setNotice] = useState('');

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchMyAppointments();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your appointments.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleConfirmCancel = async () => {
    if (!pendingCancel) return;
    setCancellingId(pendingCancel._id);
    setCancelError('');
    setNotice('');

    try {
      const res = await cancelMyAppointment(pendingCancel._id);
      setPendingCancel(null);
      setNotice(
        res.message || 'Appointment cancelled successfully. The slot is now available again.'
      );
      await loadAppointments();
    } catch (err) {
      const parsed = extractApiError(err, 'Could not cancel this appointment.');
      setCancelError(parsed.message);
    } finally {
      setCancellingId('');
    }
  };

  const summary = data?.summary || { total: 0, upcoming: 0, past: 0, cancelled: 0 };
  const activeList = data?.[activeTab] || [];

  return (
    <main className="my-appts-page">
      <div className="container">
        <header className="my-appts-head">
          <div>
            <p className="eyebrow">Patient Records</p>
            <h1 className="my-appts-head__title">My Appointments</h1>
            <p className="my-appts-head__sub">
              Review upcoming consultations, past dental visits, and cancelled bookings.
            </p>
          </div>

          <Link to="/book-appointment" className="btn btn-primary">
            <CalendarPlus size={16} />
            <span>Book New Appointment</span>
          </Link>
        </header>

        {notice && (
          <div
            className="notice-banner notice-banner--success"
            style={{ marginBottom: '1.25rem' }}
            role="status"
          >
            <div className="notice-banner__body">
              <CheckCircle2 size={18} />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              className="reception-notice__dismiss"
              onClick={() => setNotice('')}
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="appt-tabs" role="tablist" aria-label="Appointment categories">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`appt-tab ${activeTab === tab.key ? 'appt-tab--active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="appt-tab__count">{summary[tab.key] ?? 0}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState message="Loading your appointments..." />
        ) : error ? (
          <ErrorState message={error.message} onRetry={loadAppointments} />
        ) : activeList.length === 0 ? (
          <EmptyState
            title={`No ${activeTab} appointments`}
            description={
              activeTab === 'upcoming'
                ? 'You have no upcoming dental appointments scheduled.'
                : activeTab === 'past'
                  ? 'Your completed dental consultations will appear here.'
                  : 'You have no cancelled appointments.'
            }
            action={
              activeTab === 'upcoming' ? (
                <Link to="/book-appointment" className="btn btn-primary">
                  <CalendarPlus size={16} />
                  <span>Book Consultation</span>
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="my-appts-grid" role="tabpanel">
            {activeList.map((appt) => (
              <AppointmentCard
                key={appt._id}
                appointment={appt}
                category={activeTab}
                cancelling={cancellingId === appt._id}
                onRequestCancel={(item) => {
                  setCancelError('');
                  setPendingCancel(item);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmationModal
        open={Boolean(pendingCancel)}
        title="Cancel Your Appointment?"
        description={
          pendingCancel
            ? `This will cancel your appointment with ${pendingCancel.dentistName} on ${formatDisplayDate(
                pendingCancel.appointmentDate
              )} at ${formatTime12h(
                pendingCancel.startTime
              )} and reopen the slot for other patients.`
            : ''
        }
        confirmLabel="Cancel Appointment"
        cancelLabel="Keep Appointment"
        isProcessing={Boolean(cancellingId)}
        error={cancelError}
        onConfirm={handleConfirmCancel}
        onClose={() => !cancellingId && setPendingCancel(null)}
      />
    </main>
  );
}
