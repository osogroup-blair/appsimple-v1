import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { router } from './app/router'
import { AppProviders } from './app/providers'
import { APP_ID } from './config/env'
import { ErrorBoundary } from '@appsimple/shared-features'
import './index.css'

import { installSpokeInterceptor } from '@appsimple/shared-features';

// Global fetch interceptor to scope API calls to this spoke-template instance
installSpokeInterceptor(APP_ID);

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <StrictMode>
      <AppProviders>
        <HelmetProvider>
          <RouterProvider router={router} />
        </HelmetProvider>
      </AppProviders>
    </StrictMode>
  </ErrorBoundary>,
)
