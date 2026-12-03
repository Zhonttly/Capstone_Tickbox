import { useState } from "react";
import { useNavigate } from "react-router";
import { useApp } from "../../state/AppContext.jsx";

/** Sign in form */
function LoginForm() {
  const { login } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/collection");
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="login__heading">
        <h1>Welcome back</h1>
        <p className="subtitle">Sign in to build and manage your forms.</p>
      </div>
      <form className="login__form" onSubmit={handleSubmit}>
        {error && (
          <div className="alert--error" role="alert">
            {error}
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="signin-email">
            Email
          </label>
          <input
            className="input"
            id="signin-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="signin-password">
            Password
          </label>
          <input
            className="input"
            id="signin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button
          type="submit"
          className="btn btn--primary btn--block"
          disabled={submitting}
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </>
  );
}

export default LoginForm;
