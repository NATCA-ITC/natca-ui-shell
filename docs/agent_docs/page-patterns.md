# Page Patterns — required reading before building any NATCA page

This document is the contract every new or modified page in a NATCA app
must satisfy. The Design Standards page in this repo's playground
(`http://localhost:1310/admin/design-standards`) is the rendered source of
truth — if a pattern below disagrees with that page, the page wins.

**Audience:** Claude Code agents and humans building or modifying any UI
in `mynatca/hub`, `mynatca/bid`, `mynatca/dms`, `mynatca/pay`,
`mynatca/gats`, the email app, or any future MyNATCA Vue 3 application.

> Inspirations: GitHub (page chrome, table affordances) and Supabase
> (sidebar + data-density rhythm). When in doubt, lean denser, not airier
> — these are productivity tools, not marketing sites.

## 1. Page anatomy — the rhythm every page follows

```
┌─────────────────────────────────────────────────────┐
│ NatcaPageHeader                                     │  ← always first, full width
│   Title (left)             Actions (right)          │
│   Subtitle (under title)                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│ <h3 class="section-title">Section name</h3>         │  ← red 3px underline, inline
│ Body text explaining the section…                   │  ← 14px, color-text-body
│                                                     │
│  ┌── content (card / table / form / grid) ──┐     │
│  │                                            │     │
│  └────────────────────────────────────────────┘     │
│                                                     │
│ <h3 class="section-title">Next section</h3>         │
│ Body text…                                          │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### The contract

1. **Every page opens with `<NatcaPageHeader>`.** Title, subtitle, and a
   right-slot for actions. There is exactly one per page, always at the
   top, always full width of the content area.

2. **Sections, not big cards.** Each logical block of the page is its own
   section with a red-underlined title and a 14px body paragraph
   explaining what's in it. The actual content (a card, a table, a form,
   a grid) lives below the body paragraph.

3. **Filters / search / tabs go inside the section's content area** —
   never in the page header. The page header is for actions on the page
   as a whole (Create, Export, Settings), not for filters on a single
   section.

4. **Cards group; they don't introduce.** A `NatcaCard` is what wraps a
   form, table, or list. The section title + body paragraph is what
   introduces a section. Don't wrap an entire section in a
   `NatcaHeaderCard` "for visual separation" — use the section title.

5. **The shell owns the page gutter (0.4.0-beta.33+).** The view's root is
   `<div class="natca-page">` and each section is
   `<section class="natca-page-section">`. Do not hand-roll
   `.page { padding: … }` per view.

### Page gutter and the phone breakpoint

There is **one** phone breakpoint: **`max-width: 768px`**. At that width the
shell turns the sidebar into a **drawer** behind the breadcrumb-row hamburger
(0.4.0-beta.38, NAT-2882 — before that the sidebar and the hamburger were both
hidden and an admin page had no nav at all), tightens its chrome, collapses
`NatcaTopBarAction` to icon-only, and drops the gutter. The drawer closes on
navigation, Escape, backdrop tap, or growing past the breakpoint; apps do
nothing — `useShellState().mobileDrawerOpen` is shell-owned. JS gets the
breakpoint as `NATCA_PHONE_BREAKPOINT` (768), `NATCA_PHONE_MEDIA_QUERY`, or
the reactive `usePhoneBreakpoint()`; CSS documents it as
`--natca-phone-breakpoint`. On short desktop windows the sidebar **scrolls**;
its rows never shrink (also beta.38).
App-side phone rules use the same value — not 600px, not 374px.
`NatcaPageHeader` stacks its actions under the title at this breakpoint too
(0.4.0-beta.34). It used 600px before, so between 601px and 768px the header
now stacks where it used to stay in a row.

| | Desktop | Phone (≤ 768px) |
|---|---|---|
| `--natca-page-gutter` — left/right padding of `.natca-page`, the topbar (beta.34+), the breadcrumb row, `.natca-shell-content-head` | **24px** | **12px** |
| `--natca-page-gutter-bottom` — bottom padding of `.natca-page` | **32px** | **24px** |
| `--natca-page-max-width` — `.natca-page` max width (`.natca-page--full` removes it) | 1080px | 1080px |
| `.natca-page-section` vertical padding | 24px | 16px |

Because the topbar, the breadcrumb row and the page read the same token, the logo, page content and
the crumbs share one left edge at every width. Need the value in a view's own
layout (a full-bleed band, a sticky bar)? Use `var(--natca-page-gutter)`; never
a literal.

### Admin navigation rail (`navAreas`, 0.4.0-beta.39+)

Admin surfaces with many pages use the shell's **rail mode** instead of a flat
`sidebarSections` list (NAT-2895; approved from the R455 mockup, 2026-12-08).
It is opt-in: pass `navAreas` to `<NatcaShell>` and leave `sidebarSections`
off. BID and every other `sidebarSections` app render exactly as before.

What the shell draws:

| | Width | When |
|---|---|---|
| **Rail** (primary) — one button per area, icons only | 56px of layout | always |
| Rail expanded — labels + a page count for multi-page areas | 232px **overlay**, nothing reflows | *Expand on hover* mode: hover or keyboard focus, closes on leave / Escape / picking an area |
| Rail **Expanded** | 232px of layout | user choice from the **sidebar control** (below) |
| Rail **Collapsed** | 56px, never widens; area names as hover titles | user choice from the sidebar control |
| **Sidebar control** — icon button at the bottom of the rail | menu: *Expanded / Collapsed / Expand on hover* | the user's choice persists in `localStorage` (`natca-rail-pinned:<appId>`), as in Supabase's dashboard |
| **Panel** (secondary) — the active area's pages | 240px (the old sidebar width) | only when the active area has **more than one** page |
| Phone (≤768px) | drawer | areas flatten into the NAT-2882 drawer behind the hamburger |

Rules:

1. **Areas are app config.** Which areas exist, their names and their order are
   the app's decision (mn: Organization naming, where Seniority sits). The shell
   never hard-codes an area and never reorders them.
2. **Picking an area goes to its first page.** Order `pages` so the first one is
   the landing page. A one-page area is a direct link and shows no panel.
3. **Breadcrumbs derive themselves.** With no `breadcrumbs` for the route the
   shell renders `navRoot` + Area + Page, dropping Area for a one-page area:
   *Home / Admin / Employer Data / Review Queue* but *Home / Admin / Overview*.
   A route that passes `breadcrumbs` (a detail page, `/teams/:id`) keeps them.
4. **Active state is the longest route prefix**, across every page of every
   area — the same rule as tabs and the sidebar. `/admin/teams/42` lights
   *Teams* and its area. `findActiveNavPage()` / `navAreaBreadcrumbs()` are
   exported if route meta needs the same answer.
4a. **Detail routes outside a page's `to` use `match`** (0.4.0-beta.40+,
   NAT-2897). When a page's detail route does not sit under its `to`, list the
   extra prefixes on the page: Member Finances at
   `/admin/employer-data/members/finances` with
   `match: ['/admin/employer-data/members/']` stays lit on
   `/admin/employer-data/members/42/finances`, where the shorter
   `/admin/employer-data` (Import) would otherwise win and the panel would
   vanish. `to` and every `match` entry compete as ONE longest-prefix
   contest, so a longer `to` on another page still wins; equal lengths go to
   the earlier page. The derived crumbs and the phone drawer follow the page
   `match` selected. Use it for genuine detail routes, not to merge two pages:
   if a page needs a `match` covering another page's `to`, the URLs are wrong.
5. **The hamburger goes away on desktop** in rail mode; the sidebar control
   replaces it. It comes back on phones, where it opens the drawer.
6. **The starting mode is yours**, including by viewport: `:rail-pinned-default="w => w >= 1280"`
   starts Expanded on wide screens and Expand on hover below, keeping a 1024px
   window at 56px + 240px (an expanded rail there leaves 552px of content).
   Collapsed is only ever the user's choice. A stored choice always beats the
   default.
6a. **The control's copy is fixed** (0.4.0-beta.42): *Sidebar control*,
   *Expanded*, *Collapsed*, *Expand on hover*. No "pin", "pinned open" or other
   mechanism words; see platform `ui-and-copy-donts.md` rule 1.
7. Tokens only. The rail and panel use the sidebar's tokens (`--color-shell-sidebar`,
   `--overlay-hover`, `rgba(var(--natca-red-rgb), .15)`, `--shadow-lg`); do not
   restyle them from the app.

Accessibility the shell provides: rail items are `<button aria-label>` with
`aria-current="true"` on the active area; focus expands the rail in Expand on hover mode; the sidebar control is a
`<button aria-label="Sidebar control">` opening a `role="menu"` of
`menuitemradio` items with `aria-checked`; the panel is `<nav aria-label="<Area> pages">` with
`aria-current="page"` on the active link; `prefers-reduced-motion` drops the
transitions. Playground: `/rail/review-queue` (multi-page), `/rail/employer-data`
(single-page), `/rail/employer-data/members/42/finances` (selected via `match`), `?pin=expanded|collapsed|hover` (or `1|0`) to force the mode.

### Section title styling

Every section title uses the same red-underline pattern. The
`.section-title` and `.section-body` classes are **global** — shipped
from `@natca-itc/ui-shell/shell-styles` (already imported by
`NatcaShell`). Just use them; don't paste the CSS into every page.

```vue
<h3 class="section-title">Members</h3>
<p class="section-body">
  All bargaining-unit members assigned to this facility, including
  pending and suspended accounts.
