import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthTicket from '../components/AuthTicket';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import FormField from '../components/ui/FormField';
import { useAuth } from '../context/useAuth';
import { MIN_PASSWORD_LENGTH, validateRegister } from '../lib/validators';

export default function RegisterPage() {
  const { register } = useAuth();
  const location = useLocation();

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');

    const found = validateRegister(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      // Registers, then logs in automatically. GuestRoute then redirects.
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
    } catch (err) {
      setServerError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <AuthTicket
      title="Get your ticket"
      subtitle="Create an account to book events in seconds."
      footer={
        <span>
          Already have one?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-bold text-stamp underline underline-offset-4 hover:text-stamp-dark"
          >
            Log in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}

        <FormField
          label="Name"
          name="name"
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
        />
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
          label={`Password (min ${MIN_PASSWORD_LENGTH} characters)`}
          name="password"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Creating...' : 'Create account'}
        </Button>
      </form>
    </AuthTicket>
  );
}