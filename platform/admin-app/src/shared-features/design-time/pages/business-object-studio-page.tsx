import { Navigate } from 'react-router-dom';

/**
 * Business Objects are now managed via the Architecture page (Information tab).
 */
export function BusinessObjectStudioPage() {
  return <Navigate to="/admin/design-time/architecture" replace />;
}