</p>
<NatcaCard no-body-padding>
  <!-- table -->
</NatcaCard>
```

Don't redefine `.section-title` or `.section-body` in a `<style scoped>`
block — the global versions already match page-patterns. If you need a
page-specific tweak (rare), use a more specific class name; don't shadow
the global helpers.

## 2. Buttons — the 16px problem and how to never have it

The single most common UI bug in MyNATCA apps is a button rendering at
16-20px tall. The cause is the same every time: someone wrote `<v-btn
size="x-small">` or `<v-btn density="compact" size="small">`, and under
`natcaDefaults` that collapses to a tiny chip. **The fix is structural:
never use a bare `v-btn` for an app action.**

### Hard rule

- For any user-visible action (Save, Create, Delete, Cancel, Filter,
  View, Open, Export, …) use **`NatcaButton`**, never `v-btn`.
- For icon-only actions (delete row, edit, copy, share, dialog close X)
  use **`NatcaIconButton`**, never `<v-btn icon>`.
- Both have exactly two sizes: **`sm`** (28px / 28×28 square — toolbars
  and table-row actions) and **`md`** (36px / 36×36 square — card /
  dialog / form footers). There is no smaller size by design.
- If you find yourself writing a `<v-btn>` or `<v-btn icon>`, stop and
  replace it with the matching `NatcaButton` or `NatcaIconButton`.

### When you have to render a Vuetify-internal button

`VMenu`, `VPagination`, `VDataTable`, and a few other components render
their own `<v-btn>` instances internally. For those, `natcaDefaults`
sets `VBtn` to `density: 'default'`, `size: 'default'` — they will land
at ~36px. You don't write the button; Vuetify does. Trust the defaults
and don't override them. If a third-party component needs a custom
`VBtn`, set `size="default"` explicitly — never `"small"` or `"x-small"`.

### Cheat sheet

| Need | Component | Size |
|---|---|---|
| Toolbar / table action / filter / page-header right slot | `NatcaButton variant="…"` | `size="sm"` (default) |
| Card footer / dialog footer / form submit row | `NatcaButton variant="…"` | `size="md"` |
| Inline navigation in body text | `NatcaButton variant="link"` | `size="sm"` |
| Icon-only row action (edit / delete / copy / share) | `NatcaIconButton variant="…" icon="…" aria-label="…"` | `size="sm"` |
| Icon-only form-footer / dialog-toolbar | `NatcaIconButton variant="…" icon="…" aria-label="…"` | `size="md"` |
| Vuetify-internal | leave it to Vuetify | — |

### Variant decision

Both `NatcaButton` and `NatcaIconButton` use the same five variants:

| Variant | Use for |
|---|---|
| `primary` | The single main action of the section (Save, Submit, Confirm) |
| `secondary` | Equally weighted secondary action (Export, Edit, Filter) |
| `danger` | Destructive — Delete, Remove, Revoke. Always confirm. |
| `ghost` | Tertiary or dismissive — Cancel, Close, Skip |
| `link` | Inline navigation — View details, Open report |

### Saving state — `loading`, not `disabled`

While a form submits, put the button in `:loading`, not `:disabled`:

```vue
<NatcaButton variant="primary" size="md" :loading="saving" @click="save">Save</NatcaButton>
```

A loading button keeps its width (no layout shift when it flips back), shows
a spinner in the variant's own colour, sets `aria-busy`, and swallows clicks.
`disabled` is for "you cannot do this", `loading` is for "this is happening";
screen readers announce them differently, so do not fake one with the other.

### Icon button accessibility

`NatcaIconButton` makes `aria-label` a required prop — TypeScript
enforces it; runtime warns if empty. Always describe the *action*, not
the icon: `aria-label="Delete member"`, not `aria-label="trash icon"`.

## 3. Cards — three components, one decision

Three card components exist and they each have one job. **Don't reach
for `NatcaHeaderCard` by default** — the navy strip is loud and belongs
to a small number of feature callouts.

| Component | Use when… | Don't use when… |
|---|---|---|
| `NatcaCard` (default) | Wrapping a form, list, table, or any sectioned content. This is the workhorse. | — |
| `NatcaCard accent="info\|success\|warning\|danger"` | Single page-level callout / call-to-action with a brand color. One per page max. | As the default style for all cards on the page. |
| `NatcaHeaderCard` | Hero feature card on a member-facing landing page (e.g. "My Email Account" hero on `/email`). 4px brand top border + single-line header (icon · title · subtitle · right slot). | Wrapping every section. Wrapping forms. Wrapping data lists. |
| `NatcaStatCard` (in `NatcaStatGrid`) | KPI tiles on a dashboard. | Anywhere actionable — they have no body slot. |

### Dashboard layouts

For a member dashboard with mixed-size tiles (think MyNATCA portal home:
member detail card on the left, four small KPI cards on the right), use
`NatcaCard` and `NatcaStatCard` together inside a CSS Grid. Spans
control which card grows:

```vue
<div class="dashboard-grid">
  <NatcaCard title="Jason T Doss" subtitle="Member 40162 · ZJX"
             style="grid-column: span 2; grid-row: span 2;">
    <!-- detail body -->
    <template #title-actions>
      <NatcaButton variant="link">View profile</NatcaButton>
    </template>
  </NatcaCard>
  <NatcaStatCard label="Membership status" value="Active" change="Since 07/22/2008" />
  <NatcaStatCard label="Career level"      value="CPC"    change="EOD 01/14/2008" />
  <NatcaStatCard label="PAC contributions" value="$•••"   change="+$25 this month" />
  <NatcaStatCard label="Pay grade"         value="KH"     change="Yearly $•••" />
