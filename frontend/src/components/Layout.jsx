import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

// The frame around every logged-in page. <Outlet /> is where the current
// page appears.
export default function Layout() {
  return (
    <div className="min-h-screen">
      {/* Lets keyboard users jump past the navbar. Visible only when focused. */}
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-mustard focus:px-3 focus:py-2 focus:font-mono focus:text-sm"
      >
        Skip to content
      </a>

      <Navbar />

      <main id="content" className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}