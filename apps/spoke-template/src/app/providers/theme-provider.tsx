import { createContext, useContext, useEffect, useState } from "react";
import { applyThemeVariables } from "../../utils/theme";
import { useQuery } from "@tanstack/react-query";

interface ThemeConfig {
  primaryColor: string;
  accentColor: string | null;
  fontFamily: string;
  borderRadius: string;
}

interface ThemeContextType {
  config: ThemeConfig | null;
  isLoading: boolean;
  refreshTheme: () => void;
  previewTheme: (mockConfig: ThemeConfig | null) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  config: null,
  isLoading: true,
  refreshTheme: () => {},
  previewTheme: () => {}
});

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [mockPreview, setMockPreview] = useState<ThemeConfig | null>(null);

  const { data: serverTheme, isLoading, refetch } = useQuery({
    queryKey: ['theme-config'],
    queryFn: async () => {
      // Use spoke-template explicitly for the CRM
      const res = await fetch('/api/admin/theme?applicationId=spoke-template', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
          'x-app-source': 'spoke-template'
        }
      });
      if (!res.ok) throw new Error("Failed to fetch theme");
      return res.json();
    },
    // Don't fail the whole app if theme endpoint 401s (e.g. before login)
    retry: false
  });

  const activeTheme = mockPreview || serverTheme?.data || null;

  useEffect(() => {
    if (activeTheme) {
      applyThemeVariables(activeTheme);
    } else {
      // Cleanup / Reset to defaults conceptually if needed
    }
  }, [activeTheme]);

  return (
    <ThemeContext.Provider value={{ 
      config: activeTheme, 
      isLoading, 
      refreshTheme: refetch,
      previewTheme: setMockPreview 
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useThemeEngine = () => useContext(ThemeContext);
