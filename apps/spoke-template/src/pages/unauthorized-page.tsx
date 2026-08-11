import { ShieldAlert } from "lucide-react";
import { Button } from "@appsimple/ui";
import { useAuth } from "@appsimple/shared-features";

export function UnauthorizedPage() {
  const { logout } = useAuth();
  
  const handleLogout = () => {
    logout();
    window.location.href = '/auth/login';
  };

  return (
    <div data-testid="unauthorized-page" className="min-h-screen flex flex-col items-center justify-center bg-background p-4 text-center">
      <ShieldAlert className="w-16 h-16 text-destructive mb-6" />
      <h1 className="text-3xl font-bold tracking-tight mb-2">Access Denied</h1>
      <p className="text-muted-foreground max-w-md mb-8">
        Your account does not possess the required administrative privileges to access this secure zone. Please contact a system administrator if you believe this is a mistake.
      </p>
      <div className="flex gap-4 items-center justify-center">
        <Button variant="outline" onClick={() => window.location.href = '/'}>
          Return to Hub
        </Button>
        <Button onClick={handleLogout}>
          Sign Out safely
        </Button>
      </div>
    </div>
  );
}
