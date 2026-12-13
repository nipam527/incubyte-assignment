const VARIANTS = {
  primary: 'bg-stamp text-card hover:bg-stamp-dark',
  dark: 'bg-ink text-card hover:bg-stamp',
  outline: 'border-2 border-ink bg-transparent text-ink hover:bg-ink hover:text-card',
  // For use on dark backgrounds such as the navbar.
  light: 'border-2 border-card bg-transparent text-card hover:bg-card hover:text-ink',
};

// A button in one of four styles. Any normal button prop (type, onClick,
// disabled...) passes straight through.
export default function Button({ variant = 'primary', className = '', ...props }) {
  return (
    <button
      className={`px-4 py-2 font-mono text-sm uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}