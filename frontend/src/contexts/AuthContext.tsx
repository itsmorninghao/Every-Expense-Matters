import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiService } from '../services/api';
import { User, LoginRequest } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user;

  useEffect(() => {
    const initAuth = async () => {
      try {
        // 检查本地存储的 token
        const token = localStorage.getItem('access_token');
        if (token) {
          // 验证 token 是否有效，尝试调用一个简单的API
          try {
            await apiService.getAccounts();
            // 如果API调用成功，设置用户信息
            setUser({
              id: 1,
              username: 'admin',
              is_active: 'true',
              created_at: new Date().toISOString(),
            });
          } catch (error) {
            // token无效，清除本地存储
            localStorage.removeItem('access_token');
            setUser(null);
          }
        }
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials: LoginRequest) => {
    try {
      const token = await apiService.login(credentials);
      localStorage.setItem('access_token', token.access_token);
      
      // 设置用户信息
      setUser({
        id: 1,
        username: credentials.username,
        is_active: 'true',
        created_at: new Date().toISOString(),
      });
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};


