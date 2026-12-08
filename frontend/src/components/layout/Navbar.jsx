import { NavLink, useNavigate } from "react-router";
import { useApp } from "../../state/AppContext.jsx";

const SIGNED_IN_LINKS = [
  { to: "/forms/new", label: "New form" },
  { to: "/collection", label: "Collection" },
];

const linkClass = ({ isActive }) =>
  `navbar__link${isActive ? " navbar__link--active" : ""}`;

/** Sticky top navigation bar. New form / Collection only show when signed in. */
export default function Navbar() {
  const { token, logout } = useApp();
  const navigate = useNavigate();

  function handleSignOut() {
    logout();
    navigate("/signin");
  }

  return (
    <header className="navbar">
      <NavLink to="/" className="navbar__brand">
        <span className="navbar__logo">
          <span className="material-symbols-outlined" aria-hidden="true">
            notes
          </span>
        </span>
        Tickbox
      </NavLink>
      <nav className="navbar__links" aria-label="Main">
        {token &&
          SIGNED_IN_LINKS.map(({ to, label }) => (
            <NavLink key={to} to={to} className={linkClass}>
              {label}
            </NavLink>
          ))}
        {token ? (
          <button type="button" className="navbar__link" onClick={handleSignOut}>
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
