// Client-side checks give instant feedback. The API validates everything again,
// so these mirror the server rules but are not the security boundary.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PASSWORD_BYTES = 72;

function validateEmail(email) {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address';
  return null;
}

/** Returns { field: message } for every invalid field. Empty object = valid. */
export function validateLogin({ email, password }) {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister({ name, email, password, confirmPassword }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Name is required';
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    errors.password = 'Password is too long';
  }
  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export function isHttpUrl(value) {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** Form values are strings; returns errors for the subscription form. */
export function validateSubscription(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'Name is required';

  if (values.cost === '') {
    errors.cost = 'Cost is required';
  } else if (Number.isNaN(Number(values.cost))) {
    errors.cost = 'Cost must be a number';
  } else if (Number(values.cost) < 0) {
    errors.cost = 'Cost cannot be negative';
  }

  if (!values.billingCycle) errors.billingCycle = 'Billing cycle is required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.nextRenewalDate)) {
    errors.nextRenewalDate = 'Pick the next renewal date';
  }
  if (values.url.trim() && !isHttpUrl(values.url.trim())) {
    errors.url = 'Enter a valid http(s) URL';
  }
  return errors;
}
