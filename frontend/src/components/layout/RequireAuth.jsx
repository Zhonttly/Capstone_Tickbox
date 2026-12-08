import { Navigate, Outlet } from "react-router";
import { useApp } from "../../state/AppContext.jsx";

/** Layout route that sends signed-out visitors to the sign-in page */
export default function RequireAuth() {
  const { token } = useApp();
  return token ? <Outlet /> : <Navigate to="/signin" replace />;
}
