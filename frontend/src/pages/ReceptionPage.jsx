import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { useDentists } from '../hooks/useDentists';
import {
  cancelAppointment,
  extractApiError,
  fetchDayAppointments,
  getStaffAccessKey,
  setStaffAccessKey,
  verifyStaffAccess,
} from '../services/api';
import { formatDisplayDate, formatTime12h, getClinicTodayString } from '../utils/dateFormat';
import { ScheduleControls } from '../components/receptionist/ScheduleControls';
import { AppointmentList } from '../components/receptionist/AppointmentList';
import { StaffAccessGate } from '../components/receptionist/StaffAccessGate';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import './ReceptionPage.css';

export function ReceptionPage() {
  const { dentists, loading: dentistsLoading } = useDentists();

  const [selectedDentistId, setSelectedDentistId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => getClinicTodayString());
  const [includeCancelled, setIncludeCancelled] = useState(false);

  const [appointments, setAppointments] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState(null);

  const [requiresAuth, setRequiresAuth] = useState(false);
  const [authError, setAuthError] = useState('');
  const [verifyingAuth, setVerifyingAuth] = useState(false);

  const [pendingCancelAppt, setPendingCancelAppt] = useState(null);
  const [cancellingId, setCancellingId] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  // Auto-select first active dentist once loaded
  useEffect(() => {
    if (dentists.length > 0 && !selectedDentistId) {
      setSelectedDentistId(dentists[0]._id);
    }
  }, [dentists, selectedDentistId]);

  const selectedDentist = useMemo(
    () => dentists.find((d) => d._id === selectedDentistId) || null,
    [dentists, selectedDentistId]
  );

  const loadSchedule = useCallback(async () => {
    if (!selectedDentistId || !selectedDate) return;
    setScheduleLoading(true);
    setScheduleError(null);

    try {
      const data = await fetchDayAppointments({
        dentistId: selectedDentistId,
        date: selectedDate,
        includeCancelled,
      });
      setAppointments(data.appointments || []);
      setRequiresAuth(false);
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to load daily appointment schedule.');
      if (parsed.status === 401 || parsed.code === 'UNAUTHORIZED_STAFF') {
        setRequiresAuth(true);
      } else {
        setScheduleError(parsed);
      }
    } finally {
      setScheduleLoading(false);
    }
  }, [selectedDentistId, selectedDate, includeCancelled]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const handleStaffUnlock = async (key) => {
    setVerifyingAuth(true);
    setAuthError('');
    setStaffAccessKey(key);

    try {
      await verifyStaffAccess();
      setRequiresAuth(false);
      loadSchedule();
    } catch (err) {
      setStaffAccessKey('');
      const parsed = extractApiError(err, 'Invalid staff access key.');
      setAuthError(parsed.message);
    } finally {
      setVerifyingAuth(false);
    }
  };

  const handleLockPortal = () => {
    setStaffAccessKey('');
    setAppointments([]);
    setRequiresAuth(true);
  };

  const handleConfirmCancel = async () => {
    if (!pendingCancelAppt) return;
    setCancellingId(pendingCancelAppt._id);
    setCancelError('');
    setActionNotice('');

    try {
      const res = await cancelAppointment(pendingCancelAppt._id);
      setPendingCancelAppt(null);
      setActionNotice(
        res.message || 'Appointment cancelled. The time slot is now available for booking.'
      );
      await loadSchedule();
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to cancel this appointment.');
      if (parsed.status === 401) {
        setPendingCancelAppt(null);
        setRequiresAuth(true);
      } else {
        setCancelError(parsed.message);
      }
    } finally {
      setCancellingId('');
    }
  };

  const activeCount = useMemo(
    () => appointments.filter((a) => a.status === 'BOOKED').length,
    [appointments]
  );

  return (
    <main className="reception-page">
      <div className="container">
        <div className="reception-header">
          <div>
            <p className="eyebrow">Receptionist Desk · Daily Operations</p>
            <h1 className="reception-title">Daily Appointment Schedule</h1>
            <p className="reception-subtitle">
              View reserved 30-minute consultations by dentist and date, and release slots upon
              cancellation.
            </p>
          </div>

          {!requiresAuth && getStaffAccessKey() && (
            <button type="button" className="btn btn-secondary" onClick={handleLockPortal}>
              <Lock size={15} />
              Lock Desk
            </button>
          )}
        </div>

        {requiresAuth ? (
          <StaffAccessGate
            error={authError}
            verifying={verifyingAuth}
            onSubmitKey={handleStaffUnlock}
          />
        ) : (
          <>
            <ScheduleControls
              dentists={dentists}
              selectedDentistId={selectedDentistId}
              selectedDate={selectedDate}
              includeCancelled={includeCancelled}
              appointmentCount={includeCancelled ? appointments.length : activeCount}
              loading={dentistsLoading || scheduleLoading}
              onDentistChange={(id) => {
                setActionNotice('');
                setSelectedDentistId(id);
              }}
              onDateChange={(date) => {
                setActionNotice('');
                setSelectedDate(date);
              }}
              onToggleCancelled={setIncludeCancelled}
              onRefresh={loadSchedule}
            />

            {actionNotice && (
              <div className="notice-banner notice-banner--success reception-notice" role="status">
                <div className="notice-banner__body">
                  <CheckCircle2 size={18} />
                  <span>{actionNotice}</span>
                </div>
                <button
                  type="button"
                  className="reception-notice__dismiss"
                  onClick={() => setActionNotice('')}
                >
                  Dismiss
                </button>
              </div>
            )}

            <AppointmentList
              appointments={appointments}
              selectedDate={selectedDate}
              dentistName={selectedDentist?.name}
              loading={dentistsLoading || scheduleLoading}
              error={scheduleError}
              cancellingId={cancellingId}
              onRequestCancel={(appt) => {
                setCancelError('');
                setPendingCancelAppt(appt);
              }}
              onRetry={loadSchedule}
            />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingCancelAppt)}
        title="Cancel Appointment?"
        description={
          pendingCancelAppt
            ? `This will cancel ${pendingCancelAppt.patientName}'s consultation on ${formatDisplayDate(
                pendingCancelAppt.appointmentDate
              )} at ${formatTime12h(
                pendingCancelAppt.startTime
              )} and immediately reopen the slot for patients.`
            : ''
        }
        confirmLabel="Cancel Appointment"
        cancelLabel="Keep Booking"
        isProcessing={Boolean(cancellingId)}
        error={cancelError}
        onConfirm={handleConfirmCancel}
        onClose={() => !cancellingId && setPendingCancelAppt(null)}
      />
    </main>
  );
}
