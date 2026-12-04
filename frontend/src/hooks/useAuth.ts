import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { User } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface UseAuthReturn extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export function useAuth(): UseAuthReturn {
  const navigate = useNavigate();
  const [state, setState] = useState<AuthState>({
    user: authService.getStoredUser(),
    isAuthenticated: authService.isAuthenticated(),
    isLoading: false,
    error: null,
  });

  useEffect(() => {
    if (authService.isAuthenticated() && !state.user) {
      authService.getCurrentUser()
        .then((user) => {
          localStorage.setItem('user', JSON.stringify(user));
          setState((s) => ({ ...s, user, isAuthenticated: true }));
        })
        .catch(() => {
          setState((s) => ({ ...s, isAuthenticated: false, user: null }));
        });
    }
  }, [state.user]);

  const login = useCallback(async (email: string, password: string) => {
    setState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      const { user } = await authService.login(email, password);
      setState({ user, isAuthenticated: true, isLoading: false, error: null });
      navigate('/');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setState((s) => ({
        ...s,
        isLoading: false,
        error: error.response?.data?.detail ?? 'Login failed. Please check your credentials.',
      }));
      throw err;
    }
  }, [navigate]);

  const logout = useCallback(async () => {
    setState((s) => ({ ...s, isLoading: true }));
    await authService.logout();
    setState({ user: null, isAuthenticated: false, isLoading: false, error: null });
    navigate('/login');
  }, [navigate]);

  const clearError = useCallback(() => {
    setState((s) => ({ ...s, error: null }));
  }, []);

  return { ...state, login, logout, clearError };
}
