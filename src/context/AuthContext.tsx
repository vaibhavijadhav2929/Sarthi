import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../firebase/config';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { setGlobalFranchiseId } from '../firebase/services';

interface CustomUser {
  email: string;
  franchiseId: string;
  role: 'super_admin' | 'franchise_admin';
  allowedMenus?: string[]; // Added for role-based menu filtering
}

interface AuthContextType {
  user: CustomUser | null;
  loading: boolean;
  franchiseId: string;
  setFranchiseId: (id: string) => void;
  isAdmin: boolean;
  login: (email: string, pass: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CustomUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [franchiseId, setFranchiseId] = useState<string>('main');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Load session from localStorage
    const savedUser = localStorage.getItem('custom_auth_user');
    if (savedUser) {
      const u = JSON.parse(savedUser) as CustomUser;
      setUser(u);
      setFranchiseId(u.franchiseId);
      setGlobalFranchiseId(u.franchiseId);
      setIsAdmin(u.role === 'super_admin');
    }
    setLoading(false);
  }, []);

  const login = async (email: string, pass: string): Promise<boolean> => {
    try {
      // 1. Check Hardcoded Super Admin
      if (email === 'admin@gmail.com' && pass === '123456') {
        const u: CustomUser = { email, franchiseId: 'main', role: 'super_admin' };
        updateSession(u);
        return true;
      }

      // 2. Check Franchise Database
      const q = query(
        collection(db, 'superAdmin', 'main', 'franchises'),
        where('email', '==', email),
        where('password', '==', pass)
      );
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        const d = snap.docs[0];
        const data = d.data();
        const u: CustomUser = { 
          email, 
          franchiseId: d.id, 
          role: 'franchise_admin',
          allowedMenus: data.allowedMenus || [] 
        };
        updateSession(u);
        return true;
      }

      return false;
    } catch (e) {
      console.error("Login error:", e);
      return false;
    }
  };

  const updateSession = (u: CustomUser) => {
    setUser(u);
    setFranchiseId(u.franchiseId);
    setGlobalFranchiseId(u.franchiseId);
    setIsAdmin(u.role === 'super_admin');
    localStorage.setItem('custom_auth_user', JSON.stringify(u));
    localStorage.setItem('activeFranchiseId', u.franchiseId);
  };

  const logout = () => {
    setUser(null);
    setFranchiseId('main');
    setIsAdmin(false);
    localStorage.removeItem('custom_auth_user');
    localStorage.removeItem('activeFranchiseId');
  };

  return (
    <AuthContext.Provider value={{ user, loading, franchiseId, setFranchiseId, isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
