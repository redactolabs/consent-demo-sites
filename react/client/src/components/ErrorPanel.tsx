import { BackendError } from "../api/backend";

interface ErrorPanelProps {
  title: string;
  error: unknown;
  onRetry?: () => void;
  retryLabel?: string;
}

/** Shows a failure with the backend's own message, its HTTP status and a hint. */
export function ErrorPanel({ title, error, onRetry, retryLabel = "Try again" }: ErrorPanelProps) {
  const message = error instanceof Error ? error.message : String(error);
  const backend = error instanceof BackendError ? error : undefined;
  const hint = backend ? hintFor(backend) : undefined;

  return (
    <div role="alert" className="rounded-xl border border-danger-200 bg-danger-50 p-4 text-sm">
      <p className="font-semibold text-danger-800">{title}</p>
      <p className="mt-1 text-danger-700">
        {message}
        {backend && backend.status > 0 && (
          <span className="text-danger-600"> (HTTP {backend.status})</span>
        )}
      </p>

      {hint && <p className="mt-3 text-ink-700">{hint}</p>}

      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          {retryLabel}
        </button>
      )}
    </div>
  );
}

function hintFor(error: BackendError): string | undefined {
  if (error.status === 0) {
    return "Start the server (cd server && npm run dev) and check VITE_BACKEND_URL in client/.env.";
  }
  if (error.status === 401) return "Your session ended. Sign up again.";
  return undefined;
}
