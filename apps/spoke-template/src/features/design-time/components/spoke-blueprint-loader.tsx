import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useBlueprintStore } from '@appsimple/shared-features/src/design-time/store/blueprint-store';
import { useAuth } from '@appsimple/shared-features/src/core/providers/auth-provider';

export function SpokeBlueprintLoader() {
  const setApiToken = useBlueprintStore(state => state.setApiToken);
  const { token } = useAuth();

  useEffect(() => {
    if (token) {
      setApiToken(token);
    }
  }, [token, setApiToken]);

  return <Outlet />;
}
