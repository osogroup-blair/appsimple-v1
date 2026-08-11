import { useState, useEffect } from 'react';
import { useAuth } from '../../../app/providers/auth-provider';
import { useUpdateProfile } from '../api/profile';
import { Input, Button } from '@appsimple/ui';
import { toast } from 'sonner';
import { Save, Mail, ShieldAlert } from 'lucide-react';

export function ProfilePage() {
  const { user } = useAuth();
  const updateProfileMutation = useUpdateProfile();
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');

  // Hydrate local form state when the active user payload mounts
  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '');
      setLastName(user.lastName || '');
      setBio(user.bio || '');
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfileMutation.mutateAsync({ firstName, lastName, bio });
      toast.success('Profile Settings updated successfully!');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in duration-500" data-testid="page-profile">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
        <p className="text-muted-foreground mt-2">Manage your personal settings, display name, and bio.</p>
      </div>

      <div className="grid gap-8 md:grid-cols-[1fr_300px]">
        <div className="p-6 bg-card border rounded-xl shadow-sm">
          <form onSubmit={handleSave} className="space-y-6" data-testid="form-profile">
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">First Name</label>
                <Input 
                  data-testid="input-firstName"
                  value={firstName} 
                  onChange={e => setFirstName(e.target.value)} 
                  placeholder="e.g. Jane"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Last Name</label>
                <Input 
                  data-testid="input-lastName"
                  value={lastName} 
                  onChange={e => setLastName(e.target.value)} 
                  placeholder="e.g. Doe"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Short Biography</label>
              <Input 
                data-testid="input-bio"
                value={bio} 
                onChange={e => setBio(e.target.value)} 
                placeholder="Software Engineer at Acme Corp"
              />
              <p className="text-xs text-muted-foreground">Briefly describe your role or expertise.</p>
            </div>

            <div className="pt-4 border-t flex justify-end">
              <Button type="submit" disabled={updateProfileMutation.isPending} data-testid="btn-save-profile" data-state={updateProfileMutation.isPending ? "loading" : "idle"}>
                <Save className="w-4 h-4 mr-2" />
                {updateProfileMutation.isPending ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </div>

        {/* Identity Context - Readonly locked telemetry */}
        <div className="space-y-6">
          <div className="p-6 bg-muted/30 border rounded-xl space-y-6">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4">Identity Read-Only</h3>
            
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                Email Address
              </label>
              <Input data-testid="input-email-readonly" value={user.email} disabled className="opacity-70 bg-muted" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-muted-foreground" />
                System Role
              </label>
              <Input data-testid="input-role-readonly" value={user.role?.name || 'Unassigned'} disabled className="opacity-70 bg-muted" />
              <p className="text-xs text-muted-foreground mt-2">
                Your role determines your access to the Admin Dashboard. Role modifications require an administrator constraint.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
