"use client";

import { FormEvent, useEffect, useState } from "react";

function tokenFromHash(): string {
  const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
  return new URLSearchParams(hash).get("token")?.trim() ?? "";
}

export function AdminSetup() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setToken(tokenFromHash());
    setReady(true);
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirm }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error || "Could not save that password.");
        return;
      }
      window.location.replace("/admin");
    } catch {
      setError("Could not save that password.");
    } finally {
      setPending(false);
    }
  }

  if (!ready) {
    return (
      <section className="admin-card admin-locked">
        <p className="admin-kicker">Private</p>
        <h1>Password setup</h1>
        <p>Checking the setup link…</p>
      </section>
    );
  }

  if (!token) {
    return (
      <section className="admin-card admin-locked">
        <p className="admin-kicker">Private</p>
        <h1>Setup locked</h1>
        <p>Open the one-time setup link that includes the token in the URL fragment.</p>
      </section>
    );
  }

  return (
    <section className="admin-card admin-login">
      <p className="admin-kicker">Private</p>
      <h1>Choose a password</h1>
      <p>Use at least 12 characters, with letters and a number. Confirm it once.</p>
      <form onSubmit={onSubmit}>
        <label htmlFor="setup-password">Password</label>
        <input
          id="setup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <label htmlFor="setup-confirm">Confirm password</label>
        <input
          id="setup-confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
        />
        {error ? <p className="admin-error">{error}</p> : null}
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save password"}
        </button>
      </form>
    </section>
  );
}
