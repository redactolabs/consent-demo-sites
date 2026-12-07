import { useQuery } from "@tanstack/react-query";

import { getMe } from "../api/backend";
import { ErrorPanel } from "../components/ErrorPanel";
import { Layout, Spinner } from "../components/Layout";
import type { Session } from "../session/session";
import { signOut } from "../session/signOut";

export function Dashboard({ session }: { session: Session }) {
  // Asks the backend who is signed in, so a session the server forgot (it keeps
  // them in memory) ends here with a 401.
  const me = useQuery({
    queryKey: ["me", session.sessionToken],
    queryFn: () => getMe(session.sessionToken),
  });

  return (
    <Layout
      actions={
        // Clearing the session sends this page home (see RequireSession).
        <button type="button" className="btn-secondary" onClick={() => void signOut()}>
          Log out
        </button>
      }
    >
      {me.isPending && <Spinner label="Loading your account…" />}

      {me.isError && (
        <ErrorPanel
          title="Could not load your account"
          error={me.error}
          onRetry={() => void me.refetch()}
        />
      )}

      {me.isSuccess && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold">Welcome, {me.data.name}</h1>

          <section className="card">
            <h2 className="font-semibold">Your account</h2>
            <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-ink-500">Name</dt>
              <dd>{me.data.name}</dd>
              <dt className="text-ink-500">Email</dt>
              <dd className="break-all">{me.data.email}</dd>
              <dt className="text-ink-500">User ID</dt>
              <dd>
                <code className="rounded bg-ink-50 px-1 py-0.5 text-xs break-all">
                  {me.data.id}
                </code>
              </dd>
            </dl>
          </section>
        </div>
      )}
    </Layout>
  );
}
