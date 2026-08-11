import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';

export interface ReproStep {
  action: string;
  expected?: string;
  actual?: string;
}

export interface BugReportPayload {
  subject: string;
  description: string;
  type: string;
  severity: string;
  source: string;
  reproSteps: ReproStep[];
  screenshots?: string[]; // base64
}

interface BugReporterContextType {
  openModal: () => void;
  closeModal: () => void;
  isModalOpen: boolean;
  submitBug: (payload: BugReportPayload) => Promise<any>;
  appSource: string;
  
  // Auto-captured data
  consoleErrors: any[];
  networkFailures: any[];
  currentUrl: string;
  viewport: string;
  componentStack: string;
  captureScreenshot: () => Promise<string | null>;
}

const BugReporterContext = createContext<BugReporterContextType | null>(null);

export const BugReporterProvider = ({ 
  children, 
  apiUrl = '/public/support/tickets',
  appSource = 'unknown-app'
}: { 
  children: React.ReactNode;
  apiUrl?: string;
  appSource?: string;
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [consoleErrors, setConsoleErrors] = useState<any[]>([]);
  const [networkFailures, setNetworkFailures] = useState<any[]>([]);
  const componentStack = useRef<string>("").current;

  const errorBuffer = useRef<any[]>([]);
  const networkBuffer = useRef<any[]>([]);

  // Intercept window errors
  useEffect(() => {
    const handleGlobalError = (event: ErrorEvent) => {
      const err = { message: event.message, stack: event.error?.stack, source: 'window.onerror' };
      errorBuffer.current = [err, ...errorBuffer.current].slice(0, 20);
      setConsoleErrors([...errorBuffer.current]);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const err = { message: `Unhandled Rejection: ${event.reason}`, source: 'unhandledrejection' };
      errorBuffer.current = [err, ...errorBuffer.current].slice(0, 20);
      setConsoleErrors([...errorBuffer.current]);
    };

    const originalConsoleError = console.error;
    console.error = (...args: any[]) => {
      // Don't intercept React strict mode double-logs aggressively, but capture them
      const err = { message: args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' '), source: 'console.error' };
      errorBuffer.current = [err, ...errorBuffer.current].slice(0, 20);
      setConsoleErrors([...errorBuffer.current]);
      originalConsoleError.apply(console, args);
    };

    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    // Network Interceptor for fetch
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);
        if (!response.ok && response.status >= 400) {
           const url = typeof args[0] === 'string' ? args[0] : (args[0] as Request).url;
           networkBuffer.current = [{ url, status: response.status }, ...networkBuffer.current].slice(0, 20);
           setNetworkFailures([...networkBuffer.current]);
        }
        return response;
      } catch (error: any) {
        const url = typeof args[0] === 'string' ? args[0] : (args[0] as Request).url;
        networkBuffer.current = [{ url, status: 0, message: error.message }, ...networkBuffer.current].slice(0, 20);
        setNetworkFailures([...networkBuffer.current]);
        throw error;
      }
    };

    // Make reportBug available globally for playwright
    (window as any).__reportBug = (payload: any) => {
       // Allow programmatic headless submission
       submitBug(payload).then(res => {
          console.log('[Playwright] Auto-bug reported:', res.data.id);
       });
    };

    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      console.error = originalConsoleError;
      window.fetch = originalFetch;
    };
  }, []);

  const captureScreenshot = useCallback(async (): Promise<string | null> => {
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(document.body, {
        logging: false,
        useCORS: true,
        ignoreElements: (element) => {
          // Ignore the bug reporter modal itself
          return element.id === 'bug-reporter-modal' || element.id === 'bug-reporter-fab';
        }
      });
      return canvas.toDataURL('image/png');
    } catch (e) {
      console.error('Failed to capture screenshot', e);
      return null;
    }
  }, []);

  const submitBug = async (payload: BugReportPayload) => {
    const fullPayload = {
      ...payload,
      source: payload.source || 'WIDGET',
      affectedRoute: window.location.pathname + window.location.search,
      consoleErrors: errorBuffer.current,
      networkFailures: networkBuffer.current,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      componentStack
    };

    const token = localStorage.getItem('admin-token') || localStorage.getItem('auth_token');

    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-app-source': appSource,
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(fullPayload)
    });

    if (!res.ok) {
      throw new Error(`Failed to submit bug report: ${res.status}`);
    }

    return await res.json();
  };

  return (
    <BugReporterContext.Provider value={{
      openModal: () => setIsModalOpen(true),
      closeModal: () => setIsModalOpen(false),
      isModalOpen,
      submitBug,
      appSource,
      consoleErrors,
      networkFailures,
      currentUrl: window.location.href,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      componentStack,
      captureScreenshot
    }}>
      {children}
    </BugReporterContext.Provider>
  );
};

export const useBugReporter = () => {
  const ctx = useContext(BugReporterContext);
  if (!ctx) throw new Error('useBugReporter must be within a BugReporterProvider');
  return ctx;
};
