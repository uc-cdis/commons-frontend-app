import { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import {
  type CoreState,
  selectUserAuthStatus,
  useCoreSelector,
} from '@gen3/core';

// Time for a logout, which also ends the session, to leave the page by itself
export const RELOAD_DELAY_MILLISECONDS = 3000;

/** False also when the portal can't be reached, e.g. a laptop that wakes up without a network. */
const isSessionGone = async (basePath: string): Promise<boolean> => {
  try {
    const response = await fetch(`${basePath}/api/auth/sessionToken`, {
      cache: 'no-store',
    });
    return response.ok && (await response.json()).status !== 'issued';
  } catch {
    return false;
  }
};

/**
 * Reloads the page when the session of a logged-in user ends while the page is open, e.g. when a
 * laptop wakes up. The proxy (src/proxy-impl.ts) then sends the user to the login page if the page
 * needs a login; without the reload the page stays open without its data.
 */
const SessionEndReload = ({
  reload = () => window.location.reload(),
}: {
  reload?: () => void;
}) => {
  const { basePath } = useRouter();
  const status = useCoreSelector((state: CoreState) =>
    selectUserAuthStatus(state),
  );
  const wasLoggedIn = useRef(false);
  const reloadRef = useRef(reload);

  useEffect(() => {
    if (status === 'authenticated') {
      wasLoggedIn.current = true;
      return;
    }
    // 'pending' is a check of the login that is still running
    if (status !== 'unauthenticated' || !wasLoggedIn.current) return;

    let isCancelled = false;
    const timer = setTimeout(() => {
      void isSessionGone(basePath).then((isGone) => {
        if (isGone && !isCancelled) reloadRef.current();
      });
    }, RELOAD_DELAY_MILLISECONDS);
    // a reload would cancel a navigation that is under way, such as the logout at the identity provider
    const cancel = () => {
      isCancelled = true;
      clearTimeout(timer);
    };
    window.addEventListener('beforeunload', cancel);
    return () => {
      cancel();
      window.removeEventListener('beforeunload', cancel);
    };
  }, [status, basePath]);

  return null;
};

export default SessionEndReload;
