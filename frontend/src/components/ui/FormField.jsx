import { useId } from 'react';

// A labelled input with an optional error message. useId links the label
// and the error text to the input, so screen readers announce them.
export default function FormField({ label, error, type = 'text', ...inputProps }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block font-mono text-xs uppercase tracking-widest"
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full border-2 bg-card px-3 py-2 font-mono text-sm focus:outline-none focus:ring-4 focus:ring-mustard ${
          error ? 'border-stamp' : 'border-ink'
        }`}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-stamp">
          {error}
        </p>
      )}
    </div>
  );
}