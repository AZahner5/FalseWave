"use client";

import { FormEvent, useState } from "react";

type Status = "idle" | "saving" | "subscribed" | "already" | "error";

export function MailingList() {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, company }),
      });
      const data = (await response.json()) as { ok?: boolean; status?: string; error?: string };
      if (!response.ok) {
        setStatus("error");
        setMessage(data.error || "Could not save that signup. Try again.");
        return;
      }
      if (data.status === "already") {
        setStatus("already");
        setMessage("That email is already on the list.");
        return;
      }
      setStatus("subscribed");
      setMessage("You are on the list. Release notes will go to that address.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Could not save that signup. Try again.");
    }
  }

  return (
    <form className="mail-form" onSubmit={onSubmit} noValidate>
      <label className="sr-only" htmlFor="release-email">
        Email address
      </label>
      <input
        id="release-email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="Email address"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <div className="hp" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input
          id="company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={company}
          onChange={(event) => setCompany(event.target.value)}
        />
      </div>
      <button className="btn" type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Saving" : "Get release updates"}
      </button>
      {message ? (
        <p className={status === "error" ? "form-note is-error" : "form-note"} role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
