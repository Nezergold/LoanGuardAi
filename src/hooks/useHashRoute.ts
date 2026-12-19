import { useCallback, useEffect, useState } from 'react';
import type { RouteId } from '../types/loanguard';
import { PAGE_ORDER, SIGN_IN_ROUTE } from '../constants/navigation';

const VALID_ROUTES = new Set<string>([...PAGE_ORDER, SIGN_IN_ROUTE]);

export function getRouteFromHash(): RouteId {
  const hash = window.location.hash.replace('#', '');
  return VALID_ROUTES.has(hash) ? (hash as RouteId) : 'home';
}

/** Keeps the current route (a page or the sign-in page) in sync with the URL hash. */
export function useHashRoute() {
  const [route, setRoute] = useState<RouteId>(getRouteFromHash);

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: RouteId) => {
    setRoute(next);
    if (window.location.hash !== `#${next}`) {
      window.location.hash = next;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { route, navigate };
}
