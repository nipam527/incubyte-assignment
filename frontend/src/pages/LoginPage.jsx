import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthTicket from '../components/AuthTicket';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import FormField from '../components/ui/FormField';
import { useAuth } from '../context/useAuth';
import { validateLogin } from '../lib/validators';

export default function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // One handler for every input: the input's "name" decides which value changes.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');

    const found = validateLogin(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      // Nothing more to do: once the session exists, GuestRoute redirects
      // to the page the user originally wanted (or the home page).
    } catch (err) {
      setServerError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthTicket
      title="Log in"
      subtitle="Welcome back. Your next event is waiting."
      footer={
        <span>
          New here?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-bold text-stamp underline underline-offset-4 hover:text-stamp-dark"
          >
            Get your ticket
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}

        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Checking...' : 'Log in'}
        </Button>
      </form>
    </AuthTicket>
  );
}