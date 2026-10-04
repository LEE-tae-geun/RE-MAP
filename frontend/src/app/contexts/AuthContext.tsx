import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as authApi from '../api/auth';
import { getStoredToken, setStoredToken } from '../api/client';

export interface AuthUser {
  id: number;
  userName: string;
  email: string | null;
  /** 프로필 사진 주소. 없으면 null */
  profileImage: string | null;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  /** 새로고침 직후 저장된 토큰으로 로그인 상태를 복구하는 동안 true */
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (params: authApi.SignupParams) => Promise<void>;
  logout: () => void;
  /** 프로필을 바꾼 뒤 헤더 등에 바로 반영되도록 내 정보를 다시 불러온다. */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initializing, setInitializing] = useState(true);

  // 새로고침해도 로그인 상태가 유지되도록, 저장된 토큰으로 내 정보를 다시 불러온다.
  useEffect(() => {
    const token = getStoredToken();

    if (!token) {
      setInitializing(false);
      return;
    }

    let cancelled = false;

    authApi
      .getMyInfo()
      .then((info) => {
        if (cancelled) return;
        setUser({
          id: info.id,
          userName: info.user_name,
          email: info.email,
          profileImage: info.profile_image,
        });
      })
      .catch(() => {
        // 토큰이 만료되었거나 유효하지 않은 경우 조용히 정리한다.
        if (cancelled) return;
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const result = await authApi.login({ email, password });
    setStoredToken(result.accessToken);
    setUser({ id: result.userId, userName: result.userName, email, profileImage: null });
    // 로그인 응답에는 프로필 사진이 없어 내 정보를 한 번 더 불러온다.
    authApi
      .getMyInfo()
      .then((info) =>
        setUser({ id: info.id, userName: info.user_name, email: info.email, profileImage: info.profile_image }),
      )
      .catch(() => undefined);
  };

  const refreshUser = async () => {
    const info = await authApi.getMyInfo();
    setUser({ id: info.id, userName: info.user_name, email: info.email, profileImage: info.profile_image });
  };

  const signup = async (params: authApi.SignupParams) => {
    await authApi.signup(params);
    // 가입 직후 바로 로그인 상태로 만들어준다.
    await login(params.email, params.password);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: user !== null,
        user,
        initializing,
        login,
        signup,
        logout,
        refreshUser,
      }}
    >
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
