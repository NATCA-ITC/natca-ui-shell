# UI Shell Component Usage Guide

> **Human-facing source of truth lives in Notion** under DEV / UI SHELL — see Component Catalog, Shell Variants, Theme & Tokens, SASS Customization, and Density & Defaults pages. This file is the in-repo agent reference shipped via the npm package and consumed by other apps' agent tooling.

Complete pattern catalog for building pages in NATCA apps. **READ THIS before writing any UI code.**

Every pattern on this page has a matching live demo in the playground at `/admin/design-standards`.

## Setup (every app — mandatory)

### 1. Vuetify Plugin

```ts
// plugins/vuetify.ts
import { createVuetify } from 'vuetify'
import { natcaVuetifyTheme, natcaDefaults } from '@natca-itc/ui-shell'
import '@natca-itc/ui-shell/tokens'
import '@mdi/font/css/materialdesignicons.css'

export default createVuetify({
  theme: natcaVuetifyTheme,
  defaults: natcaDefaults,   // <-- MANDATORY — controls density, variant, sizing globally
})
```

### 2. Theme Initialization

```ts
// main.ts
import { useNatcaTheme } from '@natca-itc/ui-shell'
const { setTheme } = useNatcaTheme()
setTheme(localStorage.getItem('natca-theme') ?? 'dark')
```

### 3. Shell Layout

```vue
<!-- layouts/default.vue -->
<NatcaShell
  :app-id="'hub'"
  :app-name="'Hub'"
  :tabs="tabs"
  :user="user"
  :facility="'ZJX'"
  @theme-change="pref => localStorage.setItem('natca-theme', pref)"
  @profile-action="handleProfileAction"
>
  <router-view />
</NatcaShell>
```

The shell includes a sun/moon theme toggle in the topbar by default. To disable: `:show-theme-toggle="false"`.

#### Admin navigation rail — `navAreas` (0.4.0-beta.39+)

For admin surfaces with many pages (mn admin). Opt-in; `sidebarSections` apps
are untouched. Contract and rules: page-patterns.md → "Admin navigation rail".

```ts
import type { NatcaNavArea, NatcaBreadcrumb } from '@natca-itc/ui-shell'

// Which areas exist, their names and order are YOUR config.
const navAreas: NatcaNavArea[] = [
  { id: 'overview', label: 'Overview', icon: 'mdi-view-dashboard',
    pages: [{ id: 'overview', label: 'Overview', to: '/admin' }] },              // 1 page → link, no panel
  { id: 'organization', label: 'Organization', icon: 'mdi-account-group', separatorBefore: true,
    pages: [
      { id: 'teams', label: 'Teams', icon: 'mdi-account-group', to: '/admin/teams' },   // first page = landing
      { id: 'team-types', label: 'Team Types', icon: 'mdi-shield-account-outline', to: '/admin/team-types' },
    ] },                                                                        // 2+ pages → 240px panel
]
const navRoot: NatcaBreadcrumb[] = [{ label: 'Home', to: '/' }, { label: 'Admin', to: '/admin' }]
```

```vue
<NatcaShell app-id="mn" app-name="MyNATCA" :tabs="tabs" :user="user"
  :nav-areas="navAreas"
  :nav-root="navRoot"
  :rail-pinned-default="w => w >= 1280"
  :breadcrumbs="route.meta.breadcrumbs">   <!-- optional: wins over the derived trail when set -->
  <router-view />
</NatcaShell>
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `navAreas` | `NatcaNavArea[]` | — | Turns rail mode on. Takes precedence over `sidebarSections` (dev warning if both are set). |
| `navRoot` | `NatcaBreadcrumb[]` | `[]` | Crumbs before the derived *Area / Page*. Area is dropped for a one-page area. |
| `railPinnedDefault` | `boolean \| (viewportWidth) => boolean` | `false` | Starting mode until the user picks one from the sidebar control: `true` = Expanded, `false` = Expand on hover. A function is re-evaluated on resize. |
| `railStorageKey` | `string` | `natca-rail-pinned:<appId>` | localStorage key for the user's sidebar-control choice. |

`NatcaNavArea { id, label, icon (required, MDI), pages: NatcaNavPage[], separatorBefore? }`,
`NatcaNavPage { id, label, icon?, to (required), match?, badge? }`.

`match?: string[]` (0.4.0-beta.40+) — extra route prefixes that also select the
page, for detail routes that do not sit under its `to`:

```ts
{ id: 'member-finances', label: 'Member Finances', icon: 'mdi-cash-multiple',
  to: '/admin/employer-data/members/finances',
  match: ['/admin/employer-data/members/'] }   // lights on /admin/employer-data/members/42/finances
```

`to` and `match` entries compete as one longest-prefix contest (a longer `to`
elsewhere still wins). Path strings only; a trailing `/` selects only routes
beneath it. `NatcaNavItem` accepts the same field, so `sidebarSections` apps and
the rail's phone drawer honour it too.

Behaviour: 56px icon rail with a **sidebar control** at the bottom (0.4.0-beta.41,
the Supabase pattern) offering *Expanded* (232px of layout), *Collapsed* (56px,
never widens) and *Expand on hover* (hover/focus widens it to 232px **over**
the page); the choice persists, and values stored by beta.39/40 still read; picking an area routes to its first
page and closes an unpinned rail; the panel appears only for multi-page areas;
on phones (≤768px) the areas flatten into the drawer behind the hamburger.
Helpers `findActiveNavPage(areas, path)`, `navAreaBreadcrumbs(areas, path, root)`,
`navAreasToSections(areas)`, `navPageMatchLength(page, path)` and
`navPrefixLength(prefix, path)` are exported for apps that build route meta
from the same list.

#### Topbar actions — `NatcaTopBarAction` (0.4.0-beta.33+)

App controls go in the `#toolbar-actions` slot as `NatcaTopBarAction`. Icon +
label on desktop; **icon-only at the phone breakpoint** (`max-width: 768px`),
with the label kept as the accessible name (visually hidden, not removed) and as
the `title` tooltip.

```vue
<NatcaShell …>
  <template #toolbar-actions>
    <NatcaTopBarAction icon="mdi-help-circle-outline" label="Support" @click="openSupport" />
    <NatcaTopBarAction icon="mdi-open-in-new" label="Go to BID v5"
                       :href="legacyUrl" target="_blank" variant="warning" />
  </template>
  <router-view />
</NatcaShell>
```

| Prop | Type | Default | Notes |
|---|---|---|---|
| `icon` | `string` (required) | — | MDI name. Always visible. |
| `label` | `string` (required) | — | Visible on desktop; accessible name at every width. |
| `variant` | `'ghost' \| 'warning' \| 'primary'` | `'ghost'` | `ghost` matches the shell's own icons; `warning` is filled amber (escape hatches); `primary` is filled red. |
| `collapse` | `'phone' \| 'never'` | `'phone'` | `never` keeps the label on phones — it is then clipped, not wrapped, if the bar runs out of room. |
| `href` / `target` / `rel` | `string` | — | Renders an `<a>`. `rel` defaults to `noopener noreferrer` for `target="_blank"`. |
| `type`, `disabled`, `title` | | `'button'`, `false`, `label` | `click` is emitted (suppressed when disabled). |

