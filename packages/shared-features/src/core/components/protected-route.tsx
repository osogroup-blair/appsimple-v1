import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, useHasPermission } from '../providers/auth-provider';

export function ProtectedRoute({ 
  children, 
  requiredPermission = '' 
}: { 
  children: React.ReactNode; 
  requiredPermission?: string 
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const hasPerm = useHasPermission(requiredPermission);
  const location = useLocation();

  if (isLoading) {
    return null; // Or a loading spinner
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  if (requiredPermission && !hasPerm) {
    return (
      <div className="flex h-screen flex-col items-center justify-center space-y-4">
        <div className="rounded-full bg-red-100 p-3 text-red-600">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold">Access Denied</h2>
        <p className="text-gray-500">You do not have permission ({requiredPermission}) to view this page.</p>
      </div>
    );
  }

  return <>{children}</>;
}
