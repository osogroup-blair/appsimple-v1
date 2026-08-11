import { useState, useEffect } from 'react';
import { useSettings, useUpdateSetting } from '../../core/api/settings';
import { Input, Button } from '@appsimple/ui';
import { toast } from 'sonner';
import { Globe, Settings2, Save, Blocks } from 'lucide-react';
import { Link } from 'react-router-dom';

export function SettingsPage() {
  const { data: settings, isLoading } = useSettings();
  const updateSetting = useUpdateSetting();
  const [localValues, setLocalValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (settings) {
      const vals: Record<string, string> = {};
      settings.forEach((s: any) => vals[s.key] = s.value);
      setLocalValues(vals);
    }
  }, [settings]);

  const handleSave = async (key: string) => {
    if (!localValues[key]) return;
    
    const promise = updateSetting.mutateAsync({ key, value: localValues[key] });
    toast.promise(promise, {
      loading: `Saving ${key}...`,
      success: `${key} updated securely!`,
      error: `Failed to update ${key}`
    });
  };

  if (isLoading) return <div>Loading Platform Settings...</div>;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Settings</h1>
        <p className="text-muted-foreground mt-2">Manage fundamental infrastructure behaviors directly via the Dashboard.</p>
      </div>

      <div className="bg-card border border-border p-6 rounded-lg space-y-8">
        {settings?.map((setting: any) => (
          <div key={setting.id} className="grid md:grid-cols-3 gap-6 pt-4 first:pt-0 items-start border-t border-border first:border-0">
            <div className="md:col-span-1">
              <div className="flex items-center gap-2">
                {setting.key === 'APP_DOMAIN' ? <Globe className="w-4 h-4 text-blue-500" /> : <Settings2 className="w-4 h-4 text-orange-500" />}
                <h3 className="font-semibold text-sm font-mono">{setting.key}</h3>
              </div>
              <p className="text-xs text-muted-foreground mt-1 leading-snug">
                {setting.description || 'Configures internal Gateway engine routing mechanics.'}
              </p>
            </div>
            <div className="md:col-span-2 flex gap-4">
              <Input
                value={localValues[setting.key] ?? ''}
                onChange={e => setLocalValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                className="font-mono text-sm"
              />
              <Button 
                onClick={() => handleSave(setting.key)} 
                disabled={localValues[setting.key] === setting.value}
                size="icon"
                variant="outline"
              >
                <Save className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border p-6 rounded-lg mt-8 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Blocks className="w-5 h-5 text-indigo-500" />
              Ecosystem Entities
            </h3>
            <p className="text-sm text-muted-foreground mt-1">Manage physical architectural blocks and abstract logic bindings via Tenants.</p>
          </div>
        </div>
        <div className="flex gap-4 border-t pt-4 border-dashed mt-4">
          <Button asChild className="shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white">
            <Link to="/admin/tenants">Manage Tenants</Link>
          </Button>
          <Button asChild className="shrink-0 bg-slate-800 hover:bg-slate-700 text-white" variant="outline">
            <Link to="/admin/settings/applications">Application Registry</Link>
          </Button>
          <Button asChild className="shrink-0 bg-teal-600 hover:bg-teal-700 text-white">
            <Link to="/admin/integrations">Connection Hub</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
