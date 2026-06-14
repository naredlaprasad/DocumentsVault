import { createContext, useContext, useState } from "react";
import { api } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const email = localStorage.getItem("email");
    const isPremium = localStorage.getItem("isPremium") === "true";
    return email ? { email, isPremium } : null;
  });

  function persist(res) {
    localStorage.setItem("token", res.token);
    localStorage.setItem("email", res.email);
    localStorage.setItem("isPremium", String(res.isPremium));
    setUser({ email: res.email, isPremium: res.isPremium });
  }

  async function login(email, password) {
    persist(await api.login(email, password));
  }

  async function register(email, password) {
    persist(await api.register(email, password));
  }

  function logout() {
    localStorage.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
