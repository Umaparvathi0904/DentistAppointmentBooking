import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError, fetchMyProfile, updateMyProfile } from '../services/api';
import { ErrorState, LoadingState } from '../components/common/StateFeedback';
import './ProfilePage.css';

export function ProfilePage() {
  const { updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchMyProfile();
      setProfile(res.profile);
      setName(res.profile.name || '');
      setPhone(res.profile.phone || '');
    } catch (err) {
      setLoadError(extractApiError(err, 'Unable to load your profile.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const nameError =
    !name.trim() || name.trim().length < 2
      ? 'Full name must be at least 2 characters.'
      : '';
  const phoneError = !/^[6-9]\d{9}$/.test(phone.trim())
    ? 'Please enter a valid 10-digit Indian mobile number starting with 6–9.'
    : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, phone: true });
    setSaveError('');
    setSaveSuccess('');

    if (nameError || phoneError || saving) {
      return;
    }

    setSaving(true);
    try {
      const res = await updateMyProfile({
        name: name.trim(),
        phone: phone.trim(),
      });
      setProfile(res.profile);
      updateUser(res.profile);
      setSaveSuccess(res.message || 'Profile updated successfully.');
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to update profile.');
      setSaveError(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="profile-page">
      <div className="container">
        <header className="profile-head">
          <p className="eyebrow">Patient Account</p>
          <h1 className="profile-head__title">Your Profile</h1>
          <p className="profile-head__sub">
            Keep your contact information accurate for appointment reminders and studio intake.
          </p>
        </header>

        {loading ? (
          <LoadingState message="Loading your profile..." />
        ) : loadError ? (
          <ErrorState message={loadError.message} onRetry={loadProfile} />
        ) : (
          <div className="profile-layout">
            <section className="profile-card">
              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                {saveSuccess && (
                  <div className="notice-banner notice-banner--success" role="status">
                    <div className="notice-banner__body">
                      <CheckCircle2 size={18} />
                      <span>{saveSuccess}</span>
                    </div>
                  </div>
                )}

                {saveError && (
                  <div className="notice-banner notice-banner--error" role="alert">
                    <span>{saveError}</span>
                  </div>
                )}

                <div className="form-field">
                  <label htmlFor="profile-name" className="form-field__label">
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    className={`form-input ${
                      touched.name && nameError ? 'form-input--error' : ''
                    }`}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setSaveSuccess('');
                      setSaveError('');
                    }}
                    onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                    maxLength={100}
                  />
                  {touched.name && nameError && (
                    <p className="form-field__error" role="alert">
                      {nameError}
                    </p>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="profile-email" className="form-field__label">
                    Registered Email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    className="form-input form-input--readonly"
                    value={profile?.email || ''}
                    readOnly
                    disabled
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="profile-phone" className="form-field__label">
                    Mobile Number (10 digits)
                  </label>
                  <div className="phone-input-group">
                    <span className="phone-input-group__prefix" aria-hidden="true">
                      +91
                    </span>
                    <input
                      id="profile-phone"
                      type="tel"
                      inputMode="numeric"
                      className={`form-input phone-input-group__input ${
                        touched.phone && phoneError ? 'form-input--error' : ''
                      }`}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                        setSaveSuccess('');
                        setSaveError('');
                      }}
                      onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                      maxLength={10}
                    />
                  </div>
                  {touched.phone && phoneError && (
                    <p className="form-field__error" role="alert">
                      {phoneError}
                    </p>
                  )}
                </div>

                <div className="profile-actions">
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    <Save size={16} />
                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            </section>

            <aside className="profile-meta-card">
              <p className="eyebrow">Account Metadata</p>
              <h3>Studio Membership</h3>
              <dl className="profile-meta-list">
                <div>
                  <dt>Account Role</dt>
                  <dd>{profile?.role}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{profile?.isActive ? 'Active' : 'Inactive'}</dd>
                </div>
              </dl>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
