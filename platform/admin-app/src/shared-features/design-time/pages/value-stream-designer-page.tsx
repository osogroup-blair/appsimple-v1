import { Navigate } from 'react-router-dom';

/**
 * Repurposed: Value Stream Designer now redirects to the Flow Modeler.
 * The Flow Modeler's Flow Canvas provides the visual value stream view
 * that this page was originally intended to host.
 */
export function ValueStreamDesignerPage() {
  return <Navigate to="/admin/design-time/flow-modeler" replace />;
}
