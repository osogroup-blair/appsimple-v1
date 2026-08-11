export interface NavItem {
  name: string;
  path?: string; // Backwards compatible, but href preferred
  href: string;
  icon?: any; // lucide-react icon component
  pageId?: string; // Tie to a specific page toggle
  moduleId?: string; // Support item-level module targeting
}

export interface NavGroup {
  moduleId?: string; // Now optional to allow category groupings
  title: string;
  items: NavItem[];
}

export interface FeatureModule {
  id: string;
  getNavGroup?: () => NavGroup;
}

// Will be populated as modules are extracted
export const FEATURE_REGISTRY: Record<string, FeatureModule> = {};
