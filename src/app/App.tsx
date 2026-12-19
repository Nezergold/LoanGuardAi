import React, { useCallback, useEffect, useState } from 'react';
import type { PageId, RouteId } from '../types/loanguard';
import {
  isProtectedRoute,
  pageAfterSignIn,
  SIGN_IN_ROUTE,
} from '../constants/navigation';
import { useAuth } from '../hooks/useAuth';
import { useHashRoute } from '../hooks/useHashRoute';
import { useWorkspace } from '../hooks/useWorkspace';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { AuthPage } from '../pages/AuthPage';
import { AppRoutes } from './AppRoutes';

/**
 * Composition root.
 *
 * - Routing: `useHashRoute` keeps the screen in the URL hash.
 * - Session: `useAuth` (Supabase Auth, or local demo mode).
 * - Data: `useWorkspace` (saved checks, reports, preferences).
 * - Guard: every protected page sends a guest to `#signin` first, then
 *   returns them to the page they asked for after sign-in or sign-up.
 */
export default function App() {
  const { route, navigate: navigateRaw } = useHashRoute();
  const {
    session,
    isSignedIn,
    loading: authLoading,
    backend,
    signIn,
    signUp,
    signOut,
    updateProfile,
  } = useAuth();
  const workspace = useWorkspace(session, updateProfile);

  /** Protected page the visitor asked for before the redirect to sign-in. */
  const [nextPage, setNextPage] = useState<PageId | null>(null);

  /** Navigation used by every page, menu and footer link. */
  const navigate = useCallback(
    (target: RouteId) => {
      if (target === SIGN_IN_ROUTE) {
        navigateRaw(SIGN_IN_ROUTE);
        return;
      }
      if (isProtectedRoute(target) && !isSignedIn) {
        setNextPage(target);
        navigateRaw(SIGN_IN_ROUTE);
        return;
      }
      navigateRaw(target);
    },
    [isSignedIn, navigateRaw]
  );

  // Handle direct links such as `#analyzer` typed by a guest, and send a
  // signed-in visitor away from the sign-in page.
  useEffect(() => {
    if (authLoading) return;

    if (route === SIGN_IN_ROUTE) {
      if (isSignedIn) {
        const target = pageAfterSignIn(nextPage);
        setNextPage(null);
        navigateRaw(target);
      }
      return;
    }

    if (isProtectedRoute(route) && !isSignedIn) {
      setNextPage(route);
      navigateRaw(SIGN_IN_ROUTE);
    }
  }, [authLoading, isSignedIn, route, nextPage, navigateRaw]);

  const handleSignedIn = useCallback(() => {
    const target = pageAfterSignIn(nextPage);
    setNextPage(null);
    navigateRaw(target);
  }, [nextPage, navigateRaw]);

  const onAuthRoute = route === SIGN_IN_ROUTE;
  const needsRedirect =
    !authLoading && !onAuthRoute && isProtectedRoute(route) && !isSignedIn;
  const loadingWorkspace =
    workspace.isRemote && workspace.dataLoading && isSignedIn && isProtectedRoute(route);
  const waiting =
    authLoading || needsRedirect || loadingWorkspace || (onAuthRoute && isSignedIn);

  const loadingLabel = authLoading
    ? 'Checking your session…'
    : loadingWorkspace
      ? 'Loading your saved checks…'
      : onAuthRoute
        ? 'Opening your workspace…'
        : 'Taking you to the sign-in page…';

  return (
    <div
      className={`min-h-screen flex flex-col bg-sand-canvas text-espresso-dark ${
        workspace.privacy.reduceMotion ? 'reduce-motion' : ''
      }`}
    >
      <Navbar
        currentPage={route}
        onNavigate={navigate}
        signedInUser={isSignedIn ? session.displayName || 'Account' : null}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
        {workspace.dataError && isSignedIn && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl border border-[#EAC5BF] bg-risk-high-bg text-xs font-semibold text-risk-high"
          >
            <span>{workspace.dataError}</span>
            <button
              type="button"
              onClick={workspace.dismissDataError}
              className="underline"
            >
              Dismiss
            </button>
          </div>
        )}
        {workspace.profileNotice && isSignedIn && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl border border-[#EED4A1] bg-risk-medium-bg text-xs font-semibold text-risk-medium"
          >
            <span>{workspace.profileNotice}</span>
            <button
              type="button"
              onClick={workspace.dismissProfileNotice}
              className="underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div key={route} className="page-enter">
          {waiting ? (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
              <span
                aria-hidden="true"
                className="w-10 h-10 rounded-full border-2 border-caramel/25 border-t-caramel animate-spin"
              />
              <p className="text-xs font-mono uppercase tracking-wider text-espresso-muted">
                {loadingLabel}
              </p>
            </div>
          ) : route === SIGN_IN_ROUTE ? (
            <AuthPage
              nextPage={nextPage}
              backend={backend}
              onAuthenticate={signIn}
              onSignUp={signUp}
              onSignedIn={handleSignedIn}
              onNavigate={navigate}
            />
          ) : (
            <AppRoutes
              page={route}
              session={session}
              backend={backend}
              workspace={workspace}
              onSignIn={signIn}
              onSignUp={signUp}
              onSignOut={signOut}
              onNavigate={navigate}
            />
          )}
        </div>
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
