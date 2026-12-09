import {
  StaticConfigPage,
  StaticConfigPageGetServerSideProps,
} from '@gen3/frontend';
import { checkStaticPageAccess } from '../lib/auth/checkStaticPageAccess';

// Serves pages defined in <config>/staticPages.json (HTML only, no code changes needed).
// Specific pages in this directory always win over this catch-all; unknown paths 404.
export default StaticConfigPage;

export const getServerSideProps = StaticConfigPageGetServerSideProps({
  checkAccess: checkStaticPageAccess,
});
