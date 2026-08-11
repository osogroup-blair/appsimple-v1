/**
 * Library Registry — curated allowlist of packages available for injection
 * into the react-live LiveProvider scope.
 *
 * Because react-live does NOT support ES `import` statements, all libraries
 * must be pre-loaded into the `scope` object.  This registry maps package
 * names to their runtime module objects and metadata.
 *
 * Only packages already listed in simple-app/package.json are eligible.
 */

import React from 'react';
import * as UI from '@appsimple/ui';
import * as Lucide from 'lucide-react';
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import * as FramerMotion from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '../../core/providers/auth-provider';

// ─── Generic Data Hooks ───────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('admin-token') || localStorage.getItem('auth_token') || '';
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    'x-app-source': 'simple-app',
  };
}

/**
 * useModelQuery — reactive client-side data fetching hook.
 */
export function useModelQuery(model: string, config: any = {}) {
  const [data, setData] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const configKey = JSON.stringify(config);

  const fetchData = React.useCallback(async () => {
    if (!model) return;
    setLoading(true);
    setError(null);
    try {
      let result;
      if (config.operation === 'findFirst' || config.operation === 'findUnique') {
        const res = await fetch(`/api/admin/data/${model}/query`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            operation: config.operation,
            where: config.where,
            include: config.include,
            select: config.select,
          }),
        });
        if (!res.ok) throw new Error(`Failed to fetch ${model}`);
        const json = await res.json();
        result = json.data;
      } else {
        const params = new URLSearchParams();
        if (config.include) {
          if (typeof config.include === 'string') {
            params.set('include', config.include);
          } else if (typeof config.include === 'object') {
            const topLevel = Object.keys(config.include).join(',');
            params.set('include', topLevel);
          }
        }
        if (config.search) params.set('search', config.search);
        if (config.sortBy) params.set('sortBy', config.sortBy);
        if (config.sortDir) params.set('sortDir', config.sortDir);
        if (config.limit) params.set('limit', String(config.limit));
        const res = await fetch(`/api/admin/data/${model}?${params}`, {
          headers: getAuthHeaders(),
        });
        if (!res.ok) throw new Error(`Failed to fetch ${model}`);
        const json = await res.json();
        result = json.data;
      }
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, configKey]);

  React.useEffect(() => { fetchData(); }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

/**
 * useModelMutation — generic CRUD mutation hook for CMS pages.
 */
function useModelMutation(model: string, onSuccess?: () => void) {
  const [saving, setSaving] = React.useState(false);

  const create = React.useCallback(async (data: any) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/data/${model}`, {
        method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Create failed`);
      const result = await res.json();
      onSuccess?.();
      return result;
    } finally { setSaving(false); }
  }, [model, onSuccess]);

  const update = React.useCallback(async (id: string, data: any) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/data/${model}/${id}`, {
        method: 'PATCH', headers: getAuthHeaders(), body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Update failed`);
      const result = await res.json();
      onSuccess?.();
      return result;
    } finally { setSaving(false); }
  }, [model, onSuccess]);

  const remove = React.useCallback(async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/data/${model}/${id}`, {
        method: 'DELETE', headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`Delete failed`);
      onSuccess?.();
      return { success: true };
    } finally { setSaving(false); }
  }, [model, onSuccess]);

  return { create, update, remove, saving };
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LibraryEntry {
  packageName: string;
  label: string;
  scopeVariable: string;
  scopeObject: Record<string, any> | ((...args: any[]) => any);
  alwaysOn: boolean;
  usageHint: string;
}

// ─── Registry ─────────────────────────────────────────────────────────────────

export const LIBRARY_REGISTRY: LibraryEntry[] = [
  // ── Baseline (always-on) ──────────────────────────────────────────────────
  { packageName: 'react', label: 'React', scopeVariable: 'React', scopeObject: React, alwaysOn: true, usageHint: 'React.useState, React.useEffect, React.useMemo, etc.' },
  { packageName: '@appsimple/ui', label: 'UI Components', scopeVariable: 'UI', scopeObject: UI, alwaysOn: true, usageHint: 'UI.Button, UI.Card, UI.Badge, UI.Input, UI.Table, etc.' },
  { packageName: 'lucide-react', label: 'Lucide Icons', scopeVariable: 'Lucide', scopeObject: Lucide, alwaysOn: true, usageHint: 'Lucide.Building2, Lucide.Users, Lucide.Search, etc.' },
  { packageName: 'react-router-dom', label: 'Router (Link)', scopeVariable: 'Link', scopeObject: Link as any, alwaysOn: true, usageHint: '<Link to="/path">...</Link>' },
  { packageName: 'react-router-dom/useParams', label: 'Router (useParams)', scopeVariable: 'useParams', scopeObject: useParams as any, alwaysOn: true, usageHint: 'const { id } = useParams();' },
  { packageName: 'react-router-dom/useNavigate', label: 'Router (useNavigate)', scopeVariable: 'useNavigate', scopeObject: useNavigate as any, alwaysOn: true, usageHint: 'const navigate = useNavigate(); navigate("/path");' },
  { packageName: 'react-router-dom/useLocation', label: 'Router (useLocation)', scopeVariable: 'useLocation', scopeObject: useLocation as any, alwaysOn: true, usageHint: 'const location = useLocation(); location.pathname' },
  { packageName: 'react-helmet-async', label: 'Helmet (SEO)', scopeVariable: 'Helmet', scopeObject: Helmet as any, alwaysOn: true, usageHint: '<Helmet><title>...</title></Helmet>' },

  // ── Platform Hooks (always-on) ──────────────────────────────────────────
  { packageName: '@platform/useAuth', label: 'Auth Hook', scopeVariable: 'useAuth', scopeObject: useAuth as any, alwaysOn: true, usageHint: 'const { user, token, isAuthenticated } = useAuth();' },
  { packageName: '@platform/useModelQuery', label: 'Data Query Hook', scopeVariable: 'useModelQuery', scopeObject: useModelQuery as any, alwaysOn: true, usageHint: 'const { data, loading, refetch } = useModelQuery("Company", { include: { contacts: true } });' },
  { packageName: '@platform/useModelMutation', label: 'Data Mutation Hook', scopeVariable: 'useModelMutation', scopeObject: useModelMutation as any, alwaysOn: true, usageHint: 'const { create, update, remove } = useModelMutation("Company");' },

  // ── Toggleable ────────────────────────────────────────────────────────────
  { packageName: 'framer-motion', label: 'Framer Motion', scopeVariable: 'FramerMotion', scopeObject: FramerMotion, alwaysOn: false, usageHint: '<FramerMotion.motion.div animate={{...}} />' },
  { packageName: 'react-markdown', label: 'React Markdown', scopeVariable: 'ReactMarkdown', scopeObject: ReactMarkdown as any, alwaysOn: false, usageHint: '<ReactMarkdown>{markdownString}</ReactMarkdown>' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function getBaselineScope(): Record<string, any> {
  const scope: Record<string, any> = {};
  for (const lib of LIBRARY_REGISTRY) {
    if (lib.alwaysOn) scope[lib.scopeVariable] = lib.scopeObject;
  }
  return scope;
}

export function buildScopeFromDependencies(dependencies: Record<string, string> = {}, overrides?: Record<string, any>): Record<string, any> {
  const scope = getBaselineScope();
  for (const lib of LIBRARY_REGISTRY) {
    if (!lib.alwaysOn && dependencies[lib.packageName]) scope[lib.scopeVariable] = lib.scopeObject;
  }
  if (overrides) {
    Object.assign(scope, overrides);
  }
  return scope;
}

export function getToggleableLibraries(): LibraryEntry[] {
  return LIBRARY_REGISTRY.filter((lib) => !lib.alwaysOn);
}
