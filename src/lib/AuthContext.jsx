import React, { createContext, useState, useContext, useEffect } from 'react';
import { api } from '@/api/client';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = api.auth.getToken();
    if (!token) {
      setIsLoadingAuth(false);
      return;
    }
    try {
      const me = await api.auth.me();
      setUser(me);
      setIsAuthenticated(true);
    } catch {
      api.auth.logout();
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const login = async (email, password) => {
    const { token, user } = await api.auth.login(email, password);
    api.auth.setToken(token);
    setUser(user);
    setIsAuthenticated(true);
    return user;
  };

  const register = async (email, password, full_name) => {
    const { token, user } = await api.auth.register(email, password, full_name);
    api.auth.setToken(token);
    setUser(user);
    setIsAuthenticated(true);
    return user;
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    setUser(null);
    setIsAuthenticated(false);
    window.location.href = '/';
  };

  const updateMe = async (data) => {
    const updated = await api.auth.updateMe(data);
    setUser(updated);
    return updated;
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      login,
      register,
      logout,
      updateMe,
      checkAuth,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
