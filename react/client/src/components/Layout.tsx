import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** The app's page chrome. */
export function Layout({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="min-h-screen bg-ink-50 text-ink-900">
      <header className="border-b border-ink-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-brand-600 text-white">
              A
            </span>
            Demo App
          </Link>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-10">{children}</main>
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-ink-600">
      <span
        aria-hidden
        className="size-4 animate-spin rounded-full border-2 border-ink-300 border-t-brand-600"
      />
      {label}
    </p>
  );
}
