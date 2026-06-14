import { useState } from "react";
import { useAuth } from "../api/auth.jsx";

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="brand" style={{ marginBottom: 18 }}>
          <span className="mark">DV</span> DocVault
        </div>
        <h1>{mode === "login" ? "Welcome back" : "Create account"}</h1>
        <p className="tag">Never miss an expiry date again.</p>

        <form onSubmit={submit}>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} required
            onChange={(e) => setEmail(e.target.value)} />

          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} required minLength={6}
            onChange={(e) => setPassword(e.target.value)} />

          {error && <div className="error">{error}</div>}

          <button className="btn-primary" type="submit" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Sign up"}
          </button>
        </form>

        <p style={{ marginTop: 18, color: "var(--ink-soft)" }}>
          {mode === "login" ? "No account yet? " : "Already have an account? "}
          <button className="link" type="button"
            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? "Sign up" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
