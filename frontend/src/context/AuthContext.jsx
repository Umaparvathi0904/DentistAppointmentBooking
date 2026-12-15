import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  loginPatientApi,
  logoutPatientApi,
  refreshSessionApi,
  setAccessToken,
  setAuthFailureHandler,
  signupPatientApi,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const clearSessionState = useCallback(() => {
    setAccessToken('');
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(clearSessionState);
    return () => setAuthFailureHandler(null);
  }, [clearSessionState]);

  // Restore session silently via HttpOnly refresh cookie on browser reload
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const data = await refreshSessionApi();
        if (active && data?.user && data?.accessToken) {
          setAccessToken(data.accessToken);
          setUser(data.user);
        }
      } catch {
        if (active) {
          clearSessionState();
        }
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, [clearSessionState]);

  const signup = useCallback(async (payload) => {
    const data = await signupPatientApi(payload);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginPatientApi(payload);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutPatientApi();
    } catch {
      // Clear local memory state even if network logout fails
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => (prev ? { ...prev, ...nextUser } : nextUser));
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    initializing,
    signup,
    login,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