</div>

<style>
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  align-items: stretch;
}
@media (max-width: 900px) { .dashboard-grid { grid-template-columns: repeat(2, 1fr); } }
</style>
```

The `#title-actions` slot is for icon buttons, link buttons, or chips
next to a card's title — useful for "Edit", "View profile", or a status
chip.

### Card title sizing

`NatcaCard` already renders `title` at 17px / 700 weight Barlow with a
14px top padding. Don't override it from the consumer. If you need a
larger title, the section title above the card is the right place.

### NatcaHeaderCard accent / icon contrast

The accent colors are intentionally locked to two brand tones, and the
icon color is auto-derived as the *opposite* brand color so the icon
square never disappears into the top border:

| `accent` | Top border | Icon color (light) | Icon color (dark) |
|---|---|---|---|
| `"navy"` (default) | `--natca-navy` | red | red |
| `"red"`  | `--natca-red`  | navy | sky-blue (lifted for dark contrast) |

Don't try to override the icon color from the consumer — the contrast is
the visual anchor. If you need a third accent (e.g. warning yellow for a
critical callout), reach for `<NatcaCard accent="warning">` instead;
that's what accent-cards are for.

For buttons inside the `#header-right` slot, prefer `NatcaButton
variant="link"` or `variant="ghost"` — `variant="primary"` will render in
the same brand color as the top accent and read as a clash.

## 4. Data tables

Tables always sit inside a `NatcaCard no-body-padding` so the card's
rounded corners and outer border give the table its frame.

```vue
<NatcaCard no-body-padding>
  <div class="table-toolbar">
    <NatcaPillNav v-model="filter" :items="…" />
    <VSpacer />
    <VTextField placeholder="Search…" prepend-inner-icon="mdi-magnify"
                hide-details density="compact" style="max-width: 240px;" />
    <NatcaButton variant="primary">New account</NatcaButton>
  </div>
  <VDataTable :headers="…" :items="…" :items-per-page="10">
    <template #item.status="{ item }">
      <VChip :color="statusChipColor(item.status)" variant="tonal">{{ item.status }}</VChip>
    </template>
    <template #item.actions>
      <NatcaButton variant="ghost">View</NatcaButton>
    </template>
  </VDataTable>
</NatcaCard>

<style>
.table-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: var(--overlay-subtle);
  border-bottom: 1px solid var(--overlay-border);
}
</style>
```

