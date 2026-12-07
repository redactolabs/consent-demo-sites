import { Link } from "react-router-dom";

import { Layout } from "../components/Layout";
import { useSession } from "../session/session";

export function Home() {
  const session = useSession();

  return (
    <Layout
      actions={
        session ? (
          <Link to="/dashboard" className="btn-secondary">
            Dashboard
          </Link>
        ) : (
          <Link to="/signup" className="btn-primary">
            Sign up
          </Link>
        )
      }
    >
      <section className="max-w-2xl">
        <p className="text-sm font-medium text-brand-700">Demo App</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Sign up, see your account, log out.
        </h1>
        <p className="mt-4 text-ink-600">
          This sample app stands in for a Redacto customer's product. Sign up with any name and
          email to open your dashboard. There is no password: it's a demo login.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={session ? "/dashboard" : "/signup"} className="btn-primary">
            {session ? "Go to your dashboard" : "Sign up"}
          </Link>
        </div>
      </section>
    </Layout>
  );
}
