// @ts-nocheck
import React, { useState } from 'react';
import type { FieldDef } from '@appsimple/shared-types';
import { useSpokeMutate } from '../lib/spoke-object-client';

interface DynamicCrudFormProps {
    spokeId: string;
    fieldDefs: FieldDef[];
    data: Record<string, any>;
    onSync?: () => void;
}

export const DynamicCrudForm: React.FC<DynamicCrudFormProps> = ({ spokeId, fieldDefs, data, onSync }) => {
    const { setProperty, saving } = useSpokeMutate(spokeId, onSync);
    const [pendingEdits, setPendingEdits] = useState<Record<string, any>>({});
    
    // Feature Extension: Add Dynamic Property
    const [newKey, setNewKey] = useState("");
    const [newType, setNewType] = useState("string");

    const handleSyncAll = async () => {
        for (const [path, val] of Object.entries(pendingEdits)) {
            if (val !== getNestedValue(data, path)) {
                await setProperty(path, val);
            }
        }
        setPendingEdits({});
    };

    const handleAddField = async () => {
        if (!newKey) return;
        let defaultVal: any = "";
        if (newType === "number") defaultVal = 0;
        if (newType === "boolean") defaultVal = false;
        if (newType === "object") defaultVal = {};
        
        await setProperty(newKey, defaultVal);
        setNewKey("");
    };

    const handleFieldChange = (path: string, val: any) => {
        setPendingEdits(prev => ({ ...prev, [path]: val }));
    };

    const handleBlur = async (path: string) => {
        if (pendingEdits[path] !== undefined && pendingEdits[path] !== getNestedValue(data, path)) {
            await setProperty(path, pendingEdits[path]);
        }
    };

    const getValue = (path: string) => {
        return pendingEdits[path] !== undefined ? pendingEdits[path] : getNestedValue(data, path);
    };

    const renderField = (def: FieldDef, depth = 0) => {
        const value = getValue(def.path);
        
        // Tailwind classes for consistent styling
        const inputClass = "w-full px-3 py-2 bg-slate-800 text-white rounded border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-colors duration-200";
        const labelClass = "block text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wider";

        let inputElement = null;

        switch (def.type) {
            case 'string':
            case 'unknown':
                inputElement = (
                    <input
                        type="text"
                        className={inputClass}
                        value={value || ''}
                        onChange={(e) => handleFieldChange(def.path, e.target.value)}
                        onBlur={() => handleBlur(def.path)}
                        placeholder={`Enter ${def.label || def.path}`}
                    />
                );
                break;
            case 'number':
                inputElement = (
                    <input
                        type="number"
                        className={inputClass}
                        value={value || 0}
                        onChange={(e) => handleFieldChange(def.path, parseFloat(e.target.value))}
                        onBlur={() => handleBlur(def.path)}
                    />
                );
                break;
            case 'boolean':
                inputElement = (
                    <div className="flex items-center h-10">
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={!!value}
                                onChange={(e) => {
                                    handleFieldChange(def.path, e.target.checked);
                                    setProperty(def.path, e.target.checked); // Checkboxes update immediately
                                }}
                            />
                            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
                            <span className="ml-3 text-sm font-medium text-slate-300">{value ? 'True' : 'False'}</span>
                        </label>
                    </div>
                );
                break;
            case 'object':
                return (
                    <div className={`mt-4 p-4 rounded-lg bg-slate-900 border border-slate-800 ${depth > 0 ? 'ml-4' : ''}`} key={def.path}>
                        <h4 className="text-sm font-bold text-slate-200 mb-3">{def.label || def.path}</h4>
                        <div className="space-y-4">
                            {def.children?.map(child => renderField(child, depth + 1))}
                        </div>
                    </div>
                );
            case 'array': {
                const arrValue = Array.isArray(value) ? value : [];
                return (
                    <div className={`mt-4 p-4 rounded-lg bg-slate-900 border border-slate-800 border-l-4 border-l-indigo-500`} key={def.path}>
                        <h4 className="text-sm font-bold text-slate-200 mb-3">{def.label || def.path} (Array)</h4>
                        {/* Existing items as removable tags */}
                        <div className="flex flex-wrap gap-2 mb-3">
                            {arrValue.map((item: any, i: number) => (
                                <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 text-slate-200 text-xs rounded-md border border-slate-700">
                                    {typeof item === 'object' ? JSON.stringify(item) : String(item)}
                                    <button
                                        className="hover:text-red-400 transition"
                                        onClick={() => {
                                            const updated = [...arrValue];
                                            updated.splice(i, 1);
                                            setProperty(def.path, updated);
                                        }}
                                    >×</button>
                                </span>
                            ))}
                            {arrValue.length === 0 && <span className="text-xs text-slate-500 italic">Empty array</span>}
                        </div>
                        {/* Add item input */}
                        <div className="flex gap-2">
                            <input
                                className="flex-1 px-3 py-1.5 bg-slate-800 text-white text-sm rounded border border-slate-700 focus:border-indigo-500 outline-none placeholder:text-slate-600"
                                placeholder="Add item..."
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && (e.target as HTMLInputElement).value.trim()) {
                                        const newVal = (e.target as HTMLInputElement).value.trim();
                                        setProperty(def.path, [...arrValue, newVal]);
                                        (e.target as HTMLInputElement).value = '';
                                    }
                                }}
                            />
                            <button
                                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded transition"
                                onClick={(e) => {
                                    const input = (e.target as HTMLElement).previousElementSibling as HTMLInputElement;
                                    if (input?.value.trim()) {
                                        setProperty(def.path, [...arrValue, input.value.trim()]);
                                        input.value = '';
                                    }
                                }}
                            >Add</button>
                        </div>
                    </div>
                );
            }
            default:
                inputElement = <span className="text-slate-500 text-sm">Unsupported type: {def.type}</span>;
        }

        return (
            <div key={def.path} className="mb-4">
                <label className={labelClass}>
                    {def.label || def.path.split('.').pop()}
                    {saving && pendingEdits[def.path] !== undefined && <span className="ml-2 text-indigo-400 normal-case tracking-normal">Saving...</span>}
                </label>
                {inputElement}
            </div>
        );
    };

    if (!fieldDefs || fieldDefs.length === 0) {
        return (
            <div className="dynamic-crud-form w-full max-w-3xl">
                <div className="p-8 text-center text-slate-500 border border-dashed border-slate-700 rounded-lg mb-6">
                    No dynamic fields detected. The Spoke Object is empty or uninitialized.
                </div>
                
                {/* Seed Initial Property UI */}
                <div className="mt-8 p-6 bg-slate-900 border border-slate-800 rounded-xl">
                    <h3 className="text-sm font-bold text-slate-200 mb-4">Initialize Root Property</h3>
                    <div className="flex gap-3 items-end">
                        <div className="flex-1">
                            <label className="block text-xs font-semibold text-slate-400 mb-1 tracking-wider uppercase">Property Key</label>
                            <input 
                                className="w-full px-3 py-2 bg-slate-800 text-white rounded border border-slate-700 focus:border-indigo-500 outline-none placeholder:text-slate-600" 
                                placeholder="e.g. companyName" 
                                value={newKey} onChange={e => setNewKey(e.target.value)} 
                            />
                        </div>
                        <div className="w-48">
                            <label className="block text-xs font-semibold text-slate-400 mb-1 tracking-wider uppercase">Data Type</label>
                            <select 
                                className="w-full px-3 py-2 bg-slate-800 text-white rounded border border-slate-700 focus:border-indigo-500 outline-none"
                                value={newType} onChange={e => setNewType(e.target.value)}
                            >
                                <option value="string">String (Text)</option>
                                <option value="number">Number</option>
                                <option value="boolean">Boolean (True/False)</option>
                                <option value="object">Object (Nested)</option>
                            </select>
                        </div>
                        <button onClick={handleAddField} disabled={saving || !newKey} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded disabled:opacity-50">
                            Create Field
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="dynamic-crud-form w-full max-w-3xl pb-16">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-800">
                <h3 className="text-lg font-bold text-white">Fluid Properties</h3>
                <button 
                    onClick={handleSyncAll}
                    disabled={Object.keys(pendingEdits).length === 0 || saving}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold rounded transition-colors"
                >
                    {saving ? 'Syncing...' : 'Sync Active Edits'}
                </button>
            </div>
            
            {fieldDefs.map(def => renderField(def, 0))}

            <div className="mt-12 p-6 bg-slate-900 border border-slate-800 rounded-xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                <h3 className="text-sm font-bold text-slate-200 mb-4 tracking-wide">Add Root Property</h3>
                <div className="flex gap-3 items-end">
                    <div className="flex-1">
                        <label className="block text-xs font-semibold text-slate-400 mb-1 tracking-wider uppercase">Property Key</label>
                        <input 
                            className="w-full px-3 py-2 bg-slate-800 text-white rounded border border-slate-700 focus:border-indigo-500 outline-none placeholder:text-slate-600" 
                            placeholder="e.g. metadata_blob" 
                            value={newKey} onChange={e => setNewKey(e.target.value)} 
                        />
                    </div>
                    <div className="w-48">
                        <label className="block text-xs font-semibold text-slate-400 mb-1 tracking-wider uppercase">Data Type</label>
                        <select 
                            className="w-full px-3 py-2 bg-slate-800 text-white rounded border border-slate-700 focus:border-indigo-500 outline-none"
                            value={newType} onChange={e => setNewType(e.target.value)}
                        >
                            <option value="string">String</option>
                            <option value="number">Number</option>
                            <option value="boolean">Boolean</option>
                            <option value="object">Object (Nested)</option>
                        </select>
                    </div>
                    <button onClick={handleAddField} disabled={saving || !newKey} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded disabled:opacity-50">
                        Add Target
                    </button>
                </div>
            </div>
        </div>
    );
};

// Helper for dot-notation getters
function getNestedValue(obj: any, path: string): any {
    if (!obj || !path) return undefined;
    const parts = path.split('.');
    let curr = obj;
    for (const p of parts) {
        if (curr === null || curr === undefined) return undefined;
        curr = curr[p];
    }
    return curr;
}
