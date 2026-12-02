/** Sign in form (skeleton: no state, API, or validation yet) */
function LoginForm() {
  return (
    <>
      <div className="login__heading">
        <h1>Welcome back</h1>
        <p className="subtitle">Sign in to build and manage your forms.</p>
      </div>
      <form className="login__form" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label className="label" htmlFor="signin-email">Email</label>
          <input className="input" id="signin-email" type="email" />
        </div>
        <div className="field">
          <label className="label" htmlFor="signin-password">Password</label>
          <input className="input" id="signin-password" type="password" />
        </div>
        <button type="submit" className="btn btn--primary btn--block">
          Sign in
        </button>
      </form>
    </>
  );
}

export default LoginForm;
