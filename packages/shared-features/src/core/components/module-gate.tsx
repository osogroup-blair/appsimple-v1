import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSpokeModules } from '../contexts/spoke-provider';

export interface ModuleGateProps {
  moduleId: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: string;
}

export const ModuleGate: React.FC<ModuleGateProps> = ({ 
  moduleId, 
  children, 
  fallback, 
  redirectTo = '/' 
}) => {
  const { isModuleEnabled, isLoading } = useSpokeModules();
  const location = useLocation();

  if (isLoading) {
    // Or return a loading skeleton
    return null;
  }

  if (!isModuleEnabled(moduleId)) {
    if (fallback !== undefined) return <>{fallback}</>;
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
