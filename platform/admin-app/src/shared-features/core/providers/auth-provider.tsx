import { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";

export type Role = {
  id: string;
  name: string;
  permissions: string[];
};

export type User = {
  id: string;
  email: string;
  roleId: string;
  role: Role;
  permissions: string[];
  appRoles?: { 
    applicationId: string; 
    roleId: string; 
    permissions: string[] 
  }[];
  firstName?: string;
  lastName?: string;
  bio?: string;
};

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem("admin-token") || localStorage.getItem("auth_token");
      let storedUser = localStorage.getItem("admin-user");

      if (storedToken) {
        setToken(storedToken);
        
        if (storedUser && storedUser !== "undefined" && storedUser !== "null") {
          try {
            setUser(JSON.parse(storedUser));
          } catch (parseError) {
            console.error("Corrupted admin-user payload, but keeping token active:", storedUser);
            // Don't call logout here to prevent destroying the token.
            // A fallback user could be created or fetched via an API later.
          }
        }
      }
    } catch (e) {
      console.error("Failed to restore auth state", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("admin-token", newToken);
    localStorage.setItem("admin-user", JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("admin-token");
    localStorage.removeItem("admin-user");
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: !!token && !!user,
        login,
        logout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function useHasPermission(requiredAction: string) {
  const { user } = useAuth();
  
  // Master overriding permission natively allows all traversal
  if (user?.permissions?.includes('admin:all')) return true;
  
  // Standard global permission check bounded to Tenant Root
  let hasPerm = user?.permissions?.includes(requiredAction) ?? false;

  // Granular App-Specific Boundary Resolution Strategy
  const currentAppId = (import.meta as any).env.VITE_APPLICATION_ID;
  if (!hasPerm && currentAppId && user?.appRoles) {
     const structuralAppOverride = user.appRoles.find(ar => ar.applicationId === currentAppId);
     if (structuralAppOverride && structuralAppOverride.permissions.includes(requiredAction)) {
         return true;
     }
  }
  
  return hasPerm;
}
