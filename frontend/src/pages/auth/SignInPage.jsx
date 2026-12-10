import { useState } from "react";
import LoginForm from "./LoginForm.jsx";
import RegisterForm from "./RegisterForm.jsx";
import "./auth.css";

// Sign in / Create account page: toggles between the two forms
function SignInPage() {
  const [tab, setTab] = useState("signin");
  const isSignIn = tab === "signin";

  return (
    <main className="center-page">
      <div className="login">
        <div className="segmented" role="tablist" aria-label="Authentication">
          <button
            type="button"
            role="tab"
            aria-selected={isSignIn}
            className={`segmented_item${isSignIn ? " segmented_item-active" : ""}`}
            onClick={() => setTab("signin")}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isSignIn}
            className={`segmented_item${!isSignIn ? " segmented_item-active" : ""}`}
            onClick={() => setTab("create")}
          >
            Create account
          </button>
        </div>

        {isSignIn ? <LoginForm /> : <RegisterForm />}
      </div>
    </main>
  );
}

export default SignInPage;
