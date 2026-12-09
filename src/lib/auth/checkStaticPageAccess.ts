import type { GetServerSidePropsContext } from 'next';
import type { RouteAccess } from '@gen3/frontend/server';
import { checkRuleAccess, getAccessToken } from '@gen3/frontend/server';
import type { StaticPageAccessChecker } from '@gen3/frontend';
import { getLoginStatus } from './getLoginStatus';
import { fetchArboristMapping } from './fetchAuthz';

/**
 * Applies a page's authz.json rule to a getServerSideProps request, with the same
 * semantics as src/proxy-impl.ts. Used by config-defined static pages so gating works
 * even when the proxy matcher (generated at build time) does not cover the path.
 */
export const checkStaticPageAccess: StaticPageAccessChecker = async (
  rule,
  context: GetServerSidePropsContext,
): Promise<RouteAccess> => {
  const cookie = context.req.headers.cookie || '';
  const loginStatus = await getLoginStatus(cookie);
  const loggedIn = loginStatus.status === 'issued';

  const needsAuthz = Array.isArray(rule.authz) && rule.authz.length > 0;
  let mapping;
  if (needsAuthz && loggedIn) {
    mapping = await fetchArboristMapping(
      getAccessToken(cookie) ?? null,
      process.env.NODE_ENV === 'production',
    );
  }
  return checkRuleAccess(rule, { isLoggedIn: loggedIn, mapping });
};
