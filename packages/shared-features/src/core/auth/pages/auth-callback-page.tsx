// @ts-nocheck
import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../providers/auth-provider";
import { Loader2 } from "lucide-react";

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();

  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    
    const token = searchParams.get("token");
    const error = searchParams.get("error");

    if (!token && !error) return;
    
    hasProcessed.current = true;

    if (error) {
      toast.error(`Authentication Failed: ${error}`);
      navigate("/auth/login", { replace: true });
      return;
    }

    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        // Patching local TS lint for roleId strictness depending on Auth Provider implementations
        login(token, {
           id: payload.id,
           email: payload.email,
           role: payload.role,
           firstName: payload.firstName || payload.email.split('@')[0],
           lastName: payload.lastName || '',
           roleId: 'sso_injected_role',
           permissions: payload.permissions || []
        } as any);
        toast.success("Identity Verified via Identity Provider!");
        navigate("/", { replace: true });
      } catch (e) {
        toast.error("Invalid token payload returned from Identity Bridge.");
        navigate("/auth/login", { replace: true });
      }
    } else {
      toast.error("No authorization token received from Provider.");
      navigate("/auth/login", { replace: true });
    }
  }, [searchParams, navigate, login]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950/20 backdrop-blur-3xl">
      <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
      <h2 className="text-xl font-semibold text-zinc-200">Processing Secure Bridge...</h2>
      <p className="text-zinc-400 text-sm mt-2">Authenticating credentials against Identity Provider.</p>
    </div>
  );
}