**The class contract.** When the control must stay your own component (say it
owns a dialog), opt in with classes instead — the styles are global in
`/shell-styles`:

```vue
<button class="natca-topbar-action" type="button" @click="open">
  <v-icon class="natca-topbar-action__icon" size="15" icon="mdi-discord" aria-hidden="true" />
  <span class="natca-topbar-action__label">Discord</span>
</button>
```

Modifiers: `natca-topbar-action--warning`, `natca-topbar-action--primary`,
`natca-topbar-action--no-collapse`. A brand colour (Discord blurple) is a
scoped `background`/`border-color` on top of the base class — keep the label
span so it still collapses.

**What the shell guarantees.** The slot sits in its own region between the
shell's lead controls (facility, search, notifications) and its trail controls
(theme toggle, avatar / sign-in). Only that region gives way: when the bar is
too narrow it shrinks and clips its content horizontally (cut from the left, so
the items nearest the theme toggle stay visible). The shell's own controls
never leave the viewport, whatever the slot holds — but anything clipped is
unreachable, so give every slot control a phone form. `overflow-y` stays
visible, so a dropdown positioned below the bar still escapes it (NAT-335).

**Overhang — badges and focus rings (0.4.0-beta.34+).** The horizontal clip
only cuts from the left. On the right (toward the theme toggle) the region
allows **24px of overhang** past its last item, squeezed or not, so a
`v-badge` on your last control is no longer cut off (beta.33 cut BID's bell
badge by 4px for "1" and 18.4px for "99+"). The allowance does not move
anything: the slot sits exactly where it did.

The shell's own controls stack **above** the slot. Overhang that is wider than
the gap between the slot and the theme toggle (6px desktop, 2px at ≤768px)
runs *under* the toggle. It is not clipped, but the toggle is drawn over it,
and the toggle still gets the click. If a badge must sit fully clear of the
toggle, reserve the room on your own control:

```css
/* BID's bell: v-badge offset-x="-3" overhangs a 36px v-btn by ~4px ("1") and
   ~18.4px ("99+"). Clearing the toggle needs (overhang - gap) of margin. */
.notification-bell-wrap { margin-inline-end: 2px; }        /* "1": 4 - 2 on phones */
.notification-bell-wrap.has-wide-badge { margin-inline-end: 17px; }  /* "99+": 18.4 - 2 */
```

Do not counter the overhang with a positive `z-index` on your badge. The slot
region is `isolation: isolate`, so a z-index inside it never lifts anything
above the shell's controls, by design.

#### Discord support — `NatcaDiscordSupport` (0.4.0-beta.35+; copy and `restriction` prop in beta.36)

A "Discord Support" topbar action that opens a modal with the join link and a
"Request access" button for one private support channel (`#pay-support`,
`#bid-support`, …) in the NATCA national Discord. The shell owns the chrome and
the copy; the app owns the call.

```vue
<NatcaShell … :discord-support="{ channel: 'pay-support', requestAccess }" />
<!-- or, in the slot, next to your other actions -->
<template #toolbar-actions>
  <NatcaDiscordSupport channel="pay-support" :request-access="requestAccess" />
</template>
```

- `channel` — the channel name without `#`. Required.
- `requestAccess` — `() => Promise<{ linked, granted }>`. Your backend forwards the
  member's own token to the Discord bot (`POST /api/channel-access`, ADR 002 in the
  discord repo). A thrown error with status 403 reads as "members who hold a
  position only"; anything else as a generic failure.
- `inviteUrl` — the Discord server invite. Defaults to the shared non-expiring
  invite (`NATCA_DISCORD_INVITE_URL`); pass your own to give an app a separate one.
