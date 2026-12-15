const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter.';
  }
  if (!/\d/.test(password)) {
    return 'Password must contain at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must contain at least one special character.';
  }
  return '';
}

function validateSignup(body = {}) {
  const errors = [];
  const name =
    typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const confirmPassword =
    typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

  if (!name || name.length < 2 || name.length > 100) {
    errors.push({
      field: 'name',
      message: 'Full name must be between 2 and 100 characters.',
    });
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push({
      field: 'email',
      message: 'Please enter a valid email address.',
    });
  }

  if (!PHONE_REGEX.test(phone)) {
    errors.push({
      field: 'phone',
      message: 'Please enter a valid 10-digit Indian mobile number starting with 6-9.',
    });
  }

  const passwordIssue = validatePasswordStrength(password);
  if (passwordIssue) {
    errors.push({
      field: 'password',
      message: passwordIssue,
    });
  }

  if (!confirmPassword || confirmPassword !== password) {
    errors.push({
      field: 'confirmPassword',
      message: 'Confirm password must match password.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { name, email, phone, password },
  };
}

function validateLogin(body = {}) {
  const errors = [];
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.push({
      field: 'email',
      message: 'Please enter a valid email address.',
    });
  }

  if (!password) {
    errors.push({
      field: 'password',
      message: 'Password is required.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { email, password },
  };
}

function validateProfileUpdate(body = {}) {
  const errors = [];
  const privilegedFields = ['role', 'isActive', 'password', 'email', 'refreshTokens', '_id'];
  for (const field of privilegedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      errors.push({
        field,
        message: `Field "${field}" cannot be modified through profile update.`,
      });
    }
  }

  const name =
    typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

  if (!name || name.length < 2 || name.length > 100) {
    errors.push({
      field: 'name',
      message: 'Full name must be between 2 and 100 characters.',
    });
  }

  if (!PHONE_REGEX.test(phone)) {
    errors.push({
      field: 'phone',
      message: 'Please enter a valid 10-digit Indian mobile number starting with 6-9.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { name, phone },
  };
}

module.exports = {
  validateSignup,
  validateLogin,
  validateProfileUpdate,
  validatePasswordStrength,
};
