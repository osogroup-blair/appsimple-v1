import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button, Input } from '@appsimple/ui';
import { toast } from 'sonner';

export function SignupPage() {
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [providers, setProviders] = useState<{ id: string, name: string, metadataUrl?: string }[]>([]);

  useEffect(() => {
    fetch('/api/auth/sso/providers')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setProviders(data.data.filter((p: any) => p.isActive));
        }
      })
      .catch(console.error);
  }, []);

  const handleSsoClick = (providerMap: any) => {
    toast.info(`Initializing ${providerMap.name} OIDC Flow...`);
    window.location.href = `/api/auth/sso/authorize?id=${providerMap.id}&sourcePort=11403`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const parts = name.trim().split(' ');
      const firstName = parts[0];
      const lastName = parts.slice(1).join(' ');

      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, firstName, lastName })
      });
      
      const json = await res.json();
      
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to register account');
      }

      toast.success('Registration successful. Please log in.');
      navigate('/auth/login');
      
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[400px] flex flex-col gap-8 text-center pt-8" data-testid="page-signup">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-100">Create an account</h1>
        <p className="text-sm text-zinc-400 mt-2">Enter your email below to completely set up your account</p>
      </div>

      <div className="flex flex-col gap-4">
        {providers.map(provider => (
          <Button
            key={provider.id}
            data-testid={`btn-sso-${provider.name.toLowerCase().replace(/\s+/g,'-')}`}
            variant="outline"
            type="button"
            className="w-full flex items-center justify-center gap-2 h-11"
            onClick={() => handleSsoClick(provider)}
            disabled={isLoading}
          >
            {provider.name.toLowerCase().includes('google') ? (
              <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
            ) : null}
            Sign up with {provider.name}
          </Button>
        ))}

        {providers.length > 0 && (
          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-zinc-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#09090b] px-2 text-zinc-500">Or continue with</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left" data-testid="form-signup">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <Input
              data-testid="input-signup-name"
              placeholder="John Doe"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isLoading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <Input
              data-testid="input-signup-email"
              type="email"
              placeholder="name@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <Input
              data-testid="input-signup-password"
              type="password"
              placeholder="Minimum 6 characters"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
            />
          </div>
          <Button type="submit" className="w-full mb-4" disabled={isLoading} data-testid="btn-submit-signup">
            {isLoading ? "Creating Account..." : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-zinc-400 mt-2">
          Already have an account?{" "}
          <Link to="/auth/login" className="text-zinc-50 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
