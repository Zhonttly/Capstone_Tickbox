/** Create account form (skeleton: no state, API, or validation yet) */
function RegisterForm() {
  return (
    <>
      <div className="login__heading">
        <h1>Create your account</h1>
        <p className="subtitle">Start building and managing your forms.</p>
      </div>
      <form className="login__form" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label className="label" htmlFor="create-email">Create Email</label>
          <input className="input" id="create-email" type="email" />
        </div>
        <div className="field">
          <label className="label" htmlFor="create-display-name">Create Display Name</label>
          <input className="input" id="create-display-name" type="text" />
        </div>
        <div className="field">
          <label className="label" htmlFor="create-password">Create Password</label>
          <input className="input" id="create-password" type="password" />
        </div>
        <button type="submit" className="btn btn--primary btn--block">
          Register
        </button>
      </form>
    </>
  );
}

export default RegisterForm;
