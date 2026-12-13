// These mirror the backend's rules to give instant feedback. They are a
// convenience only: the backend always re-checks everything.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 6;

// Each validator returns an object like { email: 'message' }.
// An empty object means "no problems".
export const validateLogin = ({ email, password }) => {
  const errors = {};

  if (!email.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Enter a valid email address';
  }

  if (!password) {
    errors.password = 'Password is required';
  }

  return errors;
};

export const validateRegister = ({ name, email, password }) => {
  const errors = validateLogin({ email, password });

  if (!name.trim()) {
    errors.name = 'Name is required';
  }
  if (password && password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }

  return errors;
};