import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useLocation } from 'wouter';

interface User {
  userId: string;
  username: string;
  displayName: string;
  token: string;
}

interface AuthContextType {
  user: User | null;
  login: (userData: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('xelium_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (user) {
      localStorage.setItem('xelium_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('xelium_user');
    }
  }, [user]);

  const login = (userData: User) => {
    setUser(userData);
    setLocation(userData.userId === 'admin' ? '/admin' : '/theory');
  };

  const logout = () => {
    setUser(null);
    setLocation('/login');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
