import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSpokeModules } from '../contexts/spoke-provider';

export interface PageGateProps {
  moduleId: string;
  pageId: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: string;
}

export const PageGate: React.FC<PageGateProps> = ({ 
  moduleId,
  pageId,
  children, 
  fallback, 
  redirectTo 
}) => {
  const { isPageEnabled, isLoading } = useSpokeModules();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  if (!isPageEnabled(moduleId, pageId)) {
    if (fallback !== undefined) return <>{fallback}</>;
    
    // Default to redirecting back to the module's root or global root
    const fallbackRedirect = redirectTo || `/${moduleId.toLowerCase()}`;
    return <Navigate to={fallbackRedirect} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
