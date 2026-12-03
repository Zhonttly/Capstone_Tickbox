import { createContext, useContext, useState } from "react";

const AppContext = createContext(null);

// POST credentials to an auth endpoint and return the token.
// The backend returns the JWT (or the error message) as plain text.
async function authenticate(path, body) {
  const res = await fetch(`/api/users/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(text || "Something went wrong.");
  return text;
}

export function AppProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  // Login the user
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
