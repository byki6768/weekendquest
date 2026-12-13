export const metadata = { title: "Offline - Weekend Quest!" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="text-6xl" aria-hidden>
        ☀️
      </div>
      <h1 className="text-2xl font-extrabold">You are offline</h1>
      <p className="max-w-xs text-sm text-muted">
        Weekend Quest! needs a connection to open for the first time. Reconnect and try again.
      </p>
    </main>
  );
}
