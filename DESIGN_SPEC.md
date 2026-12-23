# ECHO Journeys UI design specification

**Last Updated:** 2026-12-23
**Status:** Agreed visual direction. Implementation not started by this handover.

## Purpose and references

Create a consistent ECHO application with departmental workspaces. Operations is the existing product. Sales is a future workspace with its own navigation and workflow layouts, sharing the same interaction and visual foundations.

Approved visual references:

- Desktop: [ECHO_Desktop_Prototype.html](design/prototypes/ECHO_Desktop_Prototype.html), saved file ID `libfile_70949cc9d89c8191859bfbff1b6f7d6c`.
- Mobile: [ECHO_Mobile_Prototype.html](design/prototypes/ECHO_Mobile_Prototype.html), saved file ID `libfile_f6c8e2ee66748191ad04b483c7b26442`.
- Palette source: https://www.echojourneys.com/, rendered styles inspected 2026-12-23.

The user approved both visual directions. Later decisions override older prototype details: **no ECHO logo for now; Operations is the current workspace name; future workspaces must fit the shell.** The desktop prototype still contains an illustrative logo and Trip Management header. Do not reproduce them.

The prototypes demonstrate layout and browser-local sample interactions. They are not production components, data contracts, permission definitions, or complete forms. Preserve existing application behavior when those references simplify it.

## Shared shell and workspaces

- Header: Operations workspace identity/selector and account access. No logo, fabricated notifications, or global search.
- Desktop: persistent left sidebar for the current workspace. Group existing destinations as Overview/Trips/Calendar, Companies/Schools/Team, and Templates.
- Personal work: My Trips and My Trip Sheets. Use My Sheets only where mobile space requires. Account replaces the visible Profile label while retaining its route and functionality.
- Administrators must retain an obvious, keyboard-accessible way to switch between administrative Operations and My Work. Retain the existing server-authorized switch action and preference semantics.
- My Work is a personal view within Operations, not a separate department or permission tier. Facilitators/Experts get their permitted personal navigation without Admin controls.
- Mobile personal work: compact header and bottom navigation for My Trips, My Sheets, Account. Mobile Admin navigation uses a drawer rather than an overflowing row of buttons.
- The workspace selector can expose the currently available Operations workspace. Do not add a fake Sales destination or build a workspace authorization system. A static Operations label is acceptable until another workspace exists; retain a separate functional Admin/My Work switch.
- Keep a small workspace navigation definition that can accept another workspace later. Do not add workspace tables, routes, new role concepts, or department records now.
- Shared entities such as schools should remain shared records. Future workspace views can present them differently; this phase changes neither ownership nor data architecture.

## Visual foundations

| Token | Value | Use |
|---|---|---|
| Primary | `#0D4D4A` | Main action, active navigation, links |
| Supporting teal | `#286269` | Supporting accents |
| Canvas | `#FAF8F4` | App background |
| Sand | `#F4EFE7` | Restrained secondary surface |
| Surface | `#FFFFFF` | Forms, rows and cards |
| Main text | `#2E2E2E` | Body content |
| Brand accent | `#E8602C` | Occasional emphasis, not default small text on white |
| Rust | `#912F13` | Optional brand emphasis, not required for this phase |

Define semantic border, muted text, success, warning and danger tokens as needed. Validate actual foreground/background pairs. Brand accent, staffing status and personal assignment are distinct meanings. Do not overwrite existing user-selected Trip calendar colours.

- Typeface target: Inter, one family, regular/medium/semibold. The repository currently uses Geist. Prefer an existing available font; do not introduce a blocking network font dependency. If Inter is unavailable, retain the existing readable sans fallback and report it.
- Body and form inputs: 16px. Frequent labels and task-critical dates/statuses: at least 14px. Small secondary metadata may be 12–13px. Prototypes have some smaller labels; improve them rather than copying blindly.
- Headings: approximately 28px desktop/26px mobile for pages, 20px for sections, 16px for activity titles. Allow wrapping and browser zoom.
- Spacing: 4/8/12/16/24/32px rhythm. Mobile horizontal gutters 16–20px. Avoid nested full-page cards that consume usable width.
- Radius: 6–8px controls, 8–12px content surfaces. Subtle borders; shadows primarily for overlays.
- One consistent stroke icon style. Reuse existing icons or small accessible SVGs. Do not install a new design system for this slice.
- One prominent primary action per section. Secondary actions outlined or quiet. Destructive actions separated and explicitly labelled.
- All touch controls should offer at least 44×44px target areas. Input text at least 16px. Visible keyboard focus, sufficient contrast, reduced-motion support and safe-area padding.

