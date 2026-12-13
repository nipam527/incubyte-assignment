import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import Button from './ui/Button';

// NavLink tells us whether it points at the current page, so we can highlight it.
const linkClass = ({ isActive }) =>
  `block px-3 py-2 font-mono text-sm uppercase tracking-wider transition-colors ${
    isActive ? 'bg-card text-ink' : 'text-card hover:bg-card/15'
  }`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    closeMenu();
    logout(); // the route guard then sends the user to /login
  };

  // The Admin link only appears for admins. This is for convenience: the
  // real protection is the backend, which checks the role on every request.
  const links = [
    { to: '/', label: 'Events', end: true },
    { to: '/bookings', label: 'My Bookings' },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  return (
    <header className="border-b-4 border-stamp bg-ink text-card">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-y-3 px-4 py-3"
      >
        <Link
          to="/"
          onClick={closeMenu}
          className="font-display text-3xl leading-none tracking-wide"
        >
          Ticket<span className="text-stamp">Stub</span>
        </Link>

        {/* The menu button only exists on small screens */}
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="border-2 border-card px-3 py-1 font-mono text-xs uppercase tracking-wider md:hidden"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <div
          id="main-menu"
          className={`${
            menuOpen ? 'flex' : 'hidden'
          } w-full flex-col gap-3 md:flex md:w-auto md:flex-row md:items-center md:gap-6`}
        >
          <ul className="flex flex-col md:flex-row md:gap-1">
            {links.map(({ to, label, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} onClick={closeMenu} className={linkClass}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between gap-3 border-t border-card/20 pt-3 md:border-0 md:pt-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider">
                {user.name}
              </span>
              <span
                className={`px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest ${
                  isAdmin ? 'bg-mustard text-ink' : 'border border-card'
                }`}
              >
                {user.role}
              </span>
            </div>
            <Button variant="light" onClick={handleLogout} className="py-1">
              Log out
            </Button>
          </div>
        </div>
      </nav>
    </header>
  );
}