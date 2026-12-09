/**
 * NAT-2895 / mn R455 — the admin areas from the approved mockup
 * (mn: docs/_handoff/assets/r455-nav-mockup.html), as placeholder routes under
 * /rail. Area names and membership are APP config; this list exists only so
 * the playground demonstrates the rail with a realistic shape. No member data.
 */
import type { NatcaNavArea, NatcaBreadcrumb } from '@/types'

const base = '/rail'

const page = (id: string, label: string, icon: string) => ({ id, label, icon, to: `${base}/${id}` })

export const railAreas: NatcaNavArea[] = [
  { id: 'overview', label: 'Overview', icon: 'mdi-view-dashboard', pages: [page('overview', 'Overview', 'mdi-view-dashboard')] },
  {
    id: 'organization', label: 'Organization', icon: 'mdi-account-group', separatorBefore: true,
    pages: [
      page('teams', 'Teams', 'mdi-account-group'),
      page('special-teams', 'Special Team Permissions', 'mdi-shield-star-outline'),
      page('team-types', 'Team Types', 'mdi-shield-account-outline'),
      page('position-types', 'Position Types', 'mdi-briefcase-account-outline'),
      page('permission-features', 'Permission Features', 'mdi-shield-key-outline'),
    ],
  },
  // NAT-2897: mirrors mn's real paths. Import sits at the area's root
  // (`/rail/employer-data`), so it is a prefix of every Employer Data detail
  // route; without `match` it would win on the Member Finances detail below.
  { id: 'import', label: 'Import Employer Data', icon: 'mdi-tray-arrow-down', pages: [{ id: 'import', label: 'Import Employer Data', icon: 'mdi-tray-arrow-down', to: `${base}/employer-data` }] },
  {
    id: 'employer-data', label: 'Employer Data', icon: 'mdi-database-outline',
    pages: [
      page('comparison', 'DR Comparison', 'mdi-compare-horizontal'),
      // NAT-2897: the detail lives at /rail/employer-data/members/:id/finances,
      // which is NOT under this `to`. `match` claims it for this page.
      {
        id: 'member-finances', label: 'Member Finances', icon: 'mdi-cash-multiple',
        to: `${base}/employer-data/members/finances`,
        match: [`${base}/employer-data/members/`],
      },
      // Playground-only page: its longer `to` must beat Member Finances' shorter `match`.
      { id: 'member-lookup', label: 'Member Lookup', icon: 'mdi-account-search-outline', to: `${base}/employer-data/members/lookup` },
      page('review-queue', 'Review Queue', 'mdi-clipboard-account-outline'),
      page('out-and-back', 'Out and back', 'mdi-swap-horizontal'),
      page('non-payers', 'Non-payers', 'mdi-cash-remove'),
      page('dues-waivers', 'Dues Waivers', 'mdi-calendar-remove-outline'),
      page('representation', 'Representation', 'mdi-shield-account-outline'),
      page('pending-changes', 'Pending Changes', 'mdi-account-check-outline'),
      page('manage-membership', 'Manage Membership', 'mdi-card-account-details-outline'),
      page('new-member', 'New Member', 'mdi-account-plus-outline'),
      page('corporate-sponsors', 'Corporate Sponsors', 'mdi-domain'),
      page('dues-rebate', 'Dues Rebate', 'mdi-bank-transfer-out'),
      page('dues-collected', 'Dues Collected', 'mdi-cash-multiple'),
      page('received-not-entitled', 'Received, not entitled', 'mdi-cash-refund'),
      page('reason-codes', 'Reason Codes', 'mdi-tag-text-outline'),
      page('facility-decode', 'Facility Decode', 'mdi-map-marker-path'),
    ],
  },
  {
    id: 'seniority', label: 'Seniority (SSC)', icon: 'mdi-scale-balance',
    pages: [
      page('ssc-dashboard', 'Dashboard', 'mdi-view-dashboard-outline'),
      page('ssc-inbox', 'Inbox', 'mdi-inbox-outline'),
      page('ssc-batches', 'Batches', 'mdi-package-variant-closed'),
      page('ssc-import', 'Import', 'mdi-tray-arrow-up'),
      page('ssc-settings', 'Settings', 'mdi-cog-outline'),
      page('neb-review', 'NEB Review', 'mdi-gavel'),
      page('file-request', 'File a request', 'mdi-file-plus-outline'),
      page('post-list', 'Post Seniority List', 'mdi-file-certificate-outline'),
    ],
  },
  {
    id: 'updates', label: 'Updates', icon: 'mdi-newspaper-variant',
    pages: [
      page('stories', 'Stories', 'mdi-newspaper'),
      page('new-story', 'New Story', 'mdi-plus'),
      page('topics', 'Topics & Areas', 'mdi-tag-multiple'),
    ],
  },
]

/** Crumbs the shell puts before the derived "Area / Page" trail. */
export const railRoot: NatcaBreadcrumb[] = [
  { label: 'Home', to: '/member' },
  { label: 'Admin', to: `${base}/overview` },
]

/** Every rail page as a playground route (PlaceholderPage; no breadcrumbs — the shell derives them). */
export const railRoutes = railAreas.flatMap(a => a.pages.map(p => ({
  path: p.to as string,
  meta: { title: p.label, area: a.label },
})))
