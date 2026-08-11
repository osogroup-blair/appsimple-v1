// This package defines the exact JSON shapes that the Backend returns.
// The Frontends import this package to guarantee perfect type safety.

export interface Permission {
  id: string;
  action: string;
}

export interface Role {
  id: string;
  name: string;
  permissions?: string[]; // Array of action strings
}

export interface User {
  id: string;
  email: string;
  roleId: string;
  role?: Role;
  permissions?: string[]; // Flattened permissions for easy frontend checks
  createdAt?: string; // Prisma serializes dates to strings across the wire
}

export interface AuthResponse {
  success: boolean;
  data?: {
    token: string;
    user: User;
  };
  error?: string;
}

export type LogSeverity = 'INFO' | 'WARN' | 'ERROR' | 'FATAL';

export interface SystemLog {
  id: string;
  severity: LogSeverity;
  source: string;
  message: string;
  metadata?: any;
  createdAt: string;
}

export interface TelemetryResponse {
  success: boolean;
  data?: {
    id: string;
  };
  error?: string;
}

export interface AppDataModelField {
  key: string;
  type: 'string' | 'number' | 'boolean' | 'datetime' | 'relation' | 'json';
  isRequired: boolean;
  defaultValue?: any;
  isRelation?: boolean;
  isExtension?: boolean;
}

export interface AppDataModel {
  name: string;
  type: 'CORE' | 'SPOKE' | 'HYBRID';
  description: string;
  fields: AppDataModelField[];
}

export * from './spoke-object';
