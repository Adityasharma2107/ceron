"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { AUTH_TOKEN_STORAGE_KEY } from "@/lib/api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function LoginPage() {
  const router = useRouter();
  const [bootstrapRequired, setBootstrapRequired] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void fetch(`${API_BASE_URL}/api/v1/auth/status`)
      .then((response) => response.json())
      .then((status) => setBootstrapRequired(status.bootstrap_required))
      .catch(() => setError("Unable to reach the Ceron API."));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/auth/${bootstrapRequired ? "bootstrap" : "login"}`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) },
      );
      if (!response.ok) throw new Error();
      const session = await response.json();
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, session.token);
      router.replace("/dashboard");
    } catch {
      setError("Sign-in failed. Use a valid username and password of at least 12 characters.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
        <p className="ceron-technical text-xs text-primary">CERON / LOCAL ACCESS</p>
        <h1 className="mt-2 text-2xl font-semibold">{bootstrapRequired ? "Create the first administrator" : "Sign in to Ceron"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Local operator sessions expire after 24 hours.</p>
        <label className="mt-6 grid gap-2 text-sm">Username<input required minLength={3} value={username} onChange={(event) => setUsername(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3" /></label>
        <label className="mt-4 grid gap-2 text-sm">Password<input required minLength={12} type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3" /></label>
        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        <button disabled={submitting} className="mt-6 h-10 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground disabled:opacity-50">{submitting ? "Working..." : bootstrapRequired ? "Create administrator" : "Sign in"}</button>
      </form>
    </main>
  );
}
