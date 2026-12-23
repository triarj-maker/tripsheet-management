# Codex handover: Operations UI, first implementation slice

**Prepared:** 2026-12-23
**Status:** Ready for implementation in VS Code. No application implementation performed by this handover.

Paste the prompt below into Codex in the existing local repository. Both approved HTML prototypes are available in `design/prototypes/`. Open them as visual references. Read [DESIGN_SPEC.md](DESIGN_SPEC.md) for the complete agreed design.

## Implementation prompt

Implement the first UI slice described in DESIGN_SPEC.md. This is a live Next.js/Supabase application. Preserve working behaviour and keep scope bounded. The approved desktop and mobile prototypes guide appearance, not data mutations or access policy.

### 1. Establish a safe baseline

Read AGENTS.md, PROJECT_CONTEXT.md, README.md, DESIGN_SPEC.md and relevant source. Consult DATABASE.md only where existing data semantics need clarification; do not change the database.

Run `git status --short` and inspect existing diffs before editing. At handover, the checkout already contained uncommitted task-removal, trip-sheet-menu, test and context changes. Treat these as user-owned work. Do not revert, reset, stash, commit, relocate or overwrite them without instruction. Do not reapply earlier stashed hardening work. Record baseline check failures separately from failures introduced here.

Work on a dedicated UI branch when the current branch can safely be carried forward. Creating a branch does not isolate existing dirty changes. If they overlap, preserve them and clearly describe the combined review boundary; never silently claim the diff contains only your work. Do not duplicate a dirty checkout into a clean worktree without carrying the authorized baseline correctly.

### 2. Implement this bounded slice

- Shared ECHO visual tokens and small reusable shell/navigation components.
- No logo. Header identifies Operations; future workspace selection is accommodated without fake Sales links or a new permission model.
- Desktop sidebar, mobile Admin drawer, personal My Trips/My Sheets/Account bottom navigation.
- Preserve the functional, Admin-only switch to personal My Work and back. Existing view values/cookies/routes remain unchanged internally.
- Desktop Admin Trip detail follows the compact header, record tabs, chronological sheet rows and restrained actions from the reference.
- Mobile personal Trip itinerary follows the compact summary, next personal assignment, Full Itinerary/Assigned to Me scopes, adaptive day shortcuts and explicit assignment labels.
- Integrate the shell on My Trips, My Trip Sheets and Account, with only necessary compatibility changes elsewhere. Other page bodies are later work.
- Preserve all existing create/edit/duplicate/delete, selection/bulk assignment, notification history, PDF/calendar links, template/card behaviour and feedback.
- Duplicate in each sheet row must remain visible and open the existing prefilled creation form. Keep the existing sheet-page Duplicate entry too.

### 3. Important reference differences

The desktop HTML contains a logo and older Trip Management heading. Omit the logo and use Operations. Its bulk selection is a visual placeholder; production bulk assignment must remain functional. The mobile HTML includes sample dates/counts and a simplified sheet dialog. Use real data and existing full detail routes, not those mock behaviours. Do not expose other users' private sheet content through View Activity. Retain app date/time semantics, null and overnight handling. Do not impose a new same-day-only validation rule from the desktop mock form.

DESIGN_SPEC.md specifies more readable small text and touch sizes than parts of the mockups. Follow the specification where these conflict. Preserve current Trip titles with suitable school/company context instead of unconditionally replacing titles with school names.

### 4. Relevant source map

| Concern | Current entry points |
|---|---|
| Styles/root layout | `app/globals.css`, `app/layout.tsx` |
| Dashboard wrapper/nav | `app/dashboard/layout.tsx`, `app/dashboard/AdminNav.tsx` |
| View preference and authorization | `app/components/InterfaceViewSwitcher.tsx`, `app/interface-view-actions.ts`, `lib/interface-view.ts`, `lib/roles.ts`, `app/dashboard/lib.ts` |
| Admin trip detail | `app/dashboard/trips/[id]/page.tsx`, `TripHeader.tsx`, `GroupedTripSheets.tsx`, `trip-detail-presentation.ts` in that directory |
| Row actions and bulk assignment | `app/dashboard/trips/[id]/TripSheetActionsMenu.tsx`, `BulkTripSheetAssignmentForm.tsx`, `bulk-assignment-submit.ts` |
| Existing duplicate entry | `app/dashboard/trip-sheets/new/page.tsx`, `TripSheetForm.tsx`, `app/dashboard/trip-sheets/DuplicateTripSheetButton.tsx` |
| Personal trip itinerary | `app/trips/[id]/page.tsx` |
| Personal entries | `app/my-trips/page.tsx`, `app/my-trip-sheets/page.tsx`, `app/components/AssignedTripsCards.tsx`, `app/components/AssignedTripCards.tsx`, `app/lib/assigned-trips.ts` |
| Execution detail | `app/my-trip-sheets/[id]/page.tsx`, `app/trip-sheets/[id]/page.tsx`, `TripSheetDetailPageContent.tsx` in that directory |
| Account/calendar subscription | `app/dashboard/page.tsx`, `app/components/CopyCalendarLinkButton.tsx`; trace actual subscription handler before touching its UI |

