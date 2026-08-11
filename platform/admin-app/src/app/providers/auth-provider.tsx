/**
 * Admin-app auth-provider — re-exports from shared-features.
 *
 * IMPORTANT: This re-export ensures that admin-app local code and
 * shared-features pages all use the SAME AuthContext. Previously,
 * this file defined its own createContext() which created a second,
 * parallel context that shared-features components couldn't access.
 */
export { AuthProvider, useAuth, useHasPermission } from '../../shared-features';
export type { User, Role } from '../../shared-features';
