import type { PageId, RouteId } from '../types/loanguard';

/** Hash route of the sign-in / create-account page. */
export const SIGN_IN_ROUTE = 'signin' as const;

/** Top navigation groups. One entry can cover several related pages. */
export interface NavItem {
  id: PageId;
  label: string;
  group: PageId[];
}

export const TOP_NAV: NavItem[] = [
  { id: 'home', label: 'Welcome', group: ['home'] },
  { id: 'profile', label: 'Account', group: ['profile', 'settings'] },
  { id: 'analyzer', label: 'Analyzer', group: ['analyzer', 'permissions'] },
  { id: 'dashboard', label: 'Ledger', group: ['dashboard', 'registry'] },
  { id: 'assistant', label: 'Rights & Filing', group: ['assistant', 'complaint', 'faq'] },
];

/** Ordered product flow. It drives the step rail and the mobile menu. */
export interface FlowStep {
  id: PageId;
  title: string;
  menuLabel: string;
}

export const FLOW_STEPS: FlowStep[] = [
  { id: 'home', title: 'Welcome', menuLabel: '1. Welcome' },
  { id: 'profile', title: 'Your Profile', menuLabel: '2. Profile' },
  { id: 'settings', title: 'Settings', menuLabel: '3. Settings' },
  { id: 'analyzer', title: 'Contract Check', menuLabel: '4. Contract Check' },
  { id: 'permissions', title: 'App Permissions', menuLabel: '5. App Permissions' },
  { id: 'dashboard', title: 'Audit Ledger', menuLabel: '6. Audit Ledger' },
  { id: 'registry', title: 'Lender Directory', menuLabel: '7. Lenders & Reports' },
  { id: 'insights', title: 'Market Trends', menuLabel: '8. Market Trends' },
  { id: 'assistant', title: 'Regulatory Rights', menuLabel: '9. Regulatory Rights' },
  { id: 'complaint', title: 'Complaint Builder', menuLabel: '10. Complaint Draft' },
  { id: 'faq', title: 'Help & FAQ', menuLabel: '11. Help & FAQ' },
  { id: 'method', title: 'How the Check Works', menuLabel: '12. Scoring Method' },
];

export const PAGE_ORDER: PageId[] = FLOW_STEPS.map((step) => step.id);

export const PAGE_TITLES: Record<PageId, string> = FLOW_STEPS.reduce(
  (acc, step) => ({ ...acc, [step.id]: step.title }),
  {} as Record<PageId, string>
);

/** Every page except the welcome page and the method page needs a session. */
export const PROTECTED_PAGES: readonly PageId[] = [
  'profile',
  'settings',
  'analyzer',
  'permissions',
  'dashboard',
  'registry',
  'insights',
  'assistant',
  'complaint',
  'faq',
];

export function isProtectedPage(page: PageId): boolean {
  return PROTECTED_PAGES.includes(page);
}

/** Any route that needs a session. The sign-in route never does. */
export function isProtectedRoute(route: RouteId): route is PageId {
  return route !== SIGN_IN_ROUTE && isProtectedPage(route);
}

/**
 * Page to open after a successful sign-in or sign-up.
 * A guest who asked for a page returns to it; everyone else opens the ledger.
 */
export function pageAfterSignIn(page: PageId | null): PageId {
  if (!page || !isProtectedPage(page)) {
    return 'dashboard';
  }
  return page;
}

export const FOOTER_LINKS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Welcome' },
  { id: 'method', label: 'Method' },
  { id: 'profile', label: 'Profile' },
  { id: 'settings', label: 'Settings' },
  { id: 'analyzer', label: 'Analyzer' },
  { id: 'permissions', label: 'Permissions' },
  { id: 'dashboard', label: 'Ledger' },
  { id: 'registry', label: 'Lenders' },
  { id: 'insights', label: 'Trends' },
  { id: 'assistant', label: 'Rights' },
  { id: 'complaint', label: 'Complaints' },
  { id: 'faq', label: 'Help' },
];
