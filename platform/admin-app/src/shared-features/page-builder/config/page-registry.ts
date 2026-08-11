/**
 * Unified Page Registry
 * 
 * Declares system pages that are NOT stored in the CMS database.
 * These are truly special routes (auth, landing) that need their
 * own React components. Everything else lives in the CMS.
 */

export interface RegisteredPage {
  id: string;
  title: string;
  slug: string;
  source: "native" | "cms";
  status: "LIVE" | "DRAFT" | "REVIEW" | "ARCHIVED";
  component: "native" | "standard" | "advanced";
  module?: string;
  icon?: string;
  description?: string;
}

/**
 * Only pages that CANNOT live in the CMS belong here.
 * CRM pages have been migrated to the CMS Advanced Builder.
 */
export const NATIVE_PAGE_REGISTRY: RegisteredPage[] = [
  {
    id: "native-auth-login",
    title: "Login",
    slug: "/auth/login",
    source: "native",
    status: "LIVE",
    component: "native",
    module: "auth",
    icon: "LogIn",
    description: "User authentication page.",
  },
  {
    id: "native-landing",
    title: "Homepage",
    slug: "/",
    source: "native",
    status: "LIVE",
    component: "native",
    module: "core",
    icon: "Home",
    description: "Marketing landing page for the portal.",
  },
];

/**
 * Merges native pages with CMS pages into a unified list for admin views.
 */
export function mergePageRegistries(
  cmsPages: any[] | undefined
): RegisteredPage[] {
  const native = NATIVE_PAGE_REGISTRY.map((p) => ({ ...p }));
  const cms: RegisteredPage[] = (cmsPages || []).map((p: any) => ({
    id: p.id,
    title: p.title || "Untitled",
    slug: p.slug,
    source: "cms" as const,
    status: p.status || "DRAFT",
    component: p.component || "standard",
    module: undefined,
    icon: undefined,
    description: p.metaDesc || undefined,
  }));
  return [...native, ...cms];
}
