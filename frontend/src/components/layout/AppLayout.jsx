import { Outlet } from "react-router";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";

/** Shared page shell: navbar, routed page content, footer */
export default function AppLayout() {
  return (
    <>
      <Navbar />
      <div className="app__main">
        <Outlet />
      </div>
      <Footer />
    </>
  );
}
