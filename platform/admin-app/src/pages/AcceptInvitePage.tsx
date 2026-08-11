import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Input } from '@appsimple/ui';
import { toast } from 'sonner';

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setEmail(searchParams.get('email') || '');
    setCode(searchParams.get('code') || '');
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, name, password })
      });
      
      const json = await res.json();
      
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to verify invitation code');
      }

      // Automatically sign in upon successful acceptance
      localStorage.setItem('admin-token', json.data.token);
      localStorage.setItem('admin-user', JSON.stringify(json.data.user));
      
      toast.success('Account claimed successfully!');
      
      // Full page reload forces the AuthProvider to fetch localStorage tokens
      window.location.href = '/admin';
      
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-card p-8 rounded-xl border border-border shadow-lg">
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-bold tracking-tight">Claim Your Account</h2>
        <p className="text-sm text-muted-foreground mt-2">Finish setting up your profile below.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Email Address</label>
          <Input 
            type="email" 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
            disabled 
            className="opacity-70"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Invitation Code</label>
          <Input 
            value={code} 
            onChange={e => setCode(e.target.value)} 
            required 
            placeholder="6-digit code"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Full Name</label>
          <Input 
            value={name} 
            onChange={e => setName(e.target.value)} 
            required 
            placeholder="Jane Doe"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">New Password</label>
          <Input 
            type="password" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            required 
            placeholder="At least 6 characters"
          />
        </div>

        <Button type="submit" className="w-full mt-4" disabled={isLoading}>
          {isLoading ? 'Verifying...' : 'Set Password & Login'}
        </Button>
      </form>
    </div>
  );
}