- `restriction` — who the channel is for, one sentence ("The channel is restricted to FacReps,
  VPs, and members helping to run bidding for your local."). Defaults to "The channel is
  restricted to members who hold a position." (beta.36; replaces `description`.)
- `label` — topbar text, "Discord Support" by default.

Collapses to the Discord mark on phones like any topbar action. Do not hand-roll
your own Discord button or modal.

#### Tab switcher (dropdown tab)

A top-level tab can render as a switcher dropdown by setting `children`. Useful for area/region/workspace pickers that should stay inline with the other tabs.

```ts
const tabs: NatcaTab[] = [
  { id: 'home', label: 'My Facility', icon: 'mdi-office-building', to: '/member' },
  { id: 'lines', label: 'Lines', icon: 'mdi-format-list-bulleted', to: '/member/lines' },
  {
    id: 'area',
    label: 'Area',
    icon: 'mdi-map-marker',
    to: '/member/area',
    children: [
      { id: 'south',   label: 'South',   to: '/member/area/south' },
      { id: 'east',    label: 'East',    to: '/member/area/east' },
      { id: 'central', label: 'Central', to: '/member/area/central' },
    ],
  },
]
```

Behavior:
- Parent renders as a button with a chevron-down (no direct navigation on click).
- Clicking opens an inline dropdown listing the children; the children are router-links.
- Parent label updates to the active child's label (longest-prefix match) when a child route is active.
- Parent shows the red active underline when any child is active.
- Click-outside, Escape, and route change all close the menu.
- If the switcher tab itself overflows into "More," its children are flattened into the More menu (no nested overlays).
- Nested switchers are not supported — `children` should be flat router-link tabs.

### 4. Fonts (automatic)

Barlow and Public Sans are **auto-loaded** by the package — no manual `<link>` tags needed. Any app that imports from `@natca-itc/ui-shell` gets the fonts via a CSS `@import` in the bundled styles.

For faster initial load, apps can optionally add a preconnect hint to `index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
```

---

## When to use Natca primitives vs Vuetify components

Since 0.4.0 the ui-shell configures Vuetify's SASS variables through `@natca-itc/ui-shell/scss/settings.scss` (fonts, field sizing, chip/button weights). Most Vuetify components render with the design system out of the box — reach for a native Natca primitive only when the Vuetify component materially differs from the design system.

| Use this | Instead of | Why |
|----------|-----------|-----|
| `<NatcaButton variant="primary">` | `<v-btn color="primary">` | NatcaButton has 5 brand-specific variants (primary/secondary/danger/ghost/link) with auto light/dark color switching |
| `<NatcaIconButton variant="…" icon="…" aria-label="…">` | `<v-btn icon size="small">` | Icon-only square button at 28×28 or 36×36. Vuetify's icon button collapses to a 16-20px chip — never use it. |
| `<NatcaAlert type="info">` | `<v-alert type="info">` | Vuetify forces icons and different padding; NatcaAlert is just border-start + tonal |
| `<NatcaPillNav v-model>` | `<v-btn-toggle>` | Correct pill container + raised active state |
| `<NatcaDialog>` | `<v-dialog>` | Three layouts: default (navy header), danger (red header), bare (chromeless lightbox) |
| `<NatcaDialog variant="bare">` | `<v-dialog><v-card>` | Use for image previews and chromeless overlays. Auto-renders close button; override via `#close` slot. |
| `<NatcaCard>` | `<v-card>` | Composite pattern (title + subtitle + body + actions slots) |

**Use Vuetify directly — SASS settings match them to NATCA:**

- `<VTextField>`, `<VSelect>`, `<VAutocomplete>`, `<VTextarea>` — form inputs (font-size 13, outline opacity 1, label floating scale 0.85)
- `<VChip variant="tonal" color="success|warning|error|info">` — status badges
- `<VSwitch inset color="primary">` — toggles
- `<VCheckbox>` — checkboxes
- `<VProgressLinear color="primary" rounded height="4">` — progress bars
- `<VDataTable>`, `<VTabs>`, etc. — all handled by `natcaDefaults` + SASS

### NatcaButton — the 5 variants

```vue
<NatcaButton variant="primary">Save</NatcaButton>
<NatcaButton variant="secondary">Export</NatcaButton>
<NatcaButton variant="danger">Delete</NatcaButton>
<NatcaButton variant="ghost">Cancel</NatcaButton>
<NatcaButton variant="link">View Details</NatcaButton>

<!-- Sizes: sm (default, 28px) for toolbars, md (36px) for card/dialog actions -->
<NatcaButton variant="primary" size="md">Submit Request</NatcaButton>

<!-- Saving state: spinner replaces the label, width is preserved, aria-busy set,
     click suppressed. Not `disabled` — a busy control is still announced. -->
<NatcaButton variant="primary" :loading="saving" @click="save">Save</NatcaButton>
```

Primary auto-switches: navy in light, red in dark. No theme prop needed.

Props: `variant`, `size`, `type`, `disabled`, `loading`, `block`, `href`, `to`.
**Props it does NOT have:** `icon`, `color`, `prepend-icon`. Anything else you
bind falls through as an inert HTML attribute and does nothing — put an icon
in the slot, and use `NatcaIconButton` for icon-only actions. In dev builds
the component warns once in the console when it sees one of those names
(`[NatcaButton] \`color\` is not a prop and does nothing here — use \`variant\`.`);
production builds carry none of that code. `NatcaIconButton` and
`NatcaStatCard` do the same for their commonly guessed names.

### NatcaIconButton — icon-only actions

Use anywhere you'd otherwise reach for `<v-btn icon>`: dialog close X, table-row delete/edit/copy/share, lightbox toolbar, expand/collapse.

```vue
<NatcaIconButton variant="ghost"   size="sm" icon="mdi-pencil" aria-label="Edit member" @click="edit" />
<NatcaIconButton variant="danger"  size="sm" icon="mdi-delete" aria-label="Remove member" @click="remove" />
<NatcaIconButton variant="primary" size="md" icon="mdi-download" aria-label="Download report" />
```

Same five variants as `NatcaButton`. Two sizes — `sm` = 28×28 (toolbar / row-action tier), `md` = 36×36 (form-footer / dialog-footer tier). **`aria-label` is required** (TypeScript enforces it). Describe the *action*, not the icon ("Delete member", not "trash icon").

### Block engine — registering a block

`NatcaBlockCanvas` renders a composed page; `NatcaBlockEditor` authors one. Both
take a registry built with `createBlockRegistry`.

```ts
createBlockRegistry([...natcaContentBlocks, myBlock])
```

- Namespace your `type` (`bid.roster`, `mn.events`). `natca.*` belongs to the
  design system.
- `propsSchema` generates the config form — supported field types are `text`,
  `textarea`, `richText`, `url`, `number`, `boolean`, `select`, `table`, `list`.
- Give data-bound blocks a `resolve(props, context)`. It runs on the canvas, and
  `context.scope` is whatever the page passed to `:scope`. Throwing renders a
  contained error, not a broken page.
- Declare `htmlProps` for any prop holding raw HTML so the backend knows what to
  sanitize.
- Only `propsSchema` keys are passed to your component (plus `resolved`).
  Anything else in the stored `props` is dropped before render.
- **Rich text needs TipTap 3 in *your* app — it is not a ui-shell peer.** If
  your registry includes `natca.richText` (it does if you spread
  `natcaContentBlocks`) and admins will open the editor, add `@tiptap/core` and
  `@tiptap/starter-kit` (`^3`) to the app's dependencies. ui-shell deliberately
  declares no tiptap peer (NAT-1661): npm validates even an *optional* peer's
  range when the package is present, which made ui-shell uninstallable beside an
  app's own TipTap 2 editor. The field `import()`s tiptap on demand inside the
  config panel only; the read-only canvas never touches it, and an app that
  omits it gets an "editor unavailable" notice in that one field, not a crash.
- Node backends validate with `import { validateBlockDocument } from
  '@natca-itc/ui-shell/block-document'` — the main entry will not load in Node.

Full rules in `page-patterns.md` §13b.

### NatcaDialog — three variants

```vue
<!-- Default: navy header + icon + title + subtitle (confirms, forms) -->
<NatcaDialog v-model="show" title="Confirm migration"
             subtitle="Batch #12 · 34 accounts"
             icon="mdi-swap-horizontal-circle">
  Are you sure?
  <template #actions>
    <NatcaButton variant="ghost"   size="md" @click="show=false">Cancel</NatcaButton>
    <NatcaButton variant="primary" size="md" @click="confirm">Migrate now</NatcaButton>
  </template>
</NatcaDialog>

<!-- Danger: red header (destructive confirmation) -->
<NatcaDialog v-model="show" variant="danger" title="Delete account" icon="mdi-trash-can">…</NatcaDialog>

<!-- Bare: chromeless (lightbox / image preview / single-content overlay) -->
<NatcaDialog v-model="show" variant="bare" :max-width="900">
  <img :src="logo.url" alt="Logo preview" style="width:100%; display:block;" />
</NatcaDialog>
```

Bare auto-renders a close button in the top-right with a translucent backdrop so it stays visible on dark images. Override via `#close="{ close }"` slot for custom styling.

**Pass `title` in sentence case.** Since 0.4.0-beta.24 the header renders it in
ALL CAPS via CSS (NAT-1067) — pre-uppercasing the string yourself gains nothing
and makes the accessible name shout at screen readers. `subtitle` is unchanged.

**Dropdowns inside a dialog work.** `natcaDefaults` sets `VMenu: { zIndex: 2500 }`
(NAT-909) so a `VSelect` / `VAutocomplete` / `VMenu` opened inside a `NatcaDialog`
renders above the dialog's 2400 overlay. If your app carries a local
`VMenu: { zIndex: … }` override in `plugins/vuetify.*`, delete it on upgrade.

### Section helpers — global classes

```vue
<h3 class="section-title">Members</h3>
<p class="section-body">All bargaining-unit members assigned to this facility.</p>
<NatcaCard no-body-padding>
  <!-- content -->
</NatcaCard>
```

`.section-title` (red-underlined 20px Barlow) and `.section-body` (14px body paragraph) are global helpers shipped from `@natca-itc/ui-shell/shell-styles` (already imported by `NatcaShell`). Don't paste the CSS into your scoped block — just use the classes.

### Page container — `.natca-page` (0.4.0-beta.33+)

The shell owns the page gutter. Put `class="natca-page"` on each routed view's
root and `class="natca-page-section"` on its sections:

| Token / class | Desktop | Phone (`max-width: 768px`) |
|---|---|---|
| `--natca-page-gutter` (left/right) | 24px | 12px |
| `--natca-page-gutter-bottom` | 32px | 24px |
| `--natca-page-max-width` | 1080px | 1080px |
| `.natca-page` | `padding: 0 gutter gutter-bottom; max-width` | same tokens |
| `.natca-page--full` | no max-width | — |
| `.natca-page-section` | `padding: 24px 0` | `16px 0` |

The breadcrumb row, `.natca-shell-content-head` and `.natca-shell-stat-grid`
use the same gutter, so page content and shell chrome share one left edge at
every width. Don't redefine the gutter per view; if a view needs the value for
its own layout, read `var(--natca-page-gutter)`. Nothing targets the old
hand-rolled `.page` class, so views that still define it keep working —
migrate them when you touch them.

### The phone breakpoint — one value

`max-width: 768px`. It is `--natca-phone-breakpoint` in CSS (documentation
only — media queries cannot read custom properties), and
`NATCA_PHONE_BREAKPOINT` (`768`) / `NATCA_PHONE_MEDIA_QUERY`
(`'(max-width: 768px)'`) in JS:

```ts
import { NATCA_PHONE_MEDIA_QUERY } from '@natca-itc/ui-shell'
const isPhone = window.matchMedia(NATCA_PHONE_MEDIA_QUERY).matches
```

Use it for app-side phone rules instead of inventing 600px / 374px.

### NatcaAlert — no icons, just colored strong + border

```vue
<NatcaAlert type="info"><strong>Info:</strong> Migration scheduled.</NatcaAlert>
<NatcaAlert type="success"><strong>Success:</strong> 47 accounts migrated.</NatcaAlert>
<NatcaAlert type="warning"><strong>Warning:</strong> 3 accounts over quota.</NatcaAlert>
<NatcaAlert type="danger"><strong>Error:</strong> API connection failed.</NatcaAlert>
```

### VChip — status badges

```vue
<VChip color="success" variant="tonal">Active</VChip>
<VChip color="warning" variant="tonal">Pending</VChip>
<VChip color="error" variant="tonal">Disabled</VChip>
<VChip color="info" variant="tonal">Migrating</VChip>
<VChip variant="tonal">Archived</VChip>
```

### VProgressLinear — thin blue bar

```vue
<VProgressLinear :model-value="65" color="primary" rounded height="4" />
<VProgressLinear indeterminate color="primary" rounded height="4" />
<VProgressLinear :model-value="80" color="success" rounded height="4" />
```

### NatcaPillNav — segmented filter toggles

```vue
<NatcaPillNav
  v-model="filter"
  :items="[
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'pending', label: 'Pending' },
  ]"
/>
```

### NatcaSlugLabel — friendly name + monospace slug

Use anywhere admins see a machine identifier — document type slugs, grant slugs, permission keys, role identifiers. The slug renders in `--font-mono` (JetBrains Mono); an optional `description` populates an ⓘ tooltip on hover/focus.

**Consuming apps must load JetBrains Mono** themselves — see the README's "Fonts — consumer loading" section. Without it the slug falls back to the system mono stack (`ui-monospace`, `SF Mono`, …) — still readable, just off-brand.

**Variants:** `default` (name + ⓘ + slug, default), `compact` (name + ⓘ, no slug), `slug-only` (slug alone — for chips and dense lists).

**Sizes:** `sm` (10/12px), `md` (11/13px — default), `lg` (12/14px).

**Render:** `text` (inline mono span, default) or `chip` (wraps output in a tonal `VChip`).

**Clickable:** opt-in. Adds focus ring, hover affordance, keyboard activation (Enter / Space), emits `click`.

```vue
<!-- DMS: document-type detail with full description -->
<NatcaSlugLabel
  name="Facility Constitution"
  slug="facility-constitution"
  description="The governing document for facility-level union operations."
/>

<!-- MN v2: permission feature key (slug only, inline) -->
<NatcaSlugLabel variant="slug-only" :slug="feature.key" />

<!-- DMS browse: clickable chip that filters the table -->
<NatcaSlugLabel
  variant="slug-only"
  render="chip"
  :slug="doc.document_type_id"
  clickable
  @click="filterByType(doc.document_type_id)"
/>

<!-- Compact mode for tight chip contexts -->
<NatcaSlugLabel
  variant="compact"
  name="Bylaws"
  slug="facility-bylaws"
  description="Document type — facility-level bylaws."
/>
```

## What natcaDefaults Handles (DO NOT set these props manually)

| Component | Auto-set Props |
|-----------|---------------|
| `VBtn` | `variant: 'flat'`, `rounded: 'md'`, `density: 'compact'`, `size: 'small'` |
| `VCard` | `rounded: 'lg'`, `elevation: 0`, `border: true`, `density: 'compact'` |
| `VTextField` | `variant: 'outlined'`, `density: 'compact'`, `color: 'primary'` |
| `VSelect` | `variant: 'outlined'`, `density: 'compact'`, `color: 'primary'` |
| `VAutocomplete` | `variant: 'outlined'`, `density: 'compact'`, `color: 'primary'` |
| `VTextarea` | `variant: 'outlined'`, `density: 'compact'`, `color: 'primary'` |
| `VCheckbox` | `density: 'compact'`, `color: 'primary'`, `hideDetails: 'auto'` |
| `VSwitch` | `density: 'compact'`, `color: 'primary'`, `hideDetails: 'auto'`, `inset: true` |
| `VAlert` | `variant: 'tonal'`, `density: 'compact'`, `rounded: 'md'`, `border: 'start'` |
| `VChip` | `rounded: 'pill'`, `size: 'small'`, `density: 'compact'` |
| `VDataTable` | `hover: true`, `density: 'compact'` |
| `VDialog` | `maxWidth: 600`, inner `VCard`: `rounded: 'lg'`, `elevation: 8`, `border: false` |
| `VProgressLinear` | `color: 'primary'`, `rounded: true`, `height: 4` |
| `VTabs` | `color: 'primary'`, `height: 36`, `density: 'compact'` |

**Inside `v-card-actions`**, buttons auto-scale to `size: 'default'`, `density: 'default'` (NAT-281).

---

## What You MUST Still Set

### Button Variants

natcaDefaults only handles the PRIMARY button automatically. For all other button intents, you MUST set `variant` and/or `color`:

| Intent | Code | Notes |
|--------|------|-------|
| **Primary** (save, submit) | `<v-btn color="primary">Save</v-btn>` | Default flat variant works |
| **Secondary** (export, edit) | `<v-btn variant="outlined">Export</v-btn>` | Must set outlined |
| **Danger** (delete, remove) | `<v-btn variant="outlined" color="error">Delete</v-btn>` | Outlined to distinguish from primary |
| **Ghost** (cancel, dismiss) | `<v-btn variant="text">Cancel</v-btn>` | Must set text |
| **Link** (view details) | `<v-btn variant="text" color="info">View Details</v-btn>` | Must set text + color |

### Semantic Colors

Always use the `color` prop for semantic meaning:

| Intent | Prop | Light theme | Dark theme |
|--------|------|------------|------------|
| Primary action | `color="primary"` | Navy #003366 | Red #CE0E2D |
| Secondary / brand | `color="secondary"` | Red #CE0E2D | Navy #003366 |
| Accent / highlight | `color="accent"` | Sky #6AC9FF | Sky #6AC9FF |
| Success | `color="success"` | #2E7D32 | #66BB6A |
| Warning | `color="warning"` | #A65D00 | #FFA726 |
| Error / danger | `color="error"` | #CE0E2D | #EF5350 |
| Info | `color="info"` | #003366 | #5BA3D9 |

---

## NEVER Do These Things

### NEVER hardcode colors
```vue
<!-- WRONG --> <div style="color: #CE0E2D">
<!-- RIGHT --> <v-chip color="error">
<!-- RIGHT --> <div style="color: var(--color-danger);">
```

### NEVER hardcode spacing
```vue
<!-- WRONG --> <div style="padding: 16px; gap: 12px;">
<!-- RIGHT --> <div class="pa-4 ga-3">
```
Vuetify spacing: 1=4px, 2=8px, 3=12px, 4=16px, 5=20px, 6=24px, 8=32px.

### NEVER hardcode fonts
```vue
<!-- WRONG --> <h2 style="font-family: 'Barlow'">
<!-- RIGHT --> <h2 style="font-family: var(--font-display);">
```

### NEVER use !important
If you need `!important`, the fix belongs in ui-shell, not your app.

### NEVER patch a ui-shell visual bug in your app
Black-on-grey tooltips, wrong on-colors, an invisible progress track — these
are theme bugs that live in ui-shell. Check the installed version against the
symptom table in the version-pinning section and upgrade; if it's not fixed at
ui-shell HEAD, fix it there. An app-side CSS or defaults override outlives the
real fix and resurrects the bug for the next reader.

### NEVER set props that natcaDefaults handles
```vue
<!-- WRONG: redundant --> <v-text-field variant="outlined" density="compact" color="primary" />
<!-- RIGHT: natcaDefaults does it --> <v-text-field label="Email" />
```

---

## Component Pattern Catalog

### Page Header

```vue
<NatcaPageHeader title="Member Accounts" subtitle="1,247 accounts across all facilities">
  <template #actions>
    <v-btn color="primary">Create Account</v-btn>
  </template>
</NatcaPageHeader>
```

### Header Card (navy header + icon)

```vue
<NatcaHeaderCard icon="mdi-account" title="My Email Account" subtitle="jason.doss@natca.net · ZJX">
  <div>Card body content — data fields, progress bars, etc.</div>
  <template #actions>
    <v-btn variant="text">Settings</v-btn>
    <v-btn color="primary">Manage Account</v-btn>
  </template>
</NatcaHeaderCard>
```

Props: `icon` (MDI icon name), `title`, `subtitle`. Slots: `default` (body), `actions`, `header-right`.

### Stat Cards

```vue
<NatcaStatGrid :cols="4">
  <NatcaStatCard label="Total Members" value="19,847" change="+127 this month" />
  <NatcaStatCard label="Active Facilities" value="312" />
  <NatcaStatCard label="Open Grievances" value="84" change="+12 pending" change-color="warning" />
  <NatcaStatCard label="Sync Status" value="OK" change="Last run 4m ago" change-color="info" />
</NatcaStatGrid>
```

`NatcaStatGrid` props: `cols` (2, 3, or 4). `NatcaStatCard` props: `label`, `value`, `change?`, `changeColor?` ('success' | 'warning' | 'error' | 'info'), `icon?` (MDI name, decorative, top-right), `hint?` (explanatory text behind an ⓘ next to the label).

```vue
<NatcaStatCard label="Open rows" value="84" icon="mdi-table-alert" hint="Rows still awaiting a decision" change="+12 today" change-color="warning" />
```

**Props it does NOT have:** `color`. The only semantic colour on a stat card is `changeColor`; an arbitrary card colour is not a design-system option. Unknown bindings fall through as inert attributes — they do not error.

### Card with Actions

```vue
<NatcaCard title="Email Account" subtitle="jason@natca.net · Active">
  <!-- body content -->
  <div>Provider: Mailcow · Quota: 2.1 / 5 GB</div>
  <template #actions>
    <NatcaButton variant="ghost" size="md">Cancel</NatcaButton>
    <NatcaButton variant="primary" size="md">Save Changes</NatcaButton>
  </template>
</NatcaCard>
```

Props: `title?`, `subtitle?`, `noBodyPadding?` (for tables or full-bleed content). Slots: `default` (body), `actions` (footer buttons), `header` (replaces title/subtitle with custom header).

### Full-bleed Card (tables, tabs inside a card)

```vue
<NatcaCard no-body-padding>
  <NatcaTabs v-model="tab" :items="items" />
</NatcaCard>

<NatcaCard no-body-padding>
  <v-data-table :headers :items />
</NatcaCard>
```

### NatcaAppFooter — the standard footer bar

```vue
<NatcaShell …>
  <router-view />
  <template #footer>
    <NatcaAppFooter>
      MyApp v2.4.0 · build 8f21c
      <template #right><a :href="legacyUrl">Go to the old app</a></template>
    </NatcaAppFooter>
  </template>
</NatcaShell>
```

Slots: `default` (centred body), `left`, `right`. Styled from the
`--color-footer-bg` / `-text` / `-link` tokens, so it themes itself.

The shell's `#footer` slot handles positioning only — pinned to the bottom on
short pages, after the content on long ones. Put anything that must stay glued
above the footer (release banner, offline notice) in the same slot above
`NatcaAppFooter`. Don't re-implement the bar per app, and don't hand-roll the
pin with a `min-height: 100%` wrapper — see page-patterns §7b.

### NatcaTabbedCard — tabs as the card header

```vue
<NatcaTabbedCard v-model="tab" :tabs="[
  { id: 'settings',    label: 'Settings', icon: 'mdi-cog-outline' },
  { id: 'subscribers', label: 'Subscribers', badge: 128 },
]">
  <template #panel-settings>…</template>
  <template #panel-subscribers>…</template>
</NatcaTabbedCard>
```

Props: `tabs` (same `NatcaTabItem` shape as `NatcaTabs`; `to` is ignored — this
card is v-model driven), `minHeight?` (default `320`, number = px; admin pages
with data tables usually pass `480`), `noBodyPadding?`, `grow?`.
Slots: `panel-<id>` per tab, `header-right` (actions in the strip), `actions` (footer row).

Use it when the tabs belong to the card; use `NatcaTabs` when they belong to the
page. Don't rebuild it from `v-toolbar` + `v-tabs` + `v-window` — the strip tint
and the min-height floor are design decisions that live here (NAT-387).

### NatcaStepper — wizard steps

```vue
<NatcaStepper v-model="step" :steps="steps">
  <template #panel-roadmap>…</template>
</NatcaStepper>
```

Props: `steps` (`NatcaStep[]`: `id`, `label`, `badge?: number | string`,
`tone?: 'neutral' | 'success' | 'warning' | 'error' | 'info'`, `done?`,
`blocked?` (navigable, warning ring), `disabled?` (not navigable)),
`modelValue` (step id), `numbered?` (default `true`), `grow?`.
Slots: `panel-<id>` per step. Not a `v-stepper` — see `page-patterns.md` §7c for
the rules (non-linear, `blocked` stays navigable, badge = what is left to do).

### Data Table

```vue
<v-data-table :headers="headers" :items="items">
  <template #item.status="{ item }">
    <v-chip :color="item.status === 'active' ? 'success' : 'warning'">
      {{ item.status }}
    </v-chip>
  </template>
  <template #item.actions="{ item }">
    <v-btn variant="text" size="small">View</v-btn>
  </template>
</v-data-table>
```

### Pill Nav / Filter Toggle

```vue
<v-btn-toggle v-model="filter" mandatory>
  <v-btn value="all">All</v-btn>
  <v-btn value="active">Active</v-btn>
  <v-btn value="pending">Pending</v-btn>
</v-btn-toggle>
```

natcaDefaults configures VBtnToggle with pill shape, compact density, divided layout.

### Form in Card

```vue
<NatcaCard title="Create Account">
  <v-autocomplete label="Member" :items="members" />
  <v-text-field label="Email" />
  <v-select label="Provider" :items="['Mailcow', 'O365']" />
  <v-checkbox label="Send welcome email" />
  <v-switch label="Enable forwarding" />
  <template #actions>
    <NatcaButton variant="ghost" size="md">Cancel</NatcaButton>
    <NatcaButton variant="primary" size="md">Create</NatcaButton>
  </template>
</NatcaCard>
```

Form inputs are still Vuetify (`v-text-field`, `v-select`, `v-autocomplete`, `v-checkbox`, `v-switch`) — they provide keyboard nav, validation, dropdown positioning, autocomplete search. The ui-shell ships `vuetify-overrides.css` which fixes input styling (backgrounds, fonts, switch size, checkbox size) so they match the design system.

### Dialog

```vue
<v-dialog v-model="showDialog">
  <v-card>
    <v-card-title>Confirm Migration</v-card-title>
    <v-card-text>Are you sure you want to migrate 34 accounts?</v-card-text>
    <v-card-actions>
      <v-spacer />
      <v-btn variant="text" @click="showDialog = false">Cancel</v-btn>
      <v-btn color="primary" @click="migrate">Migrate Now</v-btn>
    </v-card-actions>
  </v-card>
</v-dialog>
```

For danger dialogs, use `<v-btn variant="outlined" color="error">Delete Account</v-btn>` as the confirm button.

### Alerts

```vue
<v-alert type="info">Migration scheduled for tonight.</v-alert>
<v-alert type="success">47 accounts migrated.</v-alert>
<v-alert type="warning">3 accounts over quota.</v-alert>
<v-alert type="error">API connection failed.</v-alert>
```

### Status Chips

```vue
<v-chip color="success">Active</v-chip>
<v-chip color="warning">Pending</v-chip>
<v-chip color="error">Disabled</v-chip>
<v-chip color="info">Migrating</v-chip>
<v-chip>Archived</v-chip>
```

### Empty State

```vue
<NatcaEmptyState
  icon="mdi-file-document-outline"
  title="No accounts found"
  description="Try adjusting your filters."
  action-label="Reset Filters"
  @action="resetFilters"
/>
```

Wrap in a `<v-card>` if you want a bordered container.

### Loading State

```vue
<v-progress-linear :model-value="progress" />
<span style="font-size: 11px; color: var(--color-text-faint);">
  Migrating... {{ completed }} of {{ total }}
</span>
```

### Error State (Inline)

```vue
<v-alert type="error">
  <div class="d-flex align-center ga-3" style="width: 100%;">
    <div style="flex: 1;">
      <strong>Failed to load accounts</strong>
      <div style="font-size: 11px; color: var(--color-text-muted);">API returned an error.</div>
    </div>
    <v-btn variant="outlined" color="error" size="small">Retry</v-btn>
  </div>
</v-alert>
```

### Annotation / Info Callout

```vue
<NatcaAnnotation>
  <strong>How it works:</strong> natcaDefaults handles density and variant.
</NatcaAnnotation>

<NatcaAnnotation type="tip">
  <strong>Tip:</strong> Use the tip variant for positive guidance.
</NatcaAnnotation>

<NatcaAnnotation type="warning">
  <strong>Warning:</strong> This change affects all consuming apps.
</NatcaAnnotation>
```

### Login / Unauthenticated Page

```vue
<div class="d-flex align-center justify-center" style="min-height: 100vh; background: rgb(var(--v-theme-background));">
  <v-card max-width="440" class="pa-6">
    <v-card-title>Sign In</v-card-title>
    <v-card-text><!-- Auth0 button or form --></v-card-text>
  </v-card>
</div>
```

---

## NatcaAuthLayout (pre-login landing page)

The signed-out counterpart to `NatcaShell`. Every NATCA app needs a sign-in
landing, and before this they each forked one — BID's `AuthLandingLayout` was
promoted into the package so they stop.

Use it for the **pre-login** route only. Once the user is authenticated, the
page belongs inside `NatcaShell` like everything else.

`NatcaShell` deliberately does *not* cover this case. Its logged-out mode still
renders a sign-in pill plus search and theme controls, which a landing page
does not want; `NatcaAuthLayout` ships a slim topbar carrying only the brand and
the app switcher.

### Minimal use

```vue
<script setup lang="ts">
import { NatcaAuthLayout } from '@natca-itc/ui-shell'
import { useAuth0 } from '@auth0/auth0-vue'
const { loginWithRedirect } = useAuth0()
</script>

<template>
  <NatcaAuthLayout app-name="BID" app-id="bid">
    <template #action>
      <NatcaButton variant="primary" size="md" @click="loginWithRedirect()">
        Sign in with NATCA
      </NatcaButton>
    </template>
  </NatcaAuthLayout>
</template>
```

That is the whole integration. `apps` defaults to the built-in registry, so the
switcher is correct with zero configuration.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appName` | `string` | **required** | Rendered as "NATCA {appName}" and in the switcher trigger |
| `appId` | `string` | `''` | Marks the current app in the switcher so it renders as a no-op |
| `tagline` | `string` | `''` | Short line under the app name |
| `logoSrc` | `string` | `''` | App logo in the identity panel; omit to show the name alone |
| `apps` | `NatcaApp[]` | `natcaApps` | Switcher list. **Leave this alone** — see the registry section below |
| `eyebrow` | `string` | `''` | Small label above the sign-in heading |
| `heading` | `string` | `'Welcome back'` | Sign-in card heading (rendered uppercase) |
| `subheading` | `string` | `''` | Supporting line under the heading |
| `capabilities` | `NatcaCapability[]` | `[]` | Identity-panel tiles — `{ icon, title, text }`. Omit to hide them. Split layout only |
| `layout` | `'split' \| 'stacked'` | `'split'` | `stacked` (beta.37+): navy band with the heading and action, content full width below — see below |

### Slots

| Slot | Replaces |
|---|---|
| `#action` | The sign-in button. **Each app wires its own auth** — the layout deliberately ships no default here |
| `#identity` | The entire left brand block, when the default logo/name/tagline is not enough |
| `#capabilities` | The default capability tiles |
| `#subtext` | Optional fine print under the action, e.g. a link to a legacy system |

`#action` is the only slot most apps need.

### Stacked layout (0.4.0-beta.37+)

`layout="stacked"` is for an app whose landing shows several tools, which the
split's narrow identity panel can't hold (Pay, NAT-2637). A navy band carries
`eyebrow`, `heading` (not uppercased here) and `subheading` on the left and the
`#action` slot on the right; the **default slot** fills the page below it on
`--color-bg-page`, inside the same 1200px column. Below 860px the action drops
under the heading at full width.

```vue
<NatcaAuthLayout
  layout="stacked" app-name="Pay Calculator" app-id="pay"
  eyebrow="Pay Calculator" heading="Check your pay against your LES"
  subheading="Upload your LES PDFs and see, line by line, what you should have been paid."
>
  <template #action>
    <NatcaButton variant="primary" size="md" block @click="signIn">Sign in</NatcaButton>
  </template>
  <!-- default slot: the app's own content, e.g. a grid of NatcaHeaderCard -->
</NatcaAuthLayout>
```

In stacked mode `capabilities`/`#capabilities` and `tagline`/`logoSrc` are not
rendered; `#identity` replaces the band's eyebrow/heading/subheading block, and
`#subtext` sits under the action.

---

## The `natcaApps` registry (app switcher)

`natcaApps` is the canonical list of NATCA apps with production URLs baked in.
`NatcaShell` and `NatcaAuthLayout` both default their `apps` prop to it.

```ts
import { natcaApps } from '@natca-itc/ui-shell'
```

**Do not pass your own `apps` array.** This registry exists because the switcher
used to be app-owned and every app hardcoded its own copy — BID and GATS shipped
the identical bug, relative URLs (`/bid`, `/pay`) that 404'd inside the current
origin, plus DMS listed before it launched. A bare `<NatcaShell app-id="gats">`
now gets a correct, fully-linked switcher for free.

Apps flagged `hidden: true` are filtered out. DMS carries that flag until it
launches; when it goes live the flag is dropped **here, once**, and every app
picks it up on its next ui-shell bump. That is the point — no consumer edits.

Pass an explicit `apps` array only for a genuinely different set, such as a
staging-only switcher. If you are tempted to pass one because an entry is wrong,
fix the entry in this package instead, or the next app to copy it inherits the
same bug.

### Changing the registry is a coordination event

Adding, renaming, re-URLing, or unhiding an app changes the switcher in **every**
consuming frontend at once. Edit `src/data/natcaApps.ts`, note it in the release
changelog, and tell the affected app sessions — they are not watching this repo.

Switcher `description` values are **noun phrases, never gerunds** — "Facility
Bids", not "Managing Bids" (NAT-824). They label what the app *is*, not what the
user is doing.

---

## Quick Reference: "I want X → use Y"

| I want... | Use |
|-----------|-----|
| Button (any variant) | `<NatcaButton variant="...">` — 5 variants, 2 sizes |
| Icon-only button (delete row, edit, copy, share, dialog close) | `<NatcaIconButton variant="..." icon="..." aria-label="...">` — 28×28 or 36×36 |
| Section title + body paragraph | `<h3 class="section-title">` + `<p class="section-body">` (global classes from /shell-styles) |
| Card with title + subtitle + actions | `<NatcaCard title="..." subtitle="...">` |
| Card with navy header and icon | `<NatcaHeaderCard icon="..." title="...">` |
| Card wrapping a table or tabs | `<NatcaCard no-body-padding>` |
| Feedback message | `<NatcaAlert type="info/success/warning/danger">` |
| Status indicator / badge | `<VChip color="success\|warning\|error\|info" variant="tonal">` |
| Progress bar | `<VProgressLinear :model-value="65" color="primary" rounded height="4">` |
| Pill toggle filters | `<NatcaPillNav v-model :items>` |
| Underline tabs (router or local) | `<NatcaTabs>` |
| Card whose header IS a tab strip (detail page sections) | `<NatcaTabbedCard v-model :tabs>` |
| Multi-step operator flow (review → post) | `<NatcaStepper v-model :steps>` — never `v-stepper` |
| Page footer (version, build id, legacy link) | `<NatcaAppFooter>` in `NatcaShell`'s `#footer` slot |
| Page-contextual chrome in the breadcrumb row | `<Teleport to="#page-breadcrumb-extras">` |
| Page title + subtitle + action button | `<NatcaPageHeader>` |
| Grid of KPI/metric numbers | `<NatcaStatGrid>` + `<NatcaStatCard>` |
| "No results" placeholder | `<NatcaEmptyState>` |
| Info/tip/warning callout box | `<NatcaAnnotation>` |
| Member display card | `<NatcaMemberCard>` |
| Confirmation modal | `<NatcaDialog title="...">` (navy header) or `variant="danger"` (red header) |
| Lightbox / image preview | `<NatcaDialog variant="bare">` |
| Data table with filters | `<NatcaPillNav>` + `<v-data-table>` |
| Form inputs | `<v-text-field>`, `<v-select>`, `<v-switch>`, etc. (styled by ui-shell overrides) |
| Light/dark toggle | Built into topbar via `NatcaShell` (automatic) |
| App control in the topbar | `<NatcaTopBarAction icon label>` in `#toolbar-actions` — icon-only on phones |
| Page padding / gutter | `class="natca-page"` on the view root, `class="natca-page-section"` on sections |
| Phone check in JS | `NATCA_PHONE_MEDIA_QUERY` / `NATCA_PHONE_BREAKPOINT` (768) |
| Pre-login sign-in landing page | `<NatcaAuthLayout app-name="..." app-id="...">` + `#action` slot |
| App-switcher list | Built-in `natcaApps` registry — do not pass your own `apps` |
| Custom profile dropdown items | `:profile-menu-items` on `<NatcaShell>` — omit for the default menu |

---

## Design Reference

- **Live playground:** `npm run dev` → http://localhost:1310/admin/design-standards
- **Static reference:** Open `natca-design-system.html` (toggle Public/Authenticated + Light/Dark)
- **Tokens:** `src/css/natca-tokens.css`
- **Vuetify defaults:** `src/theme/index.ts`
- **Vuetify SASS overrides:** `src/scss/settings.scss`

---

## Version pinning — use an exact version on the beta line

Pin `@natca-itc/ui-shell` **exactly** (`"0.4.0-beta.37"`), not with a caret.

A caret range does not do what it looks like it does here. `^0.4.0-beta.17`
resolves to `>=0.4.0-beta.17 <0.5.0`, which **admits every later 0.4.0 beta and
0.4.1 as well** — verified with `semver.satisfies`. Your lockfile is the only
thing holding you at the version you think you're on: `npm install` and
`npm ci` honour it, but `npm update`, a lockfile regeneration, or a merge
conflict resolved by re-locking will jump you forward several betas at once,
silently, with no changelog read and no bump ticket.

That matters more than usual on a `0.x` beta line, where visible changes ship
without a major bump — beta.24 alone put every dialog title in ALL CAPS and
changed what `#breadcrumb-right` does on uncrumbed pages.

Spotted by the mn session, 2026-08-28, while checking what beta.24 would do to
their pinned tree.

### Symptoms of a stale install — check the version before you patch

When a "fixed this a dozen times" visual bug reappears in a consuming app,
the cause is almost always an old ui-shell build, not the app. Check
`node_modules/@natca-itc/ui-shell/package.json` **first** — in an npm
workspace that's the ROOT `node_modules`, and a nested per-package lockfile
is dead weight that lies about what's installed. Do not hand-patch tooltip
CSS or theme colors in the app; upgrade the pin.

Known fingerprints:

| Symptom | Cause | Fixed in |
|---|---|---|
| Dark-mode tooltips black text on grey; light-mode tooltips near-invisible (light on light) | Theme set `surface-variant` without its `on-` pair; Vuetify fills omitted keys from ITS defaults (dark `on-surface-variant: #000000`), not from luminance | 0.4.0-beta.18 |
| VProgressLinear track same color as fill (bar always reads 100%) | Theme variables pin `border-opacity: 1` for crisp borders; the track's opacity falls back to `var(--v-border-opacity)` | 0.4.0-beta.26 (`bgOpacity` in natcaDefaults; beta.25 was never published) |

The general trap behind both: Vuetify merges a custom theme over its own
internal defaults, so overriding one color or variable silently inherits
whatever Vuetify pairs with it. Override a surface color → set its `on-`
pair in the same commit; change a theme variable → check which component
CSS consumes it (`grep -rn "var(--v-<name>" node_modules/vuetify/lib/components`).

## Consuming-app setup (required since 0.4.0)

Vuetify is configured through three mechanisms — every app must wire all three for components to match the design system:

### 1. main.ts — import Vuetify baseline CSS + tokens

```ts
import 'vuetify/styles'              // Vuetify's own reset + utilities (ships the input-border reset — do NOT skip)
import '@natca-itc/ui-shell/tokens'  // NATCA CSS custom properties
import '@mdi/font/css/materialdesignicons.css'

import { createVuetify } from 'vuetify'
import { natcaVuetifyTheme, natcaDefaults } from '@natca-itc/ui-shell'

const vuetify = createVuetify({
  theme: natcaVuetifyTheme,
  defaults: natcaDefaults,
})
```

### 2. vite.config.ts — point vite-plugin-vuetify at the NATCA SASS settings

```ts
import vuetify from 'vite-plugin-vuetify'
import { fileURLToPath } from 'url'

export default defineConfig({
  plugins: [
    vuetify({
      autoImport: true,
      styles: {
        configFile: fileURLToPath(
          import.meta.resolve('@natca-itc/ui-shell/scss/settings.scss')
        ),
      },
    }),
  ],
})
```

This injects our SASS settings before every Vuetify component compiles, so `$field-font-size: 13px`, `$button-text-transform: none`, `$chip-font-weight: 600`, etc. all flow through natively.

### 3. Install `sass` as a dev dependency

```bash
npm install -D sass
```

vite-plugin-vuetify uses it to compile the SASS settings file at build time.

### Verifying it's wired up

After configuring, a VTextField rendered in your app should show:
- `getComputedStyle(fieldInput).fontSize === '13px'` (from SASS, not from CSS override)
- No visible inner input border (Vuetify's own reset handles it — you don't need CSS for this)
- `getComputedStyle(btn).textTransform === 'none'` on plain VBtn instances (tabs may be uppercase — that's by design)

If you see 16px field text or uppercase VBtn, the `configFile` path is probably wrong or `vuetify/styles` import is missing from main.ts.

---

## NatcaDocumentViewer (PDF / image preview)

Renders an inline PDF (via pdf.js), image, or download-CTA depending on mime-type.

### Install peer dep

```bash
npm install pdfjs-dist@^5.0.0
```

pdf.js is an **optional** peer dependency. Apps that never preview PDFs don't pay the bundle cost — `NatcaDocumentViewer` lazy-imports it on first use.

### Wire it up

```vue
<NatcaDocumentViewer
  :document-url="signedUrl"
  :mime-type="doc.mimeType"
  :metadata="{ title: doc.title, period: 'FY2025', version: 'v3' }"
  @download="logDownload"
/>
```

That's it. No Vite config changes. No `optimizeDeps.exclude`. No bundler workarounds.

### Worker source — default and override

pdf.js needs a Web Worker to parse PDFs. As of `0.4.0-beta.16`, `NatcaDocumentViewer` resolves the worker at runtime — **no bundler-specific import syntax (`?url`, `?worker`) is used inside the library**. This means:

- ✅ The consuming app doesn't need `optimizeDeps.exclude: ['@natca-itc/ui-shell']`
- ✅ The consuming app doesn't need a special install path for `pdfjs-dist` to make the worker file reachable
- ✅ The library and worker are always version-matched (worker URL is built from `pdfjs.version` of the just-loaded library)

**Default behavior:** The worker is fetched at runtime from `cdn.jsdelivr.net`:

```
https://cdn.jsdelivr.net/npm/pdfjs-dist@<loaded-version>/legacy/build/pdf.worker.min.mjs
```

**When to override:** strict CSP that blocks third-party CDN, fully offline deployments, or air-gapped environments. Two override paths, in priority order:

```vue
<!-- Per-instance prop -->
<NatcaDocumentViewer
  :document-url="signedUrl"
  worker-src="/static/pdf.worker.min.mjs"
/>
```

```ts
// Global (set once in main.ts before any viewer mounts)
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
pdfjs.GlobalWorkerOptions.workerSrc = '/static/pdf.worker.min.mjs'
```

For the self-hosted case, your build step copies `node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs` into the app's `public/` (or equivalent static dir) so the URL above resolves to the deployed asset.

### CSP allow-list

If you're keeping the default CDN behavior, add these directives:

```
script-src  'self' https://cdn.jsdelivr.net;
worker-src  'self' blob: https://cdn.jsdelivr.net;
```

(`blob:` is needed because pdf.js may construct workers from blob URLs internally.)

### Don't do this

- ❌ `optimizeDeps.exclude: ['@natca-itc/ui-shell']` — not needed since beta.16, and it slows your dev startup
- ❌ Manually copying `pdf.worker.mjs` into your `public/` for no reason — only do this when you're overriding via `workerSrc`
- ❌ Setting `workerSrc` to a path that doesn't include the version (e.g. just `/pdf.worker.mjs`) — pdf.js requires worker and library versions to match exactly, so version-pin the path you ship
