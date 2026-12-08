import { useState } from "react";
import { useNavigate } from "react-router";
import { useApp } from "../../state/AppContext.jsx";

/** Create account form */
function RegisterForm() {
  const { register } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(email, displayName, password);
      navigate("/collection");
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="login__heading">
        <h1>Create your account</h1>
        <p className="subtitle">Start building and managing your forms.</p>
      </div>
      <form className="login__form" onSubmit={handleSubmit}>
        {error && (
          <div className="alert--error" role="alert">
            {error}
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="create-email">
            Create Email
          </label>
          <input
            className="input"
            id="create-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="create-display-name">
            Create Display Name
          </label>
          <input
            className="input"
            id="create-display-name"
            name="displayName"
            type="text"
            autoComplete="nickname"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="create-password">
            Create Password
          </label>
          <input
            className="input"
            id="create-password"
            name="password"
            type="password"
            autoComplete="new-password"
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
          {submitting ? "Creating account…" : "Register"}
        </button>
      </form>
    </>
  );
}

export default RegisterForm;
