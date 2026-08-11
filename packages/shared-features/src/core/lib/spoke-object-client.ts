import { useState, useEffect, useCallback } from 'react';
import { SpokeObject } from '@appsimple/shared-types';
import type { SpokeEnvelope } from '@appsimple/shared-types';

export const SPOKE_BASE_URL = '/bff/ui/spoke-objects'; // Routed exclusively through the BFF Service

interface SpokeRecord {
    id: string;
    kind: string;
    envelope: SpokeEnvelope;
}

const getHeaders = () => {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-App-Source': 'simple-app'
    };
    
    // Attempt to grab token from local storage using Simple App's primary keys
    const token = typeof window !== 'undefined' 
        ? (localStorage.getItem('admin-token') || localStorage.getItem('auth_token') || localStorage.getItem('token')) 
        : null;
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

export const useSpokeList = (kind?: string) => {
    const [data, setData] = useState<SpokeRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchList = useCallback(async () => {
        setLoading(true);
        try {
            const url = kind ? `${SPOKE_BASE_URL}?kind=${encodeURIComponent(kind)}` : SPOKE_BASE_URL;
            const res = await fetch(url, { headers: getHeaders() });
            const json = await res.json();
            if (json.success) {
                setData(json.data);
                setError(null);
            } else {
                setError(json.error || 'Failed to fetch items');
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [kind]);

    useEffect(() => {
        fetchList();
    }, [fetchList]);

    return { data, loading, error, refetch: fetchList };
};

export const useSpokeObject = (id?: string) => {
    const [spoke, setSpoke] = useState<SpokeObject | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchObject = useCallback(async (objectId: string) => {
        setLoading(true);
        try {
            const res = await fetch(`${SPOKE_BASE_URL}/${objectId}`, { headers: getHeaders() });
            const json = await res.json();
            if (json.success && json.data) {
                setSpoke(SpokeObject.deserialize(json.data.envelope));
                setError(null);
            } else {
                setError(json.error || 'Failed to load object');
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (id) fetchObject(id);
    }, [id, fetchObject]);

    return { spoke, loading, error, refetch: () => id && fetchObject(id) };
};

export const useSpokeMutate = (id: string, onMutateSuccess?: () => void) => {
    const [saving, setSaving] = useState(false);

    const setProperty = async (path: string, value: any) => {
        setSaving(true);
        try {
            const res = await fetch(`${SPOKE_BASE_URL}/${id}`, {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify({ path, value })
            });
            const json = await res.json();
            if (json.success) {
                if (onMutateSuccess) onMutateSuccess();
                return true;
            }
            throw new Error(json.error || 'Failed to update property');
        } catch (err) {
            console.error(err);
            return false;
        } finally {
            setSaving(false);
        }
    };

    return { setProperty, saving };
};

export const useSpokeCreate = (onSuccess?: (id: string) => void) => {
    const [creating, setCreating] = useState(false);
    
    const create = async (kind: string, visibility: 'PRIVATE'|'TENANT'|'PUBLIC' = 'TENANT', initialSchema?: Record<string, any>, platformModel?: string, platformId?: string) => {
        setCreating(true);
        try {
            const body: any = { kind, visibility };
            if (platformModel && platformId) {
                body.platformModel = platformModel;
                body.platformId = platformId;
            }
            if (initialSchema) {
                const extensions: Record<string, any> = {};
                for (const [key, def] of Object.entries(initialSchema)) {
                    extensions[key] = (def as any).default;
                }
                body.envelope = {
                    _platform: { references: {} },
                    _extensions: extensions,
                    _meta: { kind, version: 1, createdBy: 'UI', createdAt: new Date().toISOString() }
                };
            }
            
            const res = await fetch(SPOKE_BASE_URL, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(body)
            });
            const json = await res.json();
            if (json.success && json.data?.id) {
                if (onSuccess) onSuccess(json.data.id);
                return json.data.id;
            }
            throw new Error(json.error || 'Failed to create object');
        } catch (err) {
            console.error(err);
            return null;
        } finally {
            setCreating(false);
        }
    };

    return { create, creating };
};

export interface SpokeTemplateDef {
    id: string;
    name: string;
    description: string | null;
    schema: Record<string, any>;
    createdAt: string;
    updatedAt: string;
}

export const useSpokeTemplates = () => {
    const [templates, setTemplates] = useState<SpokeTemplateDef[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchTemplates = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`${SPOKE_BASE_URL}/templates`, { headers: getHeaders() });
            const json = await res.json();
            if (json.success) {
                setTemplates(json.data);
                setError(null);
            } else {
                setError(json.error || 'Failed to fetch templates');
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTemplates();
    }, [fetchTemplates]);

    return { templates, loading, error, refetch: fetchTemplates };
};

export const useSpokeTemplateCreate = (onSuccess?: (id: string) => void) => {
    const [creating, setCreating] = useState(false);
    
    const createTemplate = async (name: string, description: string, schema: Record<string, any>) => {
        setCreating(true);
        try {
            const res = await fetch(`${SPOKE_BASE_URL}/templates`, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify({ name, description, schema })
            });
            const json = await res.json();
            if (json.success && json.data?.id) {
                if (onSuccess) onSuccess(json.data.id);
                return json.data.id;
            }
            throw new Error(json.error || 'Failed to create template');
        } catch (err) {
            console.error(err);
            return null;
        } finally {
            setCreating(false);
        }
    };

    return { createTemplate, creating };
};

export const useSpokeTemplateUpdate = (onSuccess?: () => void) => {
    const [updating, setUpdating] = useState(false);
    
    const updateTemplate = async (id: string, data: { description?: string; schema?: Record<string, any> }) => {
        setUpdating(true);
        try {
            const res = await fetch(`${SPOKE_BASE_URL}/templates/${id}`, {
                method: 'PATCH',
                headers: getHeaders(),
                body: JSON.stringify(data)
            });
            const json = await res.json();
            if (json.success) {
                if (onSuccess) onSuccess();
                return true;
            }
            throw new Error(json.error || 'Failed to update template');
        } catch (err) {
            console.error(err);
            return false;
        } finally {
            setUpdating(false);
        }
    };

    return { updateTemplate, updating };
};

export const useSpokeTemplateDelete = (onSuccess?: () => void) => {
    const [deleting, setDeleting] = useState(false);
    
    const deleteTemplate = async (id: string) => {
        setDeleting(true);
        try {
            const res = await fetch(`${SPOKE_BASE_URL}/templates/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });
            const json = await res.json();
            if (json.success) {
                if (onSuccess) onSuccess();
                return true;
            }
            throw new Error(json.error || 'Failed to delete template');
        } catch (err) {
            console.error(err);
            return false;
        } finally {
            setDeleting(false);
        }
    };

    return { deleteTemplate, deleting };
};