Verify callers and layouts rather than assuming every page has the same wrapper. The existing dashboard layout already renders a main; personal routes also render their own wrappers. Avoid duplicated sidebars, competing headers or nested main elements. Preserve native popover top-layer behaviour; put vertical layout inside the popover instead of forcing display on closed popover containers.

### 5. Non-negotiable boundaries

No schema changes, SQL execution, RLS/grant changes, new authentication/permissions, route/column renames, Sales features, task restoration, offline promises, new automated emails or broad refactors. Do not change calendar month/week separation or staged weekly assignment saves. Personal assignment scoping and independent Admin/Facilitator/Expert permissions remain server-enforced. Navigation state is never authorization.

Do not install dependencies or change lockfiles merely to match the mockups. Reuse current Next/Tailwind patterns and small local components. Avoid blanket global restyling that breaks unrelated forms, popovers, PDFs or calendar layouts. Use theme tokens within the intended shell and explicit component styles.

Do not commit, push, deploy or send real emails. Do not mutate production to test the UI. A local dev server or Vercel preview may use production Supabase: establish a development data target before any write. Never print environment secrets. If an isolated backend is unavailable, use read-only browser checks and mocked tests; report mutation verification as pending.

### 6. Validation

Run baseline and final checks appropriate to the changed surface. Existing direct test commands (not npm scripts):

```bash
npx tsc --noEmit
npm run lint
node tests/interface-view.mjs
node tests/multi-role-permissions.mjs
node tests/trip-detail-presentation.mjs
node tests/trip-sheet-operations.mjs
npm run build
```

Run additional existing tests only when their area changes or a failure indicates related risk. Inspect source-based assertions before modifying them. Update obsolete markup expectations while keeping assertions on actual permissions, links and behavioural contracts. Do not weaken tests to accept a regression or add tests that merely mirror classes. Add meaningful coverage for new personal-assignment selection logic if that logic is introduced.

Required browser scenarios:

| Area | Verify |
|---|---|
| Responsive | 360/390px phones, 768px tablet, 1024/1440px desktop, 200% desktop zoom; no full-page overflow, obscured controls or clipped menus |
| Navigation | Admin sidebar/drawer; personal bottom nav; switch both directions; deep-link navigation and browser back; Account accessible |
| Permissions | Active Admin, Admin with personal assignments, Facilitator/Expert; no permission elevation via selector/cookie; another user's private sheet still denied |
| Admin Trip | Header/tabs; details/history retained; search/day filtering/empty state; day grouping; selection and real bulk assignment preserved |
| Duplicate | First/middle/final row menus show View/Duplicate/Delete vertically; Duplicate prefills the correct source and parent; saving only occurs through the existing form |
| Personal itinerary | Own count/filter, next assignment, all-past/no-next case, missing dates/times, long title, overnight session, actual number of days; non-owned content stays protected |
| Overlays/accessibility | Keyboard focus, Escape/focus return, labelled icon buttons, touch targets, screen-reader state, reduced motion, safe-area content clearance |
| Existing features | Calendar link still copies the existing private URL; sign-out; PDF/calendar links; notification form/history and pending/error feedback remain available |
| Adjacent pages | Overview, Trips list, Calendar, Team, Templates, Companies, Schools, login/recovery render without broken wrappers or controls |

Write scenarios (saving a duplicate, assignment changes or notification sends) require an isolated test target. Inspecting a dialog or form is not proof of a successful save. Do not send notifications to real recipients. Report browser verification as pending if browser access is unavailable; passing TypeScript/source tests is not visual evidence.

### 7. Stop and hand back one reviewable result

Complete one cohesive pass and fix observed failures. Do not start another general cleanup or optimization cycle. Stop before commit/push/deploy and return:

- Changed files and concrete resulting behaviour.
- Baseline/user-owned changes distinguished from your additions.
- Checks run with results; browser scenarios verified and those pending.
- Desktop/mobile screenshots or local preview instructions.
- Any important differences from the prototypes and why.
- Remaining production rollout steps and risks.

After user review, rollout follows the existing GitHub/Vercel process. A preview and production deployment each need explicit user direction. Keep this feature IN PROGRESS; do not declare FEATURE COMPLETE/RELEASED or rewrite core context files unless the user invokes those lifecycle stages or explicitly requests documentation changes.

## Handover preparation evidence

This handover adds two Markdown files and reference HTML copies in `design/prototypes/`. Existing dirty application/context/test files were not edited. Relevant source and documentation were inspected; no tests, application writes, schema changes or deployments were performed. The source map is an entry-point guide, not a completed code review or production audit.
