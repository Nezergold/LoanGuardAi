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
  { id: 'settings', label: 'Account', group: ['settings'] },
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
  { id: 'settings', title: 'Sign In & Account', menuLabel: '2. Sign In / Account' },
  { id: 'analyzer', title: 'Contract Check', menuLabel: '3. Contract Check' },
  { id: 'permissions', title: 'App Permissions', menuLabel: '4. App Permissions' },
  { id: 'dashboard', title: 'Audit Ledger', menuLabel: '5. Audit Ledger' },
  { id: 'registry', title: 'Lender Directory', menuLabel: '6. Lenders & Reports' },
  { id: 'insights', title: 'Market Trends', menuLabel: '7. Market Trends' },
  { id: 'assistant', title: 'Regulatory Rights', menuLabel: '8. Regulatory Rights' },
  { id: 'complaint', title: 'Complaint Builder', menuLabel: '9. Complaint Draft' },
  { id: 'faq', title: 'Help & FAQ', menuLabel: '10. Help & FAQ' },
  { id: 'method', title: 'How the Check Works', menuLabel: '11. Scoring Method' },
];

export const PAGE_ORDER: PageId[] = FLOW_STEPS.map((step) => step.id);

export const PAGE_TITLES: Record<PageId, string> = FLOW_STEPS.reduce(
  (acc, step) => ({ ...acc, [step.id]: step.title }),
  {} as Record<PageId, string>
);

/** Every page except the welcome page and the method page needs a session. */
export const PROTECTED_PAGES: readonly PageId[] = [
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
 * The account page has no content for a new session, so it opens the ledger.
 */
export function pageAfterSignIn(page: PageId | null): PageId {
  if (!page || page === 'settings' || !isProtectedPage(page)) {
    return 'dashboard';
  }
  return page;
}

export const FOOTER_LINKS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Welcome' },
  { id: 'method', label: 'Method' },
  { id: 'settings', label: 'Account' },
  { id: 'analyzer', label: 'Analyzer' },
  { id: 'permissions', label: 'Permissions' },
  { id: 'dashboard', label: 'Ledger' },
  { id: 'registry', label: 'Lenders' },
  { id: 'insights', label: 'Trends' },
  { id: 'assistant', label: 'Rights' },
  { id: 'complaint', label: 'Complaints' },
  { id: 'faq', label: 'Help' },
];
