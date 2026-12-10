import { NavLink, useNavigate } from "react-router";
import { useApp } from "../../state/AppContext.jsx";

const SIGNED_IN_LINKS = [{ to: "/forms/new", label: "New form" }];

const linkClass = ({ isActive }) =>
  `navbar_link${isActive ? " navbar_link-active" : ""}`;

// Sticky top navigation bar. New form only shows when signed in; Collection is always visible.
export default function Navbar() {
  const { token, logout } = useApp();
  const navigate = useNavigate();

  function handleSignOut() {
    logout();
    navigate("/signin");
  }

  return (
    <header className="navbar">
      {/* Brand */}
      <NavLink to="/" className="navbar_brand">
        <span className="navbar_logo">
          <span className="material-symbols-outlined" aria-hidden="true">
            notes
          </span>
        </span>
        Tickbox
      </NavLink>
      {/* Navigation Links */}
      <nav className="navbar_links" aria-label="Main">
        {/* Signed-In Links */}
        {token &&
          SIGNED_IN_LINKS.map(({ to, label }) => (
            <NavLink key={to} to={to} className={linkClass}>
              {label}
            </NavLink>
          ))}
        <NavLink to="/collection" className={linkClass}>
          Collection
        </NavLink>
        {/* Sign In / Sign Out */}
        {token ? (
          <button type="button" className="navbar_link" onClick={handleSignOut}>
            Sign out
          </button>
        ) : (
          <NavLink to="/signin" className={linkClass}>
            Sign in
          </NavLink>
        )}
      </nav>
    </header>
  );
}
