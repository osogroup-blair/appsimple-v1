import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { router } from './app/router'
import { AppProviders } from './app/providers'
import './index.css'

import { ErrorBoundary } from './shared-features';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>
  </ErrorBoundary>,
)
