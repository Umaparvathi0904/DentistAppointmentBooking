import './PatientDetailsForm.css';

const QUICK_REASONS = [
  'Routine dental checkup',
  'Toothache or sensitivity',
  'Scaling & polishing',
  'Crown or filling consultation',
];

export function PatientDetailsForm({
  values,
  touched,
  errors,
  onChange,
  onBlur,
  onSelectQuickReason,
}) {
  return (
    <div className="patient-form">
      <div className="patient-form__row">
        <div className="form-field">
          <label htmlFor="patientName" className="form-field__label">
            Full Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="patientName"
            name="patientName"
            type="text"
            autoComplete="name"
            placeholder="e.g. Aarav Sharma"
            className={`form-input ${touched.patientName && errors.patientName ? 'form-input--error' : ''}`}
            value={values.patientName}
            onChange={(e) => onChange('patientName', e.target.value)}
            onBlur={() => onBlur('patientName')}
            maxLength={100}
          />
          {touched.patientName && errors.patientName && (
            <p className="form-field__error" role="alert">
              {errors.patientName}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="phone" className="form-field__label">
            Mobile Number (10 digits) <span aria-hidden="true">*</span>
          </label>
          <div className="phone-input-group">
            <span className="phone-input-group__prefix" aria-hidden="true">
              +91
            </span>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="9876543210"
              className={`form-input phone-input-group__input ${
                touched.phone && errors.phone ? 'form-input--error' : ''
              }`}
              value={values.phone}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                onChange('phone', digitsOnly);
              }}
              onBlur={() => onBlur('phone')}
              maxLength={10}
            />
          </div>
          {touched.phone && errors.phone && (
            <p className="form-field__error" role="alert">
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="reason" className="form-field__label">
          Reason for Visit <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="reason"
          name="reason"
          rows={3}
          placeholder="Briefly describe your dental concern or consultation need"
          className={`form-input form-textarea ${
            touched.reason && errors.reason ? 'form-input--error' : ''
          }`}
          value={values.reason}
          onChange={(e) => onChange('reason', e.target.value)}
          onBlur={() => onBlur('reason')}
          maxLength={300}
        />
        {touched.reason && errors.reason && (
          <p className="form-field__error" role="alert">
            {errors.reason}
          </p>
        )}

        <div className="quick-reasons" aria-label="Common visit reasons">
          {QUICK_REASONS.map((item) => (
            <button
              key={item}
              type="button"
              className={`quick-reason-chip ${
                values.reason === item ? 'quick-reason-chip--active' : ''
              }`}
              onClick={() => onSelectQuickReason(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
