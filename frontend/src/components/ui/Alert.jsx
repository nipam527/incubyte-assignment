// A red banner for errors that come back from the server.
export default function Alert({ children }) {
  return (
    <div
      role="alert"
      className="border-2 border-stamp bg-stamp/10 px-3 py-2 text-sm text-stamp-dark"
    >
      {children}
    </div>
  );
}