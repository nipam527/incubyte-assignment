import { useAuth } from '../context/useAuth';

export default function PlaceholderPage({ title }) {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="font-display text-6xl">{title}</h1>
      <p className="font-mono text-sm">
        {isAuthenticated ? `Signed in as ${user.name} (${user.role})` : 'Not signed in'}
      </p>
      {isAuthenticated && (
        <button
          onClick={logout}
          className="bg-ink px-4 py-2 font-mono text-sm uppercase tracking-wider text-card hover:bg-stamp"
        >
          Log out
        </button>
      )}
    </main>
  );
}