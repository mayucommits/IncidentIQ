import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, tokenStore, mutate } from '../services/api';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  loading: boolean;
  signIn: (mode: 'login' | 'register', input: object) => Promise<void>;
  logout: () => void;
}
const Context = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true);
  const logout = () => {
    tokenStore.clear();
    setUser(null);
  };
  useEffect(() => {
    let active = true;
    const expired = () => {
      if (active) setUser(null);
    };
    window.addEventListener('session-expired', expired);
    if (!tokenStore.get()) setLoading(false);
    else
      api
        .get('/auth/me')
        .then((response) => {
          if (active) setUser(response.data.data.user);
        })
        .catch(() => {
          if (active) logout();
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    return () => {
      active = false;
      window.removeEventListener('session-expired', expired);
    };
  }, []);
  const signIn: AuthState['signIn'] = async (mode, input) => {
    const data = await mutate<{ user: User; accessToken: string }>('post', '/auth/' + mode, input);
    tokenStore.set(data.accessToken);
    setUser(data.user);
  };
  return <Context.Provider value={{ user, loading, signIn, logout }}>{children}</Context.Provider>;
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error('Auth provider is missing');
  return value;
}
