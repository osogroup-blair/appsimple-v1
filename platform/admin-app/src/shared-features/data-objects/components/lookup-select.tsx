import React, { useEffect, useState } from 'react';
import { useAuth } from '../../core/providers/auth-provider';

interface LookupSelectProps {
    modelType: string;
    value: string;
    onChange: (val: string) => void;
}

export const LookupSelect: React.FC<LookupSelectProps> = ({ modelType, value, onChange }) => {
    const { token } = useAuth();
    const [options, setOptions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!modelType || !token) return;
        
        let isMounted = true;
        setLoading(true);

        const fetchLookup = async () => {
            try {
                const res = await fetch(`/api/admin/data/${modelType}/query`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                        'X-App-Source': (import.meta as any).env.VITE_APPLICATION_ID || 'admin-app'
                    },
                    body: JSON.stringify({ operation: 'findMany', take: 100, where: {} })
                });
                const json = await res.json();
                if (json.success && isMounted) {
                    setOptions(json.data);
                }
            } catch (e) {
                console.error("Failed to load lookup data for", modelType, e);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchLookup();

        return () => { isMounted = false; };
    }, [modelType, token]);

    return (
        <select 
            value={value || ''} 
            onChange={(e) => onChange(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
            <option value="">Select a {modelType}...</option>
            {loading && <option disabled>Loading...</option>}
            {!loading && options.map(opt => (
                <option key={opt.id} value={opt.id}>
                    {opt.name || opt.title || opt.email || opt.id}
                </option>
            ))}
        </select>
    );
};
