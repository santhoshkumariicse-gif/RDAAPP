import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import socketService from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user from stored token on first mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      api.get('/auth/me')
        .then(({ data }) => {
          setUser(data.user);
          setProfile(data.profile);
          socketService.connect(data.user.id);
        })
        .catch(() => {
          localStorage.removeItem('token');
          delete api.defaults.headers.common['Authorization'];
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    setUser(data.user);
    // Fetch full profile
    const meRes = await api.get('/auth/me');
    setProfile(meRes.data.profile);
    socketService.connect(data.user.id);
    return data.user;
  }, []);

  const azureLogin = useCallback(async (token) => {
    const { data } = await api.post('/auth/azure/login', { token });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    setUser(data.user);
    const meRes = await api.get('/auth/me');
    setProfile(meRes.data.profile);
    socketService.connect(data.user.id);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  }, []);

  const registerMobile = useCallback(async (phone) => {
    const { data } = await api.post('/auth/register-mobile', { phone });
    return data;
  }, []);

  const verifyOtp = useCallback(async (payload) => {
    const { data } = await api.post('/auth/verify-otp', payload);
    localStorage.setItem('token', data.token);
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    setUser(data.user);
    const meRes = await api.get('/auth/me');
    setProfile(meRes.data.profile);
    socketService.connect(data.user.id);
    return data.user;
  }, []);

  const loginMobile = useCallback(async (phone) => {
    const { data } = await api.post('/auth/login-mobile', { phone });
    return data;
  }, []);

  const verifyLoginOtp = useCallback(async (phone, otp) => {
    const { data } = await api.post('/auth/verify-login-otp', { phone, otp });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    setUser(data.user);
    const meRes = await api.get('/auth/me');
    setProfile(meRes.data.profile);
    socketService.connect(data.user.id);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    // Attempt server-side logout so JWT is blacklisted if backend is reachable.
    api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    socketService.disconnect();
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    setProfile(data.profile);
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, azureLogin, register, registerMobile, verifyOtp, loginMobile, verifyLoginOtp, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
