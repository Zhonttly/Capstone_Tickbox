import { Link } from "react-router";
import "../auth/auth.css";

// Error page shown when a user visits a page that is not found
export default function Error404() {
  return (
    <main className="center-page">
      <div className="login">
        <h1 className="gradient-title gradient-title-md">404</h1>
        <div className="subtitle">Page not found.</div>
        <Link className="link-btn" to="/">
          Back to home page
        </Link>
      </div>
    </main>
  );
}
