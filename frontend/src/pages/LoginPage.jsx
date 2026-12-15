import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/api';
import './AuthPages.css';

export function LoginPage() {
  const { login, isAuthenticated, initializing } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/dashboard';
  const prefillBooking = location.state?.prefillBooking || null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    if (!initializing && isAuthenticated) {
      navigate(redirectTo, {
        replace: true,
        state: prefillBooking ? { prefillBooking } : undefined,
      });
    }
  }, [initializing, isAuthenticated, navigate, redirectTo, prefillBooking]);

  const emailError =
    !email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? 'Please enter a valid email address.'
      : '';
  const passwordError = !password ? 'Password is required.' : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setApiError('');

    if (emailError || passwordError || submitting) {
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim().toLowerCase(), password });
      navigate(redirectTo, {
        replace: true,
        state: prefillBooking ? { prefillBooking } : undefined,
      });
    } catch (err) {
      const parsed = extractApiError(err, 'Invalid email or password.');
      setApiError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="container auth-layout">
        <aside className="auth-aside">
          <p className="eyebrow">Patient Portal</p>
          <h1 className="auth-aside__title">Welcome Back to Aranya Dental Studio</h1>
          <p className="auth-aside__copy">
            Sign in to reserve 30-minute consultations, track upcoming visits, and manage
            cancellations in one quiet workspace.
          </p>
          <ul className="auth-points">
            <li>
              <CheckCircle2 size={16} />
              <span>Book live slots with your preferred specialist</span>
            </li>
            <li>
              <CheckCircle2 size={16} />
              <span>View upcoming, completed, and cancelled visits</span>
            </li>
            <li>
              <CheckCircle2 size={16} />
              <span>Cancel eligible appointments directly online</span>
            </li>
          </ul>
        </aside>

        <section className="auth-card" aria-label="Patient login">
          <p className="eyebrow">Member Access</p>
          <h2 className="auth-card__title">Sign In</h2>
          <p className="auth-card__subtitle">
            {location.state?.from === '/book-appointment'
              ? 'Please sign in to complete your appointment booking.'
              : 'Enter your registered email address and password.'}
          </p>

          {apiError && (
            <div
              className="notice-banner notice-banner--error"
              style={{ marginBottom: '1.25rem' }}
              role="alert"
            >
              <div className="notice-banner__body">
                <AlertCircle size={18} />
                <span>{apiError}</span>
              </div>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="login-email" className="form-field__label">
                Email Address <span aria-hidden="true">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className={`form-input ${touched.email && emailError ? 'form-input--error' : ''}`}
                placeholder="patient@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setApiError('');
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              />
              {touched.email && emailError && (
                <p className="form-field__error" role="alert">
                  {emailError}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="login-password" className="form-field__label">
                Password <span aria-hidden="true">*</span>
              </label>
              <div className="password-input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`form-input ${
                    touched.password && passwordError ? 'form-input--error' : ''
                  }`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setApiError('');
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {touched.password && passwordError && (
                <p className="form-field__error" role="alert">
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={submitting}
            >
              <LogIn size={16} />
              <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </form>

          <p className="auth-card__footer">
            New to Aranya Dental Studio?{' '}
            <Link
              to="/signup"
              state={location.state}
              className="auth-card__link"
            >
              Create a patient account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
