// ============================================================
// Auth Context - Global authentication state
// ============================================================
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setThemeState] = useState('dark');

  // ── Initialize from localStorage ───────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setThemeState(parsedUser.theme || 'dark');
      applyTheme(parsedUser.theme || 'dark');
      // Refresh user data from server
      refreshUser();
    } else {
      setLoading(false);
    }
  }, []);

  const applyTheme = (t) => {
    if (t === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setThemeState(res.data.user.theme || 'dark');
      applyTheme(res.data.user.theme || 'dark');
    } catch (err) {
      // Token invalid - logout
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, user } = res.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    setThemeState(user.theme || 'dark');
    applyTheme(user.theme || 'dark');
    return user;
  };

  const register = async (name, email, password, confirmPassword) => {
    const res = await api.post('/auth/register', { name, email, password, confirmPassword });
    const { token, user } = res.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    applyTheme('dark');
    return user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setThemeState('dark');
    applyTheme('dark');
  };

  const updateUser = (updatedData) => {
    const newUser = { ...user, ...updatedData };
    setUser(newUser);
    localStorage.setItem('user', JSON.stringify(newUser));
    if (updatedData.theme) {
      setThemeState(updatedData.theme);
      applyTheme(updatedData.theme);
    }
  };

  const toggleTheme = async () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    try {
      await api.put('/users/profile', { theme: newTheme });
      updateUser({ theme: newTheme });
    } catch (err) {
      // Update locally even if API fails
      updateUser({ theme: newTheme });
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, theme, toggleTheme, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
