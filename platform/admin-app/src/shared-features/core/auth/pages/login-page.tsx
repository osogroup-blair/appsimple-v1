// @ts-nocheck
import { useState, useEffect } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import {
  Button,
  Input,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  Card,
  CardContent,
  CardHeader,
} from "@appsimple/ui";
import { toast } from "sonner";
import { useAuth } from "../../providers/auth-provider";
import { ShieldAlert, LogIn } from "lucide-react";
import { useAppIdentity } from '../../contexts/spoke-provider';

const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(1, { message: "Password is required" }),
});

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  const { appId } = useAppIdentity();
  const [isLoading, setIsLoading] = useState(false);
  const [ssoProviders, setSsoProviders] = useState<any[]>([]);
  const [branding, setBranding] = useState<any>({ primaryColor: '#8b5cf6', logoUrl: null, organizationName: 'Access Portal' });
  const [pageReady, setPageReady] = useState(false);

  useEffect(() => {
    // Phase 10.3: Hydrate active Interoperability Connectors dynamically isolating Identity layers securely
    fetch('/api/auth/sso/providers')
      .then(res => res.json())
      .then(data => {
         if (Array.isArray(data)) {
            setSsoProviders(data);
         }
      })
      .catch(console.error);

    // Fetch dynamic Branding UI metadata
    fetch('/api/auth/branding')
      .then(res => res.json())
      .then(resData => {
         if (resData.success && resData.data) {
            setBranding({
              primaryColor: resData.data.primaryColor || '#8b5cf6',
              logoUrl: resData.data.logoUrl || null,
              organizationName: resData.data.customDomain ? resData.data.customDomain.toUpperCase() : 'Access Portal'
            });
         }
      })
      .catch(console.error)
      .finally(() => setPageReady(true));
  }, []);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // If already authenticated, redirect away (must be AFTER all hook calls)
  if (isAuthenticated) {
    const from = location.state?.from?.pathname || "/";
    return <Navigate to={from} replace />;
  }

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "X-App-Source": appId, "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to login");
      }

      // If success, store in auth provider
      login(data.data.token, data.data.user);
      
      toast.success("Login successful");
      
      // Navigate back to the page they tried to visit before being redirected
      const from = location.state?.from?.pathname || "/";
      navigate(from, { replace: true });

    } catch (error: any) {
       toast.error(error.message || "An error occurred during login.");
    } finally {
      setIsLoading(false);
    }
  }

  const handleSsoClick = (providerMap: any) => {
     toast.info(`Initializing ${providerMap.name} OIDC Flow...`);
     window.location.href = `/api/auth/sso/authorize?id=${providerMap.id}`;
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 bg-zinc-950/20 backdrop-blur-3xl relative overflow-hidden"
      data-testid="login-page"
      data-ready={pageReady}
    >
      
      <Card className="w-full max-w-sm border-zinc-800 shadow-2xl z-10 bg-card/60 backdrop-blur-xl">
        <CardHeader className="text-center pb-4">
          <div className="w-12 h-12 bg-muted rounded-xl mb-6 mx-auto flex items-center justify-center shadow-inner overflow-hidden" style={{ backgroundColor: `${branding.primaryColor}10`, borderColor: `${branding.primaryColor}20`, borderWidth: '1px' }}>
             {branding.logoUrl ? (
                <img src={branding.logoUrl} alt="Logo" className="w-full h-full object-cover" />
             ) : (
                <ShieldAlert className="w-6 h-6" style={{ color: branding.primaryColor }} />
             )}
          </div>
          <h2 className="text-2xl font-bold text-center mb-2">Welcome Back</h2>
          <p className="text-sm text-center text-muted-foreground mb-2">Sign in to your account</p>
        </CardHeader>
        <CardContent>
          
          {/* Phase 10.3: Dynamic IAM SSO Routing Block */}
          {ssoProviders.length > 0 && (
            <div className="space-y-3 mb-6">
              {ssoProviders.map(provider => (
                 <Button 
                    key={provider.id} 
                    variant="outline" 
                    className="w-full justify-start h-11 text-zinc-200 border-border hover:bg-zinc-800 hover:text-white"
                    onClick={() => handleSsoClick(provider)}
                 >
                    <div className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center mr-3 border border-white/10">
                       <LogIn className="w-3 h-3 text-zinc-400" />
                    </div>
                    Continue with {provider.name}
                 </Button>
              ))}
              <div className="relative pt-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">or standard login</span>
                </div>
              </div>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" autoComplete="off" data-testid="login-form">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <label htmlFor="login-email" className="text-sm font-medium text-muted-foreground sr-only">Email Address</label>
                    <FormControl>
                      <Input id="login-email" data-testid="login-email" autoComplete="username" placeholder="Email Address" className="bg-muted/50" style={{ '--tw-ring-color': branding.primaryColor } as any} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <label htmlFor="login-password" className="text-sm font-medium text-muted-foreground sr-only">Password</label>
                    <FormControl>
                      <Input id="login-password" data-testid="login-password" autoComplete="current-password" type="password" placeholder="Password" className="bg-muted/50" style={{ '--tw-ring-color': branding.primaryColor } as any} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" data-testid="login-submit" className="w-full text-white font-semibold mt-6 border-0" style={{ backgroundColor: branding.primaryColor }} disabled={isLoading}>
                {isLoading ? "Signing in..." : "Continue"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
    </div>
  );
}
