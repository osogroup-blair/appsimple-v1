import React from 'react';
import { ShieldAlert } from 'lucide-react';

export interface AccessDeniedProps {
  /** Page or feature name that was denied */
  pageName?: string;
  /** Optional message */
  message?: string;
}

/**
 * Styled access denied page shown when a user doesn't have RBAC access to a page.
 */
export const AccessDenied: React.FC<AccessDeniedProps> = ({
  pageName,
  message,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center max-w-md mx-auto">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500/20 to-rose-500/20 border border-red-500/20 flex items-center justify-center mb-4">
        <ShieldAlert className="w-8 h-8 text-red-500" />
      </div>
      <h3 className="text-lg font-semibold mb-2">
        {pageName ? `Access to ${pageName} Restricted` : 'Access Restricted'}
      </h3>
      <p className="text-sm text-muted-foreground">
        {message || 'You do not have the required role permissions to access this page. Contact your administrator to request access.'}
      </p>
    </div>
  );
};
