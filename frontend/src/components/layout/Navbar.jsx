import { NavLink } from "react-router";

const LINKS = [
  { to: "/forms/new", label: "New form" },
  { to: "/collection", label: "Collection" },
  { to: "/signin", label: "Sign in" },
];

/** Sticky top navigation bar**/
export default function Navbar() {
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
        {LINKS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `navbar__link${isActive ? " navbar__link--active" : ""}`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
