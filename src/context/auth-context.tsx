
'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  role: 'farmer' | 'company' | 'admin';
  [key: string]: any;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (userData: User) => void;
  adminLogin: () => void;
  logout: () => void;
  updateUser: (newUserData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('loggedInUser');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to parse user from localStorage", error);
      localStorage.removeItem('loggedInUser');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback((userData: User) => {
    localStorage.setItem('loggedInUser', JSON.stringify(userData));
    setUser(userData);
  }, []);
  
  const adminLogin = useCallback(() => {
    const adminUser: User = { id: 'admin-user', role: 'admin', name: 'Admin' };
    localStorage.setItem('loggedInUser', JSON.stringify(adminUser));
    setUser(adminUser);
  }, []);

  const logout = useCallback(() => {
    const role = user?.role;
    localStorage.removeItem('loggedInUser');
    setUser(null);
    
    // Redirect to the correct login page after state is cleared.
    if (role === 'admin') {
        router.push('/admin/login');
    } else {
        router.push('/');
    }

    // Force a full reload to clear all component states
    window.location.reload();

  }, [user, router]);

  const updateUser = useCallback((newUserData: Partial<User>) => {
    setUser(prevUser => {
        if (!prevUser) return null;
        const updatedUser = { ...prevUser, ...newUserData };
        if (newUserData.companyName) {
            updatedUser.name = newUserData.companyName;
        }
        localStorage.setItem('loggedInUser', JSON.stringify(updatedUser));
        return updatedUser;
    });
  }, []);

  const value = {
    user,
    loading,
    login,
    adminLogin,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

    