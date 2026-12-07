// Sign-up: log in to our own backend, keep the session, go to the dashboard.

import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { login } from "../api/backend";
import { ErrorPanel } from "../components/ErrorPanel";
import { Layout } from "../components/Layout";
import { lastSessionEnd, setSession } from "../session/session";

interface SignUpInput {
  name: string;
  email: string;
}

export function SignUp() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sessionExpired] = useState(() => lastSessionEnd() === "expired");

  const signUp = useMutation({
    mutationFn: (input: SignUpInput) => login(input.email, input.name),
    onSuccess: ({ session_token, user }) => {
      setSession({ sessionToken: session_token, user });
      navigate("/dashboard", { replace: true });
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    signUp.mutate({ name: name.trim(), email: email.trim() });
  };

  return (
    <Layout>
      <div className="mx-auto max-w-md">
        <div className="card">
          <h1 className="text-2xl font-bold">Create your account</h1>
          <p className="mt-1 text-sm text-ink-600">
            Demo login: no password. Use any address, e.g. you@example.com.
          </p>

          {sessionExpired && (
            <p role="status" className="mt-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-700">
              Your session ended (the server forgot it, or it expired). Sign up again to continue.
            </p>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-ink-700">
                Name
              </label>
              <input
                id="name"
                className="field"
                autoComplete="name"
                placeholder="Your name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-ink-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                className="field"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            {signUp.isError && <ErrorPanel title="Could not sign you up" error={signUp.error} />}

            <button type="submit" className="btn-primary w-full" disabled={signUp.isPending}>
              {signUp.isPending ? "Creating your account…" : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-600">
            <Link to="/" className="text-brand-700 hover:underline">
              Back to home
            </Link>
          </p>
        </div>
      </div>
    </Layout>
  );
}
