import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge } from '@appsimple/ui';
import { Database, Trash2, ShieldAlert, Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../core/providers/auth-provider';
import { getDetachedSchemas, purgeDetachedSchema } from '../api/blueprint-api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export function SchemaCleanupPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [schemas, setSchemas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSchemas = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await getDetachedSchemas(token);
      setSchemas(data);
    } catch (err: any) {
      toast.error('Failed to load detached schemas', { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchemas();
  }, [token]);

  const handlePurge = async (id: string, name: string) => {
    if (!token) return;
    if (!confirm(`Are you absolutely sure you want to permanently delete the metadata for "${name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await purgeDetachedSchema(token, id);
      toast.success(`Purged detached schema: ${name}`);
      await fetchSchemas();
    } catch (err: any) {
      toast.error(`Failed to purge ${name}`, { description: err.message });
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-12 px-4 space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate('/admin/design-time')}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold tracking-tight font-mono flex items-center gap-2">
            <Database className="w-8 h-8 text-rose-600" /> Schema Cleanup Utility
          </h1>
          <p className="text-muted-foreground">
            Manage and purge detached Data Objects that are no longer referenced by active Blueprints.
          </p>
        </div>
      </div>

      <Card className="border-rose-200">
        <CardHeader className="bg-rose-50/50">
          <CardTitle className="text-rose-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" /> Detached Metadata
          </CardTitle>
          <CardDescription>
            These schemas exist in the App Data registry but are missing from their application's active blueprint.
            Purging them will remove their metadata permanently, resolving destructive migration conflicts.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-rose-300" />
              <span>Scanning registry...</span>
            </div>
          ) : schemas.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground bg-slate-50 border-t">
              No detached schemas found. The registry is clean.
            </div>
          ) : (
            <div className="divide-y border-t">
              {schemas.map((schema) => (
                <div key={schema.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-900">{schema.name}</span>
                    <span className="text-sm text-slate-500">
                      App ID: {schema.application?.name || schema.applicationId} • Updated: {new Date(schema.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className="text-rose-600 border-rose-200 bg-rose-50">Orphaned</Badge>
                    <Button variant="destructive" size="sm" onClick={() => handlePurge(schema.id, schema.name)}>
                      <Trash2 className="w-4 h-4 mr-2" /> Purge
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
