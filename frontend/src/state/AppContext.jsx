import { createContext, useContext, useState } from "react";
import { apiFetch } from "../api/client.js";

const AppContext = createContext(null);

// POST credentials to an auth endpoint and return the token (plain text).
const authenticate = (path, body) =>
  apiFetch(`/users/${path}`, { method: "POST", body });

export function AppProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  // Log in the user
  async function login(email, password) {
    const token = await authenticate("login", { email, password });
    setToken(token);
    setUser({ email });
  }

  // Create an account and sign the user in
  async function register(email, displayName, password) {
    const token = await authenticate("register", {
      email,
      displayName,
      password,
    });
    setToken(token);
    setUser({ email, displayName });
  }

  // Logout: clear the token and user
  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AppContext.Provider value={{ token, user, login, register, logout }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within an AppProvider");
  return ctx;
}
