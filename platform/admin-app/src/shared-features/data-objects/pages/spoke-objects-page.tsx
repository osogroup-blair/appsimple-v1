import React, { useState, useEffect } from 'react';
import { useAuth } from '../../core/providers/auth-provider';
import { useDataModels } from '../api/data';
import { Database, Box, LayoutTemplate, ChevronDown, ChevronRight, List, Search, Briefcase } from 'lucide-react';
import { cn } from "@appsimple/ui";

import { LookupSelect } from '../components/lookup-select';

export const SpokeObjectsPage = () => {
    const [objects, setObjects] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { token, user } = useAuth();
    const [selectedObject, setSelectedObject] = useState<any | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editFormData, setEditFormData] = useState<any>({});
    const [submitting, setSubmitting] = useState(false);

    const currentAppId = (import.meta as any).env.VITE_APPLICATION_ID || 'admin-app';
    const isSuperAdmin = user?.permissions?.includes('admin:all');
    const isAdminApp = currentAppId === 'admin-app' || isSuperAdmin;

    const { data: models, isLoading: modelsLoading } = useDataModels();
    const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [showCustom, setShowCustom] = useState(true);
    const [showBusiness, setShowBusiness] = useState(false);
    const [showSystem, setShowSystem] = useState(false);

    const appModels = models?.filter((m: any) => (m.taxonomyCategory === 'APP' || (!m.taxonomyCategory && !m.isFoundation)) && !m.name.startsWith('$')) || [];
    const businessModels = models?.filter((m: any) => m.taxonomyCategory === 'BUSINESS') || [];
    const foundationModels = models?.filter((m: any) => m.taxonomyCategory === 'FOUNDATION' || m.isFoundation) || [];

    const safeSearch = searchQuery.toLowerCase();
    const filteredAppModels = appModels.filter((m: any) => (m.blueprintName || m.name).toLowerCase().includes(safeSearch));
    const filteredBusinessModels = businessModels.filter((m: any) => (m.blueprintName || m.name).toLowerCase().includes(safeSearch));
    const filteredFoundationModels = foundationModels.filter((m: any) => (m.blueprintName || m.name).toLowerCase().includes(safeSearch));

    useEffect(() => {
        if (searchQuery) {
            setShowCustom(true);
            setShowBusiness(true);
            setShowSystem(true);
        }
    }, [searchQuery]);

    useEffect(() => {
        if (!selectedCollection && appModels && appModels.length > 0) {
            setSelectedCollection(appModels[0].blueprintName || appModels[0].name);
        }
    }, [appModels, selectedCollection]);

    const fetchObjects = async () => {
        if (!selectedCollection) return;

        const currentModel = models?.find((m: any) => (m.blueprintName || m.name) === selectedCollection);
        const includeObj: Record<string, boolean> = {};
        if (currentModel && currentModel.fields) {
            currentModel.fields.forEach((f: any) => {
                if (f.kind === 'object' && f.relationFromFields?.length > 0) {
                    includeObj[f.name] = true;
                }
            });
        }

        const body: any = { operation: 'findMany', where: {} };
        if (Object.keys(includeObj).length > 0) {
            body.include = includeObj;
        }

        setLoading(true);
        try {
            const res = await fetch(`/api/admin/data/${selectedCollection}/query`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'X-App-Source': (import.meta as any).env.VITE_APPLICATION_ID || 'admin-app'
                },
                body: JSON.stringify(body)
            });
            const json = await res.json();
            if (json.success) {
                setObjects(json.data);
            } else {
                setError(json.error || `Failed to load ${selectedCollection} records`);
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token && selectedCollection) fetchObjects();
    }, [token, selectedCollection]);

    const handleArchive = async (id: string) => {
        if (!confirm('Delete this Record permanently?')) return;
        try {
            const res = await fetch(`/api/admin/data/${selectedCollection}/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'X-App-Source': (import.meta as any).env.VITE_APPLICATION_ID || 'admin-app'
                }
            });
            const json = await res.json();
            if (json.success) {
                fetchObjects();
                if (selectedObject?.id === id) setSelectedObject(null);
            } else {
                alert(json.error);
            }
        } catch (e: any) {
            alert(e.message);
        }
    };

    const filteredObjects = objects || [];

    return (
        <div className="flex h-[calc(100vh-64px)] w-full overflow-hidden bg-background border rounded-lg shadow-sm">
            {/* Left Sidebar - Collections List */}
            <div className="w-80 border-r bg-card/30 flex flex-col">
                <div className="p-4 border-b bg-card/50 backdrop-blur-sm shrink-0 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                        <List className="w-4 h-4 text-primary" />
                        <span>Collections</span>
                    </div>
                </div>
                
                <div className="px-4 pt-4 pb-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Find collection..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-background border rounded-md pl-9 pr-3 py-1.5 text-sm outline-none focus:border-primary/50 transition-colors"
                        />
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-3 space-y-6 custom-scrollbar">
                    {modelsLoading && <div className="text-center text-xs text-muted-foreground py-8 animate-pulse">Loading collections...</div>}
                    
                    {!modelsLoading && filteredAppModels.length > 0 && (
                        <div className="space-y-2">
                            <button 
                                onClick={() => setShowCustom(!showCustom)}
                                className="w-full text-xs font-semibold uppercase tracking-wider text-muted-foreground px-3 flex items-center justify-between hover:text-foreground transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <Box className="w-3.5 h-3.5" /> App Collections
                                </div>
                                {showCustom ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                            {showCustom && filteredAppModels.map((m: any) => (
                                <button
                                    key={m.name}
                                    onClick={() => setSelectedCollection(m.blueprintName || m.name)}
                                    className={cn(
                                        "w-full text-left px-3 py-2.5 rounded-md text-sm transition-all duration-200 border",
                                        selectedCollection === (m.blueprintName || m.name)
                                            ? "bg-primary/10 border-primary/30 text-primary font-medium shadow-sm" 
                                            : "bg-transparent border-transparent hover:bg-accent hover:border-border text-foreground"
                                    )}
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        <Database className="w-3.5 h-3.5 opacity-70" />
                                        <span className="truncate">{m.blueprintName || m.name}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}

                    {!modelsLoading && filteredBusinessModels.length > 0 && (
                        <div className="space-y-2 pt-2 border-t">
                            <button 
                                onClick={() => setShowBusiness(!showBusiness)}
                                className="w-full text-xs font-semibold uppercase tracking-wider text-amber-500/80 px-3 flex items-center justify-between hover:text-amber-500 transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <Briefcase className="w-3.5 h-3.5" /> Business Logic
                                </div>
                                {showBusiness ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                            {showBusiness && filteredBusinessModels.map((m: any) => (
                                <button
                                    key={m.name}
                                    onClick={() => setSelectedCollection(m.blueprintName || m.name)}
                                    className={cn(
                                        "w-full text-left px-3 py-2.5 rounded-md text-sm transition-all duration-200 border",
                                        selectedCollection === (m.blueprintName || m.name)
                                            ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 font-medium shadow-sm" 
                                            : "bg-transparent border-transparent hover:bg-accent hover:border-border text-foreground opacity-80"
                                    )}
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        <Database className="w-3.5 h-3.5 opacity-50" />
                                        <span className="truncate">{m.blueprintName || m.name}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}

                    {!modelsLoading && filteredFoundationModels.length > 0 && (
                        <div className="space-y-2 pt-2 border-t">
                            <button 
                                onClick={() => setShowSystem(!showSystem)}
                                className="w-full text-xs font-semibold uppercase tracking-wider text-indigo-500/80 px-3 flex items-center justify-between hover:text-indigo-400 transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <LayoutTemplate className="w-3.5 h-3.5" /> Foundation
                                </div>
                                {showSystem ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                            {showSystem && filteredFoundationModels.map((m: any) => (
                                <button
                                    key={m.name}
                                    onClick={() => setSelectedCollection(m.blueprintName || m.name)}
                                    className={cn(
                                        "w-full text-left px-3 py-2.5 rounded-md text-sm transition-all duration-200 border",
                                        selectedCollection === (m.blueprintName || m.name)
                                            ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 font-medium shadow-sm" 
                                            : "bg-transparent border-transparent hover:bg-accent hover:border-border text-foreground opacity-80"
                                    )}
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        <Database className="w-3.5 h-3.5 opacity-50" />
                                        <span className="truncate">{m.blueprintName || m.name}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}

                    {!modelsLoading && filteredAppModels.length === 0 && filteredBusinessModels.length === 0 && filteredFoundationModels.length === 0 && (
                        <div className="text-center text-xs text-muted-foreground py-8 px-4 border border-dashed rounded-lg bg-muted/20">
                            No collections matched "{searchQuery}".
                        </div>
                    )}
                </div>
            </div>

            {/* Middle Pane - Data Table */}
            <div className="flex-1 overflow-y-auto bg-background p-6">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Data Explorer</h1>
                        <p className="text-muted-foreground mt-1">
                            Browse, search, and manage your custom application records.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button 
                            onClick={fetchObjects} 
                            className="px-4 py-2 border border-slate-700 rounded-md hover:bg-slate-800 text-sm font-medium transition-colors"
                        >
                            Refresh
                        </button>
                        {selectedCollection && (
                            <button 
                                onClick={() => { setSelectedObject(null); setIsEditing(true); setEditFormData({}); }} 
                                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm font-medium transition-colors"
                            >
                                + New Record
                            </button>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="bg-destructive/15 text-destructive p-4 rounded-md mb-6">
                        {error}
                    </div>
                )}

                {!selectedCollection ? (
                    <div className="text-center py-12 border rounded-lg bg-muted/10">
                        <Database className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                        <h3 className="text-lg font-medium">No Collection Selected</h3>
                        <p className="text-muted-foreground">Select a collection from the sidebar to view its records.</p>
                    </div>
                ) : (
                    <div className="border rounded-md">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-muted text-muted-foreground uppercase text-xs">
                                <tr>
                                    <th className="px-4 py-3">ID</th>
                                    <th className="px-4 py-3">Collection Type</th>
                                    {isAdminApp && <th className="px-4 py-3">Tenant / App</th>}
                                    <th className="px-4 py-3">Preview</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                                            Loading Records...
                                        </td>
                                    </tr>
                                ) : filteredObjects.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                                            No records found for {selectedCollection}.
                                        </td>
                                    </tr>
                                ) : filteredObjects.map(obj => (
                                    <tr key={obj.id} className="border-t hover:bg-muted/50 cursor-pointer" onClick={() => setSelectedObject(obj)}>
                                        <td className="px-4 py-3 font-mono text-xs">{obj.id.slice(0, 8)}...</td>
                                        <td className="px-4 py-3 font-semibold">{selectedCollection}</td>
                                        {isAdminApp && (
                                            <td className="px-4 py-3 text-xs text-muted-foreground truncate max-w-[150px]" title={`Tenant: ${obj.tenantId} \nApp: ${obj.applicationId}`}>
                                                {obj.tenantId?.slice(0, 8) || 'GLOBAL'} / {obj.applicationId === 'admin-app' ? 'Hub' : obj.applicationId?.slice(0, 8)}
                                            </td>
                                        )}
                                        <td className="px-4 py-3 text-xs text-muted-foreground truncate max-w-[200px]">
                                            {Object.entries(obj).filter(([k, v]) => typeof v === 'object' && v !== null && k !== 'envelope').map(([k, v]: [string, any]) => (
                                                <span key={k} className="mr-2 px-1.5 py-0.5 bg-muted rounded text-xs">
                                                    {v.name || v.title || v.email || v.id}
                                                </span>
                                            ))}
                                            {obj.name || obj.title || obj.email || (obj.envelope?._platform?.name || obj.envelope?._platform?.title || obj.envelope?._platform?.email) || '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${(obj.lifecycle || obj.status) === 'ACTIVE' || !obj.lifecycle ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                                                {obj.lifecycle || obj.status || 'ACTIVE'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right space-x-2">
                                            <button 
                                                className="px-3 py-1 text-xs font-medium text-red-500 hover:bg-red-500/10 rounded transition-colors"
                                                onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleArchive(obj.id); }}
                                            >
                                                Archive
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Right Pane - Inspector Sidebar / Edit Form */}
            {(selectedObject || isEditing) && (() => {
                const currentModel = models?.find((m: any) => (m.blueprintName || m.name) === selectedCollection);
                const editableFields = currentModel?.fields.filter((f: any) => !f.isId && !f.isUpdatedAt && f.name !== 'createdAt' && f.kind !== 'object' && !f.isGenerated) || [];
                
                const handleSave = async () => {
                    setSubmitting(true);
                    try {
                        const method = selectedObject ? 'PUT' : 'POST';
                        const url = selectedObject 
                            ? `/api/admin/data/${selectedCollection}/${selectedObject.id}`
                            : `/api/admin/data/${selectedCollection}`;
                            
                        const res = await fetch(url, {
                            method,
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`,
                                'X-App-Source': (import.meta as any).env.VITE_APPLICATION_ID || 'admin-app'
                            },
                            body: JSON.stringify(editFormData)
                        });
                        const json = await res.json();
                        if (json.success) {
                            fetchObjects();
                            setIsEditing(false);
                            if (selectedObject) setSelectedObject(json.data);
                        } else {
                            alert(json.error);
                        }
                    } catch (e: any) {
                        alert(e.message);
                    } finally {
                        setSubmitting(false);
                    }
                };

                return (
                    <div className="w-[400px] border-l bg-card pl-6 pr-4 py-6 overflow-y-auto h-full shadow-xl z-10 shrink-0">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-bold text-lg">{isEditing ? (selectedObject ? 'Edit Record' : 'New Record') : 'Record Details'}</h3>
                            <div className="space-x-2">
                                {!isEditing && (
                                    <button 
                                        className="text-xs px-2 py-1 bg-indigo-500/10 text-indigo-600 rounded-md hover:bg-indigo-500/20 transition-colors"
                                        onClick={() => { setIsEditing(true); setEditFormData(selectedObject); }}
                                    >
                                        Edit
                                    </button>
                                )}
                                <button 
                                    className="text-xs px-2 py-1 bg-muted rounded-md text-muted-foreground hover:text-foreground transition-colors"
                                    onClick={() => { setSelectedObject(null); setIsEditing(false); }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>

                        {isEditing ? (
                            <div className="space-y-4">
                                {editableFields.map((f: any) => {
                                    // Detect if this field is a foreign key for a relation
                                    const relationField = currentModel?.fields.find((rel: any) => rel.kind === 'object' && rel.relationFromFields?.includes(f.name));
                                    
                                    return (
                                        <div key={f.name} className="grid gap-1.5">
                                            <label className="text-xs font-semibold uppercase text-muted-foreground">{f.name}</label>
                                            {relationField ? (
                                                <LookupSelect 
                                                    modelType={relationField.type} 
                                                    value={editFormData[f.name] || ''} 
                                                    onChange={(val) => setEditFormData({ ...editFormData, [f.name]: val })} 
                                                />
                                            ) : (
                                                <input 
                                                    type={f.type === 'Int' ? 'number' : 'text'}
                                                    value={editFormData[f.name] ?? ''}
                                                    onChange={(e) => setEditFormData({ ...editFormData, [f.name]: f.type === 'Int' ? parseInt(e.target.value) : e.target.value })}
                                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                                />
                                            )}
                                        </div>
                                    );
                                })}
                                <button 
                                    onClick={handleSave}
                                    disabled={submitting}
                                    className="w-full mt-6 bg-indigo-600 text-white rounded-md py-2 text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {submitting ? 'Saving...' : 'Save Record'}
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {Object.entries(selectedObject).filter(([k]) => k !== 'envelope').map(([key, value]) => (
                                    <div key={key} className="border-b border-border/50 pb-2">
                                        <span className="text-xs text-muted-foreground uppercase font-semibold block mb-1">{key}</span>
                                        <span className="text-sm break-words">
                                            {typeof value === 'object' && value !== null ? (
                                                <span className="bg-muted px-2 py-1 rounded text-xs">{(value as any).name || (value as any).email || (value as any).title || (value as any).id}</span>
                                            ) : String(value)}
                                        </span>
                                    </div>
                                ))}
                                {selectedObject.envelope?._platform && Object.entries(selectedObject.envelope._platform).map(([key, value]) => (
                                    <div key={key} className="border-b border-border/50 pb-2">
                                        <span className="text-xs text-muted-foreground uppercase font-semibold block mb-1">ENV: {key}</span>
                                        <span className="text-sm break-words">{typeof value === 'object' ? JSON.stringify(value) : String(value)}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            })()}
        </div>
    );
};
