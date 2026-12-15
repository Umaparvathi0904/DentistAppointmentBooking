import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarPlus, ClipboardList, LogOut, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError, fetchMyAppointments } from '../services/api';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { AppointmentCard } from '../components/patient/AppointmentCard';
import './PatientDashboardPage.css';

export function PatientDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchMyAppointments();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your appointment dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const summary = data?.summary || { total: 0, upcoming: 0, past: 0, cancelled: 0 };
  const upcomingList = data?.upcoming || [];

  return (
    <main className="dashboard-page">
      <div className="container">
        <header className="dashboard-head">
          <div>
            <p className="eyebrow">Patient Dashboard</p>
            <h1 className="dashboard-head__title">Welcome, {user?.name}</h1>
            <p className="dashboard-head__sub">
              Manage your consultations, review past visits, and keep your contact profile up to
              date.
            </p>
          </div>

          <div className="dashboard-head__actions">
            <Link to="/book-appointment" className="btn btn-primary">
              <CalendarPlus size={16} />
              <span>Book New Appointment</span>
            </Link>
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {loading ? (
          <LoadingState message="Loading your appointment summary..." />
        ) : error ? (
          <ErrorState message={error.message} onRetry={loadDashboard} />
        ) : (
          <>
            <section className="stats-strip" aria-label="Appointment statistics">
              <div className="stat-cell">
                <span className="stat-cell__label">Total Appointments</span>
                <strong className="stat-cell__value">{summary.total}</strong>
              </div>
              <div className="stat-cell">
                <span className="stat-cell__label">Upcoming</span>
                <strong className="stat-cell__value stat-cell__value--forest">
                  {summary.upcoming}
                </strong>
              </div>
              <div className="stat-cell">
                <span className="stat-cell__label">Past Visits</span>
                <strong className="stat-cell__value">{summary.past}</strong>
              </div>
              <div className="stat-cell">
                <span className="stat-cell__label">Cancelled</span>
                <strong className="stat-cell__value stat-cell__value--terracotta">
                  {summary.cancelled}
                </strong>
              </div>
            </section>

            <section className="dashboard-links" aria-label="Quick navigation">
              <Link to="/my-appointments" className="quick-link-tile">
                <div>
                  <span className="eyebrow">Schedule &amp; History</span>
                  <h3>My Appointments</h3>
                  <p>View upcoming, past, and cancelled appointments or cancel eligible slots.</p>
                </div>
                <ClipboardList size={20} strokeWidth={1.7} />
              </Link>

              <Link to="/profile" className="quick-link-tile">
                <div>
                  <span className="eyebrow">Account Details</span>
                  <h3>Patient Profile</h3>
                  <p>Review your email and update your full name or 10-digit mobile number.</p>
                </div>
                <UserRound size={20} strokeWidth={1.7} />
              </Link>
            </section>

            <section className="dashboard-upcoming" aria-label="Upcoming appointments">
              <div className="dashboard-upcoming__head">
                <h2>Next Upcoming Consultations</h2>
                <Link to="/my-appointments" className="auth-card__link">
                  View all appointments
                </Link>
              </div>

              {upcomingList.length === 0 ? (
                <EmptyState
                  title="No Upcoming Appointments"
                  description="You do not have any upcoming dental consultations reserved right now."
                  action={
                    <Link to="/book-appointment" className="btn btn-primary">
                      <CalendarPlus size={16} />
                      <span>Book an Appointment</span>
                    </Link>
                  }
                />
              ) : (
                <div className="upcoming-grid">
                  {upcomingList.slice(0, 4).map((appt) => (
                    <AppointmentCard
                      key={appt._id}
                      appointment={appt}
                      category="upcoming"
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
