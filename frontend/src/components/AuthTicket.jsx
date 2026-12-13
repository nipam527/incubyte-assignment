// The ticket layout shared by the login and register pages: a dark header
// strip, the form, and a tear-off stub at the bottom for the footer link.
export default function AuthTicket({ title, subtitle, footer, children }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="ticket-wrap w-full max-w-md">
        <section className="ticket bg-card" style={{ '--stub-h': '76px' }}>
          <header className="flex items-center justify-between bg-ink px-6 py-2 font-mono text-xs uppercase tracking-[0.3em] text-card">
            <span>Ticket Stub</span>
            <span>Admit one</span>
          </header>

          <div className="px-6 pb-6 pt-5">
            <h1 className="font-display text-5xl leading-none">{title}</h1>
            <p className="mt-2 text-sm">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>

          <footer className="ticket-stub flex items-center justify-center border-t-2 border-dashed border-ink px-6 text-center font-mono text-sm">
            {footer}
          </footer>
        </section>
      </div>
    </main>
  );
}