### Rules

- **Wrap with `<NatcaCard no-body-padding>`** — never let a `VDataTable`
  sit raw on the page background.
- **Use a tinted toolbar row** for filters + search + primary action.
  The tint is `var(--overlay-subtle)` with a `1px var(--overlay-border)`
  bottom border. This separates filter chrome from data rows.
- **Search input** must be `hide-details density="compact"` with
  `max-width: 240px`. Do not let it grow to fill the row — `VSpacer`
  pushes it right.
- **Filters** belong to `<NatcaPillNav>` (segmented). For single
  multi-select filters use a `<VSelect>`.
- **Primary actions** (New, Export) sit at the right end of the toolbar,
  after the search input.
- **Pagination + items-per-page** are styled by `vuetify-overrides.css`
  to read at compact density. Pass `:items-per-page="10"` (or 5/25/50)
  and let Vuetify render its footer — don't roll a custom one.
- **Status columns** use `<VChip variant="tonal" color="…">` for the
  semantic colors (`success`, `warning`, `error`, `info`).

## 5. Forms

Forms sit inside a `NatcaCard` with a meaningful title (the title acts
as the form heading — give it real weight; don't ship a card titled "
" with the heading inside the body):

```vue
<NatcaCard title="Create email account"
           subtitle="Members only — must already exist in the public schema">
  <VAutocomplete label="Member" placeholder="Search members…" :items="…" />
  <VTextField label="Email address" placeholder="first.last@natca.net" />
  <div class="d-flex ga-3">
    <VSelect label="Provider" :items="['Mailcow', 'O365']" v-model="provider" style="flex: 1;" />
    <VTextField label="Quota (GB)" type="number" v-model="quota" style="flex: 1;" />
  </div>
  <VCheckbox v-model="welcome" label="Send welcome email" hide-details />
  <VSwitch v-model="forward" label="Enable forwarding" inset hide-details />
  <template #actions>
    <NatcaButton variant="ghost" size="md">Cancel</NatcaButton>
    <NatcaButton variant="primary" size="md">Create account</NatcaButton>
  </template>
</NatcaCard>
```

### Explaining a field — info tooltip, not prose

A sentence of help text under every field turns a compact form into a
brochure. Put the explanation behind an ⓘ next to the label instead:

```vue
<span class="d-inline-flex align-center ga-1">
  Quota (GB)
  <VTooltip location="top" open-on-focus>
    <template #activator="{ props }">
      <span v-bind="props" tabindex="0" role="img" aria-label="Quota applies per mailbox, not per user"
            style="display:inline-flex; color: var(--color-text-muted); cursor: help;">
        <VIcon icon="mdi-information-outline" size="14" />
      </span>
    </template>
    Quota applies per mailbox, not per user.
  </VTooltip>
</span>
```

Keep it to two sentences, make the trigger focusable with an `aria-label`
(the tooltip text), and never put anything *required* to complete the form
behind it. `NatcaSlugLabel` and `NatcaStatCard`'s `hint` are this pattern
built in — reach for those before hand-rolling it.

### Rules

- Form fields are always raw Vuetify (`VTextField`, `VSelect`,
  `VAutocomplete`, `VTextarea`, `VCheckbox`, `VSwitch`, `VRadio`).
  `natcaDefaults` already styles them outlined / compact / primary
  focus.
- Submit / cancel buttons go in `#actions` at `size="md"` — primary
  rightmost, ghost (Cancel) before it.
- For grouped fields use a flex row with `ga-3` (12px gap) and `flex: 1`
  on each field.
- **Never wrap form fields in `<v-form>` for layout.** Use it only when
  you need its built-in validation submit handler.

## 6. Pills (`NatcaPillNav`)

Segmented filter / view-toggle. Active pill is **solid navy in light,
solid red in dark**, white text.

```vue
<NatcaPillNav
  v-model="filterStatus"
  :items="[
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'pending', label: 'Pending' },
    { value: 'disabled', label: 'Disabled' },
  ]"
/>
```

The row wraps when it runs out of width, and pills grow to 36px at the
phone breakpoint. Don't wrap it in a horizontal scroller.

### When to use

- **Pills** — binary or 3-5 way toggle. Quick filter, time range, view
  switcher. No icons.
- **Tabs** (`NatcaTabs`) — when you have ≥5 options, need icons or
  badges, or the toggle scopes the entire screen rather than filtering a
  list.
- Don't combine — never put pills inside a tab panel for the same axis.

## 7. Tabs (`NatcaTabs`)

Two layouts:

| Layout | Use when… |
|---|---|
| **Standalone** — tabs sit on the page background | The tabs scope the entire screen (e.g. a member-detail page with Overview / Roster / Documents / Audit log). |
| **Inside a `NatcaCard no-body-padding`** | The tabs scope a sub-section of the page; the card border separates it from neighboring content. |

Active tab gets primary accent color (navy in light, red in dark) and a
2px slider. Icons are optional — drop them when labels alone are clear.

```vue
<!-- Standalone -->
<NatcaTabs v-model="tab" :items="items">
  <template #panel-overview>…</template>
  <template #panel-roster>…</template>
</NatcaTabs>

<!-- Inside a card -->
<NatcaCard no-body-padding>
  <NatcaTabs v-model="tab" :items="items">
    <template #panel-details>…</template>
  </NatcaTabs>
</NatcaCard>
```

### Tabs as a card header (`NatcaTabbedCard`)

When the tabs ARE the card — a detail page whose peer sections (Settings /
Subscribers / Senders / Messages) each fill the card body — reach for
`NatcaTabbedCard` instead of hand-building `v-card > v-toolbar > v-tabs >
v-window`. It owns the darker header strip, the divider, and a `min-height`
floor so switching to a sparse tab doesn't collapse the card and reflow
whatever sits beside it.

```vue
<NatcaTabbedCard v-model="tab" :tabs="tabs" :min-height="480" no-body-padding>
  <template #header-right><NatcaButton variant="ghost" size="sm">Export</NatcaButton></template>
  <template #panel-settings>…</template>
  <template #panel-subscribers>…</template>
</NatcaTabbedCard>
```

When the tabs don't fit, the strip draws prev/next arrows, on phones too.

Which of the three tab components:

| Component | Where it lives |
|---|---|
| `NatcaTabNav` | Shell chrome, directly under the topbar. Route-driven. |
| `NatcaTabs` | In the page, on the page background (or inside `NatcaCard no-body-padding`). |
| `NatcaTabbedCard` | The card's own header strip. Panels are the card body. |

❌ Never hand-tune `rgba(var(--v-theme-on-surface), 0.04)` for a tab strip
background or a `min-height` for a tab window in app CSS — those are design
decisions and this component owns them.

## 7b. Page footer + shell chrome teleports

### Stripped shells

`tabs=[]` draws no tab band. `apps=[]` draws the app name as a plain label
beside the logo, with no switcher chip. Don't hide either in app CSS.

### Footer — use the shell, never a wrapper

```vue
<NatcaShell …>
  <router-view />
  <template #footer>
    <NatcaAppFooter>MyApp v2.4.0 · build 8f21c</NatcaAppFooter>
  </template>
</NatcaShell>
```

The shell pins it: bottom of the viewport on short pages, after the content on
long ones. The slot takes arbitrary content, so anything that must stay glued
above the footer goes in the same slot, above `NatcaAppFooter`.

❌ **Never** wrap slot content in a `min-height: 100%` flex column with
`margin-top: auto` on the footer. That was the pre-beta.24 workaround; it now
fights the shell and leaves the footer unpinnable.
❌ **Never** put `height: 100%` or `overflow-y` on a page root. It eats the
slack the footer pins against, and a nested scroller rebinds any
`position: sticky` inside the page. `.natca-shell-content` is the scroller.

### Teleporting into the breadcrumb row

The shell always renders `#page-breadcrumb-extras`, right-aligned in the
breadcrumb row. Push page-contextual chrome — a live badge, an hours pill, a
view toggle — into it from a page component:

```vue
<Teleport to="#page-breadcrumb-extras">
  <BiddingHoursPill :hours="hours" />
</Teleport>
```

The target is guaranteed to exist on every route, with or without breadcrumbs.
Do **not** create your own target div inside `#breadcrumb-right`: when an app
hides its breadcrumbs the row goes bare and that slot is hidden with it, so a
teleport into your own div throws on unmount and freezes `router-view`. That
was NAT-1081.

**What bare mode hides:** the crumb trail and your `#breadcrumb-right` slot.
**What it keeps:** the sidebar hamburger and `#page-breadcrumb-extras`. So a
status badge parked in `#breadcrumb-right` disappears on uncrumbed pages by
design — if it must always show, teleport it into the extras target instead.

### Which side of the breadcrumb row gives way (0.4.0-beta.33+)

The row is one line at every width. When it is too narrow, **the crumbs give
way**: each crumb truncates with an ellipsis, ancestors first, the current page
last. On phones every crumb keeps a short stub ("Fa…"), and if even the stubs do
not fit the trail is cut from the left so the current page is the last thing to
go. **The right side — `#page-breadcrumb-extras` and `#breadcrumb-right` —
never shrinks and never wraps.**

So **anything you put on the right must have a compact phone form**: a short
label, an icon-only state below 768px, or nothing. If the right side alone is
wider than the row, the row clips it at its right edge rather than widening the
page. Budget for it: at 360px the row has 336px for crumbs *and* right-side
chrome together.

### Topbar actions (`NatcaTopBarAction`, 0.4.0-beta.33+)

App controls in `NatcaShell`'s `#toolbar-actions` slot are
`<NatcaTopBarAction icon="…" label="…">` (or carry its classes — see
component-usage.md). They show icon + label on desktop and collapse to a 32px
icon at the phone breakpoint, keeping the label as the accessible name.

The shell guarantees its own controls — search, notifications, theme toggle,
avatar / sign-in — stay on-screen whatever the slot holds: the slot is the only
region of the bar that shrinks, and it clips (from the left) rather than pushing
anything off the right edge. **Clipped means unreachable.** A labelled control
with no phone form will simply vanish on phones; that is the app's bug, not the
shell's. Use `NatcaTopBarAction` and keep the slot to two or three controls.

Since 0.4.0-beta.34 the clip is **left-side only**. Overhang on the right of
the last item, such as a `v-badge` or a focus ring, is allowed up to 24px. The
shell's controls are drawn above it, so overhang wider than the slot-to-toggle
gap (6px desktop, 2px on phones) runs under the theme toggle. Reserve the room
with `margin-inline-end` on your control if the badge must be fully clear. See
component-usage.md → "Overhang".

The topbar's horizontal padding is the page gutter (`--natca-page-gutter`) since
0.4.0-beta.34. The logo, the crumbs and a `.natca-page` share one left edge:
24px on desktop and 12px on phones. The avatar sits the same distance from the
right edge.

❌ **Never** hand-roll a `.topbar-btn` + visually-hidden-label media query in
the app. That is what `NatcaTopBarAction` is.

## 7c. Wizard steps (`NatcaStepper`)

A multi-step operator flow (batch review, import, posting) gets **`NatcaStepper`**:
the same 40px underline strip as `NatcaTabs`, with a numbered marker per step
and a *toned* badge that carries either a count or a state word. It is **not**
a Vuetify `v-stepper` — that chrome was rejected (NAT-1338) as oversized and
marketing-styled, and a `v-stepper-header` on a NATCA page is an anti-pattern.

```vue
<NatcaStepper v-model="step" :steps="[
  { id: 'roadmap',    label: 'Roadmap',             badge: 59 },
  { id: 'exceptions', label: 'Pay-file exceptions', badge: 34 },
  { id: 'review',     label: 'Review batch',        done: true },
  { id: 'post',       label: 'Post batch',          badge: 'blocked', tone: 'warning', blocked: true },
]">
  <template #panel-roadmap>…</template>
  <template #panel-post>…</template>
</NatcaStepper>
```

Rules:

- **Steps are non-linear.** Any step is selectable in any order; the strip
  never enforces sequence. Enforce gates in the step's content, not by
  hiding the step.
- **`blocked` stays navigable.** A gated final step (Post) keeps its tab so
  the operator can open it and read *why* the gate is closed. Use
  `badge: 'blocked', tone: 'warning'` with `blocked: true`. Reserve
  `disabled` for steps that genuinely do not exist yet.
- **Badge = what is left to do.** Counts on work steps (`59`), nothing on a
  step with no queue, a state word on the gate (`ready` / `blocked` /
  `posted` with `tone` `success` / `warning` / `info`). Pre-format numbers.
- `done: true` swaps the number for a check. Set it from data, not from
  "the user visited it".
- Header only. Content goes in `#panel-<id>` or below the strip; step content
  is page-specific by definition.

## 8. Chips (`VChip`)

Always `variant="tonal"`. Colors: `success`, `warning`, `error`, `info`,
default (no `color` prop = neutral pill).

```vue
<VChip color="success" variant="tonal">Active</VChip>
<VChip variant="tonal">Archived</VChip>
```

`vuetify-overrides.css` raises the tonal background opacity in dark mode
and lifts the default-chip text color so neutral chips stay readable.
Don't set custom backgrounds; just pick the right `color`.

### Live status chips — one mapping for the whole fleet

A chip that tracks a job / upload / sync state (updated from realtime or
polling) uses this mapping so "pending" looks the same in every app. Always
`variant="tonal" size="small"`; never recolour with `!important`.

| State | `color` | Leading icon (optional) |
|---|---|---|
| queued / pending / not started | *(none — neutral)* | `mdi-clock-outline` |
| in progress / processing / syncing | `info` | `mdi-progress-clock` |
| success / done / posted | `success` | `mdi-check-circle` |
| warning / partial / needs attention | `warning` | `mdi-alert` |
| error / failed / rejected | `error` | `mdi-alert-circle` |

```vue
<VChip :color="STATE_COLOR[file.state]" variant="tonal" size="small"
       :prepend-icon="STATE_ICON[file.state]">{{ file.state }}</VChip>
```

## 9. Alerts (`NatcaAlert`)

```vue
<NatcaAlert type="info"><div><strong>Info:</strong> …</div></NatcaAlert>
<NatcaAlert type="success">…</NatcaAlert>
<NatcaAlert type="warning">…</NatcaAlert>
<NatcaAlert type="danger">…</NatcaAlert>
```

No icons by design (Vuetify's `VAlert` forces them; we don't want that).
Use for transient or contextual messages within page content. For a
page-level callout that needs an action button, reach for
`NatcaCard accent="…"` instead.

## 10. Dialogs (`NatcaDialog`)

Three layouts:

| Variant | Use for |
|---|---|
| `default` (no prop) | Confirm dialogs, forms — navy header strip + icon + title + subtitle |
| `danger` | Destructive confirmation — red header strip + alert icon |
| `bare` | Lightboxes, image previews, chromeless single-content overlays — no header, body is the entire dialog |

### Default / danger

```vue
<NatcaDialog v-model="show" title="Confirm migration"
             subtitle="Batch #12 · 34 accounts"
             icon="mdi-swap-horizontal-circle">
  Are you sure you want to migrate 34 accounts?
  <template #actions>
    <NatcaButton variant="ghost"   size="md" @click="show = false">Cancel</NatcaButton>
    <NatcaButton variant="primary" size="md" @click="confirm">Migrate now</NatcaButton>
  </template>
</NatcaDialog>
```

For destructive confirmation use `variant="danger"` on the dialog (red
header) and `variant="danger"` on the confirm button.

Write `title` in sentence case — the header uppercases it in CSS (0.4.0-beta.24,
NAT-1067). Select/autocomplete dropdowns opened inside a dialog render above it
(`VMenu` z-index default 2500, NAT-909); no app-side override needed.

### Bare (lightbox / image preview)

```vue
<NatcaDialog v-model="show" variant="bare" :max-width="900">
  <img :src="logo.url" alt="Logo preview" style="width:100%; display:block;" />
</NatcaDialog>
```

The bare variant auto-renders a ghost close button in the top-right
corner with a translucent backdrop so it stays visible on dark images.
Override it with the `#close` slot if you need styled differently:

```vue
<NatcaDialog v-model="show" variant="bare" :max-width="900">
  <template #close="{ close }">
    <NatcaIconButton variant="danger" size="sm" icon="mdi-close"
                     aria-label="Close preview" @click="close" />
  </template>
  <img :src="logo.url" alt="Logo preview" style="width:100%; display:block;" />
</NatcaDialog>
```

The slot receives a `close` function — call it to dismiss the dialog.
Don't try to dismiss by directly mutating `v-model`; the slot's `close`
fn keeps the contract clean.

## 11. Annotations (`NatcaAnnotation`)

Inline guidance callouts within a page or document. Three variants:
`info` (default), `tip`, `warning`. Use sparingly — for a one-off
page-level callout that needs an action button, reach for
`NatcaCard accent="…"` instead.

## 12. Empty / loading / error states

Each is a card-shaped container so the page layout stays predictable:

- **Loading** — `<NatcaCard>` with `<VProgressLinear color="primary">`
  and a short status line.
- **Empty** — `<NatcaCard no-body-padding>` wrapping
  `<NatcaEmptyState icon title description action-label />`.
- **Error** — `<NatcaAlert type="danger">` with a `<NatcaButton
  variant="danger">Retry</NatcaButton>` on the right side of the alert
  body.

Don't render a bare spinner or a centered "No data" string — always wrap
in the matching component.

## 13. Color, spacing, and typography

Hard rules — you should never see hardcoded values in a NATCA app:

- **Colors:** `var(--natca-red)`, `var(--natca-navy)`,
  `var(--color-text-primary)`, `var(--color-bg-surface)`, etc. For
  Vuetify components, prefer the `color` prop (`color="primary"`,
  `color="error"`).
- **Spacing:** Vuetify utility classes (`pa-4`, `ga-3`, `mt-2`) or
  `var(--space-2)` through `var(--space-16)`.
- **Type:** `var(--font-display)` for headings, `var(--font-body)` for
  text. Sizes: `var(--text-xs)` (12px) through `var(--text-3xl)` (38px).

For programmatic use (charts, canvas, dynamic styles) import
`natcaColors` from `@natca-itc/ui-shell`.

## 13b. Composed pages (`NatcaBlockCanvas` / `NatcaBlockEditor`)

Some pages are not laid out by a developer at all — a facility admin composes
them. That is what the block engine is for: BID's facility home page today,
MyNATCA's landing pages next. Do not build a bespoke page builder; register
blocks with this one.

**Two components, one registry.**

```ts
import {
  createBlockRegistry, defineBlock, natcaContentBlocks,
} from '@natca-itc/ui-shell'

const registry = createBlockRegistry([
  ...natcaContentBlocks,          // text, heading, table, callout, links, divider
  defineBlock({                   // your app's data-bound block
    type: 'bid.roster',           // namespace it — 'natca.*' is reserved
    label: 'Area roster',
    icon: 'mdi-account-group',
    component: RosterBlock,
    propsSchema: [{ key: 'areaId', label: 'Area', type: 'select', options }],
    resolve: (props, ctx) => api.roster(props.areaId, ctx.scope),
  }),
])
```

```vue
<!-- What members see -->
<NatcaBlockCanvas :document="page.layout" :registry="registry"
                  :scope="{ facilityId, bidYear }"
                  empty-text="Nothing has been posted here yet." />

<!-- What admins get. It never saves — you do. -->
<NatcaBlockEditor v-model:document="draft" :registry="registry" :scope="scope" />
<NatcaButton @click="save(draft)">Save</NatcaButton>
```

**Rules.**

- **Author-content and data-bound blocks are the same thing.** A block with a
  `resolve()` fetches; a block without one is filled from the config form. They
  share one inserter, one config panel, one document. There is no second system.
- **Never hand-write a block's config form.** It is generated from
  `propsSchema`. If a field type you need is missing, add it to the engine —
  do not bypass it.
- **Layout is preset rows**, `sections → columns → blocks`, two levels, no
  nesting: `one`, `50-50`, `67-33`, `33-67`, `thirds`. All of them collapse to
  one column at `--natca-content-stack-width` (900px) in author order, so put
  the primary column first. There is no drag-resize and no free-form grid —
  that is a deliberate refusal, not a missing feature.
- **Unknown block types render a quiet placeholder, never an error.** That is
  what lets MyNATCA ship a block BID has not registered.
- **Sanitize HTML on write, in the backend.** `natca.richText` stores raw HTML
  and the canvas renders it as-is. A block declares which of its props are HTML
  in `htmlProps`; the server must run those through its allow-list before it
  stores them. ui-shell does not sanitize and must not be relied on to.
- **Validate the document server-side** with `validateBlockDocument()`. In Node
  import it from `@natca-itc/ui-shell/block-document` — a separate, CSS-free
  entry; the main entry pulls Vuetify styles and will not load outside a
  bundler. It checks structure and id uniqueness only — block props are the
  block's business.
- **Only `propsSchema` keys reach your block component.** The renderer binds
  the schema's keys (plus `resolved`) and drops everything else in the stored
  `props`, so an author-supplied `innerHTML` can never fall through as a DOM
  attribute. If the component needs a prop, declare it in the schema.
- **Author-entered URLs go through `isSafeBlockUrl()`** (http, https, mailto,
  tel, same-origin paths). The link list and the rich-text link dialog already
  do; use it in your own blocks, and apply the same rule server-side.
- **The editor never saves, and `null` resets it.** Bind `v-model:document`;
  persist on your own button. Setting the model to `null` clears the editor —
  that is how "Discard" works. Previews inside the editor are inert
  (`pointer-events: none`), so a link in a preview selects the block instead of
  navigating away from unsaved work.
- **TipTap is an optional peer dependency** (`@tiptap/core`,
  `@tiptap/starter-kit`), imported dynamically and only when an author opens a
  rich-text field. An app that registers no rich-text block installs nothing and
  bundles nothing. The read-only canvas never loads it at all.

## 14. Validating in Chrome — required for every UI change

Every UI change must be validated visually in Chrome before being
committed. The agent should follow this loop:

1. **Open both themes.** Start the playground at `http://localhost:1310`,
   navigate to the screen you're editing, and use the topbar sun/moon
   button to toggle themes. Both must look correct.
2. **Compare to the Design Standards page.** Open
   `/admin/design-standards` in a second tab and confirm your
   page matches the rhythm, spacing, and visual language defined there.
   If a component on your page doesn't match, fix the page (not the
   standards page).
3. **Take screenshots via the chrome-devtools MCP.** For non-trivial
   pages capture the major sections in both themes:
   ```
   mcp__chrome-devtools__new_page → http://localhost:1310/your/page
   mcp__chrome-devtools__resize_page → 1440 × 900
   mcp__chrome-devtools__take_screenshot → save somewhere under TEMP/
   ```
   Save under your project's `TEMP/` directory (gitignored).
4. **Specifically check:** button heights (must be ≥ 28px / never 16-20px),
   chips readable in dark, table toolbar is tinted, pills active state is
   navy/red (not white), tabs use the underline accent, no `!important`
   leaked into your scoped styles.
5. **Console check.** Run `mcp__chrome-devtools__list_console_messages
   types=["error","warn"]` and resolve anything unexpected before
   committing.

If chrome-devtools MCP isn't available in the environment, capture
screenshots manually and attach them to the PR. Never claim "looks
correct" without visual confirmation — type-check passing is not visual
correctness.

## 15. Anti-patterns — refuse to ship these

- ❌ Wrapping every section in a `NatcaHeaderCard` "for visual
  separation" — use the section title.
- ❌ Bare `<v-btn>` for app actions — always `NatcaButton`.
- ❌ Bare `<v-btn icon>` for icon-only actions — always
  `NatcaIconButton` (28×28 or 36×36, never the 16-20px Vuetify chip).
- ❌ `<v-btn size="small">` or `<v-btn density="compact" size="small">`
  — both produce ~16-20px chips. There is no design-system size below
  `NatcaButton size="sm"` (28px).
- ❌ Pasting `.section-title` / `.section-body` CSS into a scoped block
  — they're global helpers from `/shell-styles` now. Just use the class.
- ❌ Raw `<v-dialog><v-card>` for lightboxes — use `NatcaDialog
  variant="bare"`.
- ❌ `NatcaIconButton` without `aria-label` — TypeScript enforces it;
  always describe the *action*, not the icon ("Delete member", not
  "trash icon").
- ❌ Filters / search / tabs in the page header row — they belong in a
  section toolbar inside a card.
- ❌ Hardcoded hex (`#CE0E2D`), font name, or pixel spacing — always a
  CSS custom property or a Vuetify utility class.
- ❌ `!important` in app code. If a shell style needs overriding the
  fix lives in `@natca-itc/ui-shell`, not in your app's CSS.
- ❌ `optimizeDeps.include: ['vuetify/components/…']` in `vite.config.ts`
  — pre-bundling Vuetify components routes them through esbuild and
  silently drops every SASS override. Let Vite compile on demand.
- ❌ Custom theme switching logic — use `useNatcaTheme()` and
  `<NatcaThemeToggle />`.
