import { Outlet } from "react-router-dom";

export function AuthShell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4" data-testid="auth-layout">
      <div id="playwright-app-ready" className="sr-only" aria-hidden="true" />
      <div className="w-full max-w-md">
        {children || <Outlet />}
      </div>
    </div>
  );
}
