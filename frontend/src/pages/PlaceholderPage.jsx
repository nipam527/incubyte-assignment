import { useAuth } from '../context/useAuth';
// Temporary page body, replaced one page at a time in the next steps.
export default function PlaceholderPage({ title }) {
  return (
    <section>
      <h1 className="font-display text-6xl leading-none">{title}</h1>
      <p className="mt-2 font-mono text-sm">This page is built in a later step.</p>
    </section>
  );
}