export default function App() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="ticket-wrap w-full max-w-sm">
        <article className="ticket bg-card">
          <div className="p-6">
            <p className="font-mono text-xs uppercase tracking-widest text-stamp">
              Concert
            </p>
            <h1 className="mt-2 font-display text-6xl leading-none">Ticket Stub</h1>
            <p className="mt-3 text-sm">
              Setup works: React, Vite and Tailwind are connected.
            </p>
          </div>

          <div className="ticket-stub flex items-center justify-between border-t-2 border-dashed border-ink px-6">
            <span className="font-display text-4xl">₹499</span>
            <button className="bg-stamp px-4 py-2 font-mono text-sm uppercase tracking-wider text-card hover:bg-stamp-dark">
              Book
            </button>
          </div>
        </article>
      </div>
    </main>
  );
}