
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback, createContext, useContext } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { findUserById } from '@/lib/users-db';

interface User {
  id: string;
  role: 'farmer' | 'company' | 'admin' | 'seller';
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true); // Start as true
  const router = useRouter();

  // This effect runs only on the client, after the initial render.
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
      // Once we've checked localStorage, we are no longer loading.
      setLoading(false);
    }
  }, []);

  const login = useCallback((userData: User) => {
    try {
      localStorage.setItem('loggedInUser', JSON.stringify(userData));
      setUser(userData);
    } catch (error) {
      console.error("Failed to save user to localStorage", error);
    }
  }, []);
  
  const adminLogin = useCallback(() => {
    const adminUser: User = { id: 'admin-user', role: 'admin', name: 'Admin' };
    try {
      localStorage.setItem('loggedInUser', JSON.stringify(adminUser));
      setUser(adminUser);
    } catch (error) {
      console.error("Failed to save admin user to localStorage", error);
    }
  }, []);

  const logout = useCallback(() => {
    const role = user?.role;
    try {
      localStorage.removeItem('loggedInUser');
    } catch (error) {
      console.error("Failed to remove user from localStorage", error);
    }
    setUser(null);
    
    // Determine the correct logout path based on the user's role
    const targetPath = role === 'admin' ? '/admin/login' : '/';
    router.push(targetPath);
    
  }, [user, router]);

  const updateUser = useCallback((newUserData: Partial<User>) => {
    setUser(prevUser => {
        if (!prevUser) return null;
        const updatedUser = { ...prevUser, ...newUserData };
        if (newUserData.companyName) {
            updatedUser.name = newUserData.companyName;
        }
        try {
          localStorage.setItem('loggedInUser', JSON.stringify(updatedUser));
        } catch (error) {
          console.error("Failed to save updated user to localStorage", error);
        }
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
