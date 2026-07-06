import { createContext, useContext, useState, useEffect, useCallback } from "react";
import * as authService from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("lofa_user");
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      // The httpOnly cookie (if any) is sent automatically by the browser - so we
      // always attempt to fetch the current user rather than gating on localStorage,
      // which is now just a display cache and no longer the source of truth for auth.
      try {
        const { user: freshUser } = await authService.getMe();
        setUser(freshUser);
        localStorage.setItem("lofa_user", JSON.stringify(freshUser));
      } catch (err) {
        localStorage.removeItem("lofa_token");
        localStorage.removeItem("lofa_user");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authService.loginUser({ email, password });
    localStorage.setItem("lofa_token", data.token);
    localStorage.setItem("lofa_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (name, email, password, businessName) => {
    const data = await authService.registerUser({ name, email, password, businessName });
    localStorage.setItem("lofa_token", data.token);
    localStorage.setItem("lofa_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }, []);

  const joinTeam = useCallback(async (token, name, password) => {
    const data = await authService.registerViaInvite(token, { name, password });
    localStorage.setItem("lofa_token", data.token);
    localStorage.setItem("lofa_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logoutUser(); // clears the httpOnly cookie server-side
    } catch (err) {
      // even if the network call fails, still clear local state below
    }
    localStorage.removeItem("lofa_token");
    localStorage.removeItem("lofa_user");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, joinTeam, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
