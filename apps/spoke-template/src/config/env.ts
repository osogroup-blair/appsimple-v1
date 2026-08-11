/**
 * Global Environment Configuration
 * Centralized Application Registry Identifier.
 * This ID connects the frontend UI shell to its strict, isolated data tier 
 * inside the API Gateway context mapped to the `Application` Prisma registry.
 */
export const APP_ID = import.meta.env.VITE_CONNECTED_APP_ID || "spoke-template";
export const PLATFORM_HUB_URL = import.meta.env.VITE_PLATFORM_HUB_URL || "http://localhost:11401";