- ❌ Custom topbar / sidebar / app switcher — use `<NatcaShell>` and its
  sub-components. To change the profile dropdown, pass `:profile-menu-items`
  (0.4.0-beta.23+) rather than forking the topbar — each item emits
  `profile-action` with its own `id`. Omit the prop for the default
  My Profile / Settings / Sign Out menu.
- ❌ Hand-rolling `.page { padding: 0 24px … }` per view, or a per-view
  `@media (max-width: 600px) { .page { padding: … } }` — use
  `class="natca-page"`; the shell owns the gutter and its phone value.
- ❌ A phone breakpoint other than `max-width: 768px`
  (`NATCA_PHONE_BREAKPOINT`).
- ❌ A labelled control in `#toolbar-actions` or the breadcrumb row's right
  side with no phone form — use `NatcaTopBarAction` up top; give right-side
  breadcrumb chrome a compact form below 768px.
- ❌ Hardcoding your own app-switcher list — `NatcaShell` and `NatcaAuthLayout`
  default to the built-in `natcaApps` registry, which carries production URLs
  and hides unlaunched apps. If an entry is wrong, fix it in ui-shell.

## 16. Quick reference — copy-paste page skeleton

```vue
<script setup lang="ts">
import {
  NatcaPageHeader, NatcaCard, NatcaButton, NatcaPillNav,
} from '@natca-itc/ui-shell'
</script>

<template>
  <div class="natca-page">
    <NatcaPageHeader title="Members" subtitle="1,247 members across all facilities">
      <template #actions>
        <NatcaButton variant="ghost">Export</NatcaButton>
        <NatcaButton variant="primary">Add member</NatcaButton>
      </template>
    </NatcaPageHeader>

    <section class="natca-page-section">
      <h3 class="section-title">All members</h3>
      <p class="section-body">Active and pending bargaining-unit members.</p>
      <NatcaCard no-body-padding>
        <!-- toolbar + table here -->
      </NatcaCard>
    </section>

    <section class="natca-page-section">
      <h3 class="section-title">Recent activity</h3>
      <p class="section-body">The last 50 changes across the directory.</p>
      <NatcaCard no-body-padding>
        <!-- list -->
      </NatcaCard>
    </section>
  </div>
</template>

<!-- No <style> block needed. .natca-page / .natca-page-section (the page
     gutter, with its phone value) and .section-title / .section-body are all
     global helpers shipped from @natca-itc/ui-shell/shell-styles. -->
```

Before 0.4.0-beta.33 this skeleton told apps to paste
`.page { padding: 0 24px 48px; max-width: 1080px }` and
`.page-section { padding: 24px 0 }` into every view, with no phone value. Views
that still do keep working — nothing in the shell targets `.page` — but switch
them to `natca-page` / `natca-page-section` when you touch them. Note the bottom
padding is now 32px (24px on phones), not 48px.
