import { useState } from 'react';
import { Lock } from 'lucide-react';
import './StaffAccessGate.css';

export function StaffAccessGate({ error, verifying, onSubmitKey }) {
  const [keyInput, setKeyInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (keyInput.trim()) {
      onSubmitKey(keyInput.trim());
    }
  };

  return (
    <div className="staff-gate">
      <div className="staff-gate__card">
        <span className="staff-gate__icon" aria-hidden="true">
          <Lock size={22} strokeWidth={1.75} />
        </span>
        <p className="eyebrow">Protected Studio Desk</p>
        <h2 className="staff-gate__title">Receptionist Access Required</h2>
        <p className="staff-gate__desc">
          Enter your clinic staff access key to view patient schedules and manage cancellations.
        </p>

        <form onSubmit={handleSubmit} className="staff-gate__form">
          <label htmlFor="staff-key-input" className="sr-only">
            Staff Access Key
          </label>
          <input
            id="staff-key-input"
            type="password"
            className="form-input"
            placeholder="Enter staff access key"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            autoFocus
          />

          {error && (
            <p className="form-field__error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={verifying || !keyInput.trim()}
          >
            {verifying ? 'Verifying...' : 'Unlock Receptionist Portal'}
          </button>
        </form>
      </div>
    </div>
  );
}
