import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

const AuthContext = createContext();

export const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [activeAccount, setActiveAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("token");

    if (urlToken) {
      localStorage.setItem("token", urlToken);
      window.history.replaceState({}, document.title, window.location.pathname);
      checkAuth(urlToken);
    } else {
      const token = localStorage.getItem("token");
      if (token) {
        checkAuth(token);
      } else {
        setLoading(false);
      }
    }
  }, []);

  const checkAuth = async (token) => {
    try {
      const response = await axios.get(`${API_URL}/gmail/user`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(response.data);
      await fetchAccounts(token);
    } catch (error) {
      localStorage.removeItem("token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async (token) => {
    try {
      const res = await axios.get(`${API_URL}/gmail/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const accountsData = Array.isArray(res.data) ? res.data : [res.data];
      setAccounts(accountsData);
      if (accountsData.length > 0 && !activeAccount) {
        setActiveAccount(accountsData[0]);
      }
    } catch (err) {
      console.error("Fetch accounts error:", err);
    }
  };

  const login = (token, email) => {
    localStorage.setItem("token", token);
    checkAuth(token);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setAccounts([]);
    setActiveAccount(null);
  };

  const switchAccount = (accountId) => {
    const acc = accounts.find((a) => a.id === accountId);
    if (acc) setActiveAccount(acc);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accounts,
        activeAccount,
        loading,
        login,
        logout,
        switchAccount,
        refreshAccounts: () => fetchAccounts(localStorage.getItem("token")),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
