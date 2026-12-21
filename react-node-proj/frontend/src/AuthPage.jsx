import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./AuthPage.css";

export default function AuthPage({ mode }) {
  const isSignup = mode === "signup";
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  function update(event) {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (isSignup && form.password !== form.confirm) {
      setError("Those passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${isSignup ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not complete your request.");
      window.dispatchEvent(new Event("blogs:auth-changed"));
      navigate("/");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel glass-panel">
        <span className="eyebrow"><span className="eyebrow-dot" /> Your writing space</span>
        <h1>{isSignup ? "Begin with an idea." : "Good to see you."}</h1>
        <p className="auth-intro">{isSignup ? "Create an account to join the conversation." : "Sign in to return to your stories."}</p>
        <form className="auth-form" onSubmit={submit}>
          {isSignup && <label>Your name<input autoComplete="name" name="name" value={form.name} onChange={update} required minLength={2} maxLength={80} placeholder="How should we call you?" /></label>}
          <label>Email address<input autoComplete="email" name="email" type="email" value={form.email} onChange={update} required maxLength={254} placeholder="you@example.com" /></label>
          <label>Password<input autoComplete={isSignup ? "new-password" : "current-password"} name="password" type="password" value={form.password} onChange={update} required minLength={isSignup ? 10 : 1} maxLength={128} placeholder={isSignup ? "At least 10 characters" : "Your password"} /></label>
          {isSignup && <label>Confirm password<input autoComplete="new-password" name="confirm" type="password" value={form.confirm} onChange={update} required minLength={10} maxLength={128} placeholder="Enter it once more" /></label>}
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-submit glass-button" type="submit" disabled={busy}>{busy ? "One moment…" : isSignup ? "Create account" : "Log in"} <span aria-hidden="true">↗</span></button>
        </form>
        <p className="auth-switch">{isSignup ? "Already have an account?" : "New here?"} <Link to={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create an account"}</Link></p>
      </section>
    </main>
  );
}
