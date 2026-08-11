import { useEffect } from 'react';

/**
 * Returns a consistent, kebab-case HTML id for any entity.
 */
export function getEntityAnchorId(entityId: string | undefined): string {
  if (!entityId) return '';
  return entityId.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/**
 * Hook to automatically scroll to an anchored element on mount or hash change.
 * It also triggers a brief highlight animation by injecting a class.
 * @param dependencies Array of state variables to listen to (e.g. if content loads dynamically, pass the content array)
 */
export function useAnchorScroll(dependencies: any[] = []) {
  useEffect(() => {
    if (!window.location.hash) return;

    const hash = window.location.hash; // e.g. "#func-003"
    
    // Slight delay to allow React to render conditionally expanded elements
    const timeoutId = setTimeout(() => {
      const element = document.querySelector(hash);
      
      if (element) {
        // Scroll into view comfortably
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Add a subtle highlight class that can be defined in global CSS
        // e.g. .anchor-highlight { animation: pulse-border 2s ease-out; }
        element.classList.add('anchor-highlight');
        
        // Remove the class after animation completes so it can trigger again if re-visited
        setTimeout(() => {
          element.classList.remove('anchor-highlight');
        }, 2000);
      }
    }, 150);

    return () => clearTimeout(timeoutId);
  }, [window.location.hash, ...dependencies]);
}
