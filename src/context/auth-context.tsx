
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
    // This effect runs only on the client side, after the initial render.
    // This safely avoids trying to access localStorage on the server.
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
    try {
      localStorage.setItem('loggedInUser', JSON.stringify(userData));
      setUser(userData);
    } catch (error) {
      console.error("Failed to save user to localStorage", error);
    }
  }, []);
  
  const adminLogin = React.useCallback(() => {
    const adminUser: User = { id: 'admin-user', role: 'admin', name: 'Admin' };
    try {
      localStorage.setItem('loggedInUser', JSON.stringify(adminUser));
      setUser(adminUser);
    } catch (error) {
      console.error("Failed to save admin user to localStorage", error);
    }
  }, []);

  const logout = React.useCallback(() => {
    const role = user?.role;
    try {
      localStorage.removeItem('loggedInUser');
    } catch (error) {
      console.error("Failed to remove user from localStorage", error);
    }
    setUser(null);
    
    const targetPath = role === 'admin' ? '/admin/login' : '/';
    router.push(targetPath);
    
  }, [user, router]);

  const updateUser = React.useCallback((newUserData: Partial<User>) => {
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
