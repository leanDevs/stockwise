import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { changePasswordRequest, fetchCurrentUser, loginRequest, User, UserRole } from '../api/auth';
import { setAuthToken } from '../api/base';

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<User>;
  logout: () => void;
  changePassword: (newPassword: string) => Promise<void>;
  isLoading: boolean;
  roleHomePath: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const getRoleHomePath = (role?: UserRole | null) => {
    switch (role) {
      case 'cashier':
        return '/sales';
      case 'inventory_staff':
        return '/inventory';
      default:
        return '/admin';
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        setAuthToken(token);
        const currentUser = await fetchCurrentUser();
        setUser(currentUser);
        localStorage.setItem('user', JSON.stringify(currentUser));
      } catch (error) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setAuthToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = async (
    username: string,
    password: string,
  ): Promise<User> => {
    const { access_token, user: userData } = await loginRequest(username.trim().toLowerCase(), password);
    localStorage.setItem('token', access_token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    setAuthToken(access_token);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setAuthToken(null);
  };

  const changePassword = async (newPassword: string) => {
    await changePasswordRequest(newPassword);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        changePassword,
        isLoading,
        roleHomePath: getRoleHomePath(user?.role),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
