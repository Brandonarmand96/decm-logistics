import { type FormEvent, useState } from "react";
import { login, type Session } from "../api";

export function Login({ onLogin }: { onLogin: (s: Session) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      onLogin(await login(String(form.get("email")), String(form.get("password"))));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <section>
        <a className="logo" href="/" aria-label="DECM Nexus home">
          <img src="/logo-globe.png" alt="" width="58" height="52" />
          <img src="/logo-word.png" alt="DECM Nexus Integrated Logistics and Consulting Ltd" width="190" height="32" />
        </a>
        <h1>Sign in</h1>
        <p>See your shipments, documents and costs.</p>
        <form onSubmit={submit}>
          <label>Email<input name="email" type="email" required autoComplete="username" /></label>
          <label>Password<input name="password" type="password" required minLength={8} autoComplete="current-password" /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn big" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
        </form>
        <p>No login yet? Ask your coordinator to set one up.</p>
        <a className="strong-link" href="/">Back to the website</a>
      </section>
      <div className="login-side" aria-hidden="true" />
    </main>
  );
}
