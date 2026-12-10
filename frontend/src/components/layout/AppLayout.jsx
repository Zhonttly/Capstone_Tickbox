import { Outlet } from "react-router";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import "./layout.css";

// Shared page shell: navbar, routed page content, footer
export default function AppLayout() {
  return (
    <>
      <Navbar />
      <div className="app_main">
        <Outlet />
      </div>
      <Footer />
    </>
  );
}
