import { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('govtschemeeligibility_token') || localStorage.getItem('schemesaathi_token') || null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMe = async () => {
      if (token) {
        try {
          const res = await authApi.getMe();
          if (res.data.success) {
            setUser(res.data.user);
          }
        } catch (err) {
          console.warn('Session check failed or expired, clearing token.');
          logout();
        }
      }
      setIsLoading(false);
    };

    fetchMe();
  }, [token]);

  const login = async (identifier, password) => {
    try {
      const res = await authApi.login({ identifier, password });
      if (res.data.success) {
        setToken(res.data.token);
        setUser(res.data.user);
        localStorage.setItem('govtschemeeligibility_token', res.data.token);
        localStorage.setItem('schemesaathi_token', res.data.token);
        return res.data;
      }
    } catch (err) {
      throw new Error(err.response?.data?.message || err.message || 'Login failed');
    }
  };

  const register = async (formData) => {
    const res = await authApi.register(formData);
    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('govtschemeeligibility_token', res.data.token);
      localStorage.setItem('schemesaathi_token', res.data.token);
      return res.data;
    }
    throw new Error(res.data.message || 'Registration failed');
  };

  const googleLogin = async (data) => {
    const res = await authApi.googleAuth(data);
    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('govtschemeeligibility_token', res.data.token);
      localStorage.setItem('schemesaathi_token', res.data.token);
      return res.data;
    }
    throw new Error(res.data.message || 'Google authentication failed');
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('govtschemeeligibility_token');
    localStorage.removeItem('schemesaathi_token');
  };

  const updateUser = (updatedUser) => {
    setUser((prev) => ({ ...prev, ...updatedUser }));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        googleLogin,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
