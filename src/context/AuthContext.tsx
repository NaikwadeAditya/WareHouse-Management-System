'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { SafeUser } from '@/types';

interface AuthContextType {
  user: SafeUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();

  useEffect(() => {
    // Read token from localStorage on initial load (credential login)
    const storedToken = localStorage.getItem('stockpilot_token');
    const storedUser = localStorage.getItem('stockpilot_user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('stockpilot_token');
        localStorage.removeItem('stockpilot_user');
      }
    }

    // Validate with server
    fetch('/api/auth/me', {
      headers: storedToken ? { Authorization: `Bearer ${storedToken}` } : {},
    })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error('Not logged in');
      })
      .then((data) => {
        if (data.success && data.data?.user) {
          setUser(data.data.user);
          localStorage.setItem('stockpilot_user', JSON.stringify(data.data.user));
        }
      })
      .catch(() => {
        // silent fail on expired/missing token
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // Sync NextAuth session (Google OAuth) into our context
  useEffect(() => {
    if (sessionStatus === 'authenticated' && session?.user) {
      const nextAuthUser = session.user as any;
      const synced: SafeUser = {
        id: nextAuthUser.id || '',
        name: nextAuthUser.name || '',
        email: nextAuthUser.email || '',
        role: nextAuthUser.role === 'admin' ? 'admin' : 'employee',
        avatar: nextAuthUser.avatar || nextAuthUser.image || '',
        createdAt: new Date().toISOString(),
      };
      setUser(synced);
      if (nextAuthUser.jwtToken) {
        setToken(nextAuthUser.jwtToken);
        localStorage.setItem('stockpilot_token', nextAuthUser.jwtToken);
      }
      localStorage.setItem('stockpilot_user', JSON.stringify(synced));
      setLoading(false);
    } else if (sessionStatus === 'unauthenticated' && !token) {
      // NextAuth says unauthenticated AND no credential token — clear loading
      setLoading(false);
    }
  }, [session, sessionStatus, token]);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        return { success: false, message: data.message || 'Login failed' };
      }

      setUser(data.data.user);
      setToken(data.data.token);
      localStorage.setItem('stockpilot_token', data.data.token);
      localStorage.setItem('stockpilot_user', JSON.stringify(data.data.user));
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        return { success: false, message: data.message || 'Registration failed' };
      }

      setUser(data.data.user);
      setToken(data.data.token);
      localStorage.setItem('stockpilot_token', data.data.token);
      localStorage.setItem('stockpilot_user', JSON.stringify(data.data.user));
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }

    // Also sign out of NextAuth session (Google)
    try {
      const { signOut } = await import('next-auth/react');
      await signOut({ redirect: false });
    } catch {
      // ignore if next-auth not active
    }

    setUser(null);
    setToken(null);
    localStorage.removeItem('stockpilot_token');
    localStorage.removeItem('stockpilot_user');
    router.push('/login');
  };

  const refreshUser = async () => {
    const storedToken = localStorage.getItem('stockpilot_token');
    if (!storedToken) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${storedToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data?.user) {
          setUser(data.data.user);
          localStorage.setItem('stockpilot_user', JSON.stringify(data.data.user));
        }
      }
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
