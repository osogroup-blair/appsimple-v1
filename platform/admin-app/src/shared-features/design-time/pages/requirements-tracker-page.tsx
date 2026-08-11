import { Navigate } from 'react-router-dom';

/**
 * Requirements are now authored via the Architecture page (nested L3/L4 under L2 Functions)
 * and tracked via the Solution Intent page (phase-based delivery view).
 */
export function RequirementsTrackerPage() {
  return <Navigate to="/admin/design-time/solution-intent" replace />;
}
