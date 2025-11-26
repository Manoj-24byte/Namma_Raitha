
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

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

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const router = useRouter();

  React.useEffect(() => {
    // This effect runs only on the client side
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

  const login = React.useCallback((userData: User) => {
    localStorage.setItem('loggedInUser', JSON.stringify(userData));
    setUser(userData);
  }, []);
  
  const adminLogin = React.useCallback(() => {
    const adminUser: User = { id: 'admin-user', role: 'admin', name: 'Admin' };
    localStorage.setItem('loggedInUser', JSON.stringify(adminUser));
    setUser(adminUser);
  }, []);

  const logout = React.useCallback(() => {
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
    if (typeof window !== 'undefined') {
        window.location.href = role === 'admin' ? '/admin/login' : '/';
    }

  }, [user, router]);

  const updateUser = React.useCallback((newUserData: Partial<User>) => {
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