## Desktop Trip detail

1. Breadcrumb to Trips.
2. Compact trip header using existing Trip title, school/company context, destination, dates, counts and state. Do not replace all Trip titles with school names: Private Trips and missing school relations must remain understandable.
3. Trip actions: Edit Trip and manual Notify Assigned Users remain discoverable. Calendar/PDF actions can move into a clearly labelled overflow menu.
4. Record-local tabs: Trip Sheets, Trip Details, Notification History. Tabs retain all current information, notification feedback and useful deep-link behaviour.
5. Trip Sheets section: count, day count and derived staffing summary; Add Trip Sheet primary action. Search activities/assigned users and an optional day filter operate on existing loaded data.
6. Chronological day groups; time, wrapping activity title, assigned people, Edit, overflow menu. View/Duplicate/Delete stack vertically with reliable popover positioning and keyboard dismissal.
7. Preserve existing selection, bulk assignment, template creation, notification history and edit/duplicate flows. Do not replace bulk assignment with the prototype's selection-only toolbar.

Duplicate must use the existing prefilled creation route with `tripId` and `duplicateFrom`. Retain Duplicate on the sheet page. Do not silently insert a copy on click or replace the complete production form with the prototype modal.

## Mobile personal trip itinerary

- Compact trip title/context, dates, group counts, and expandable additional details/contacts. Keep counts and terminology derived from real values.
- Highlight the user's next applicable assignment when one exists. Use existing date/time conventions and ongoing/upcoming logic. Handle no assignments, all past, undated, missing times and overnight sessions. Do not label the first historical session as Next.
- Full itinerary and Assigned to Me scope controls. Own assignment counts derive from authenticated-user assignments. Preserve the existing parent itinerary visibility policy; do not grant access to another user's sheet instructions or bodies.
- Full itinerary metadata may include other sessions only where current authorization already permits. Unassigned-to-user activities must not gain private detail links by copying the prototype's View Activity button.
- Date shortcuts adapt to actual trip/session length. Do not hard-code four days or fabricate empty-day messages.
- Single-column day groups with readable time ranges, full wrapping activity names and explicit Assigned to You labels. Colour alone is insufficient.
- Open Trip Sheet uses the existing execution detail page and authorization. Preserve Markdown, transportation, module cards and membership-based card visibility; do not replace actual instructions with placeholder dialogs.
- My Trips and My Trip Sheets entry pages receive the shared shell. Modest presentation changes needed for navigation consistency are allowed; broad list redesign is later work.
- Account retains sign-out and working private calendar subscription controls. Do not rotate or replace subscription URLs as part of styling.
- Show loading/pending, errors, empty states and success feedback using existing action conventions. Bottom navigation must not cover content or focus targets.

## Responsive implementation

Use content-driven breakpoints, approximately 1024px for full sidebar and 768px for desktop content layouts. At intermediate widths use an accessible navigation drawer and wrapping controls. Desktop-style tables must not force full-page horizontal scrolling on phones. Test 360px, 390px, 768px, 1024px and 1440px plus desktop zoom at 200%. Desktop mockups are references, not fixed dimensions.

Avoid nested main landmarks and duplicate navigation from current page-local AdminNav instances. Establish the shared shell using current layout boundaries, including personal routes outside `/dashboard`. Scope new styles so untouched forms/calendar/login do not unexpectedly inherit new sizing or broken positioning.

## Scope and non-goals

First implementation slice: shared navigation/shell, desktop Admin Trip detail, mobile personal Trip itinerary, and required entry/account shell integration. Other Operations pages retain their existing bodies within the consistent shell.

No Sales implementation, schema migration, permission redesign, route renaming, task restoration, offline mode, notification automation, broad dependency upgrades or unrelated optimization. Production has not been inspected or changed by this design work.

## Acceptance and rollout

Use the checks and manual scenarios in [CODEX_UI_HANDOVER.md](CODEX_UI_HANDOVER.md). Complete one cohesive implementation pass, then fix observed defects or unmet requirements. Do not start open-ended cleanup. User reviews a local build and Vercel preview through the existing GitHub workflow before production release. Preview deployments may still point to production services; verify environment isolation before mutation tests.
