import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/api';
import './AuthPages.css';

export function SignupPage() {
  const { signup, isAuthenticated, initializing } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/dashboard';
  const prefillBooking = location.state?.prefillBooking || null;

  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!initializing && isAuthenticated && !successMsg) {
      navigate(redirectTo, {
        replace: true,
        state: prefillBooking ? { prefillBooking } : undefined,
      });
    }
  }, [initializing, isAuthenticated, successMsg, navigate, redirectTo, prefillBooking]);

  const passwordChecks = useMemo(
    () => ({
      length: values.password.length >= 8,
      upper: /[A-Z]/.test(values.password),
      lower: /[a-z]/.test(values.password),
      number: /\d/.test(values.password),
      special: /[^A-Za-z0-9]/.test(values.password),
    }),
    [values.password]
  );

  const errors = useMemo(() => {
    const errs = {};
    const nameTrimmed = values.name.trim();
    const emailTrimmed = values.email.trim();
    const phoneTrimmed = values.phone.trim();

    if (!nameTrimmed || nameTrimmed.length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!/^[6-9]\d{9}$/.test(phoneTrimmed)) {
      errs.phone = 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    if (
      !passwordChecks.length ||
      !passwordChecks.upper ||
      !passwordChecks.lower ||
      !passwordChecks.number ||
      !passwordChecks.special
    ) {
      errs.password = 'Password must meet all security requirements listed below.';
    }
    if (!values.confirmPassword || values.confirmPassword !== values.password) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    return errs;
  }, [values, passwordChecks]);

  const isValid = Object.keys(errors).length === 0;

  const handleChange = (field, nextVal) => {
    setValues((prev) => ({ ...prev, [field]: nextVal }));
    setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      name: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
    });
    setApiError('');

    if (!isValid || submitting) {
      return;
    }

    setSubmitting(true);
    try {
      await signup({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
      });

      setSuccessMsg('Account created. Taking you to your studio workspace...');
      navigate(redirectTo, {
        replace: true,
        state: prefillBooking ? { prefillBooking } : undefined,
      });
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to create account. Please try again.');
      setApiError(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="container auth-layout">
        <aside className="auth-aside">
          <p className="eyebrow">Patient Registration</p>
          <h1 className="auth-aside__title">Your Personal Dental Record</h1>
          <p className="auth-aside__copy">
            Create an account once to schedule consultations in seconds with pre-filled details
            and full visibility over your appointments.
          </p>
          <ul className="auth-points">
            <li>
              <CheckCircle2 size={16} />
              <span>Dedicated dashboard with live upcoming &amp; past visits</span>
            </li>
            <li>
              <CheckCircle2 size={16} />
              <span>Self-service cancellation for eligible bookings</span>
            </li>
            <li>
              <CheckCircle2 size={16} />
              <span>Protected patient privacy &amp; encrypted credentials</span>
            </li>
          </ul>
        </aside>

        <section className="auth-card" aria-label="Patient signup">
          <p className="eyebrow">New Patient</p>
          <h2 className="auth-card__title">Create Account</h2>
          <p className="auth-card__subtitle">
            Register with your full name, email, and 10-digit Indian mobile number.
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

          {successMsg && (
            <div
              className="notice-banner notice-banner--success"
              style={{ marginBottom: '1.25rem' }}
              role="status"
            >
              <div className="notice-banner__body">
                <CheckCircle2 size={18} />
                <span>{successMsg}</span>
              </div>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="signup-name" className="form-field__label">
                Full Name <span aria-hidden="true">*</span>
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Aarav Sharma"
                className={`form-input ${touched.name && errors.name ? 'form-input--error' : ''}`}
                value={values.name}
                onChange={(e) => handleChange('name', e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                maxLength={100}
              />
              {touched.name && errors.name && (
                <p className="form-field__error" role="alert">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="signup-email" className="form-field__label">
                Email Address <span aria-hidden="true">*</span>
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="patient@example.com"
                className={`form-input ${touched.email && errors.email ? 'form-input--error' : ''}`}
                value={values.email}
                onChange={(e) => handleChange('email', e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              />
              {touched.email && errors.email && (
                <p className="form-field__error" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="signup-phone" className="form-field__label">
                Mobile Number (10 digits) <span aria-hidden="true">*</span>
              </label>
              <div className="phone-input-group">
                <span className="phone-input-group__prefix" aria-hidden="true">
                  +91
                </span>
                <input
                  id="signup-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="9876543210"
                  className={`form-input phone-input-group__input ${
                    touched.phone && errors.phone ? 'form-input--error' : ''
                  }`}
                  value={values.phone}
                  onChange={(e) =>
                    handleChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                  maxLength={10}
                />
              </div>
              {touched.phone && errors.phone && (
                <p className="form-field__error" role="alert">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="signup-password" className="form-field__label">
                Password <span aria-hidden="true">*</span>
              </label>
              <div className="password-input-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  className={`form-input ${
                    touched.password && errors.password ? 'form-input--error' : ''
                  }`}
                  value={values.password}
                  onChange={(e) => handleChange('password', e.target.value)}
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
              <div className="password-rules" aria-label="Password strength criteria">
                <span
                  className={`password-rule ${passwordChecks.length ? 'password-rule--met' : ''}`}
                >
                  <Check size={12} /> 8+ characters
                </span>
                <span
                  className={`password-rule ${passwordChecks.upper ? 'password-rule--met' : ''}`}
                >
                  <Check size={12} /> Uppercase letter
                </span>
                <span
                  className={`password-rule ${passwordChecks.lower ? 'password-rule--met' : ''}`}
                >
                  <Check size={12} /> Lowercase letter
                </span>
                <span
                  className={`password-rule ${passwordChecks.number ? 'password-rule--met' : ''}`}
                >
                  <Check size={12} /> Number
                </span>
                <span
                  className={`password-rule ${passwordChecks.special ? 'password-rule--met' : ''}`}
                >
                  <Check size={12} /> Special character
                </span>
              </div>
              {touched.password && errors.password && (
                <p className="form-field__error" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="signup-confirm" className="form-field__label">
                Confirm Password <span aria-hidden="true">*</span>
              </label>
              <div className="password-input-wrap">
                <input
                  id="signup-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  className={`form-input ${
                    touched.confirmPassword && errors.confirmPassword ? 'form-input--error' : ''
                  }`}
                  value={values.confirmPassword}
                  onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {touched.confirmPassword && errors.confirmPassword && (
                <p className="form-field__error" role="alert">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={submitting}
            >
              <UserPlus size={16} />
              <span>{submitting ? 'Creating Account...' : 'Create Patient Account'}</span>
            </button>
          </form>

          <p className="auth-card__footer">
            Already registered?{' '}
            <Link to="/login" state={location.state} className="auth-card__link">
              Sign in here
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
