# OpenInnovation design system

## Direction

A daylight fjord field station: room to build, a fixed record to review.
The name and U-valley logo remain. The previous dark nautical-chart treatment
is replaced with daylight photography, neutral work surfaces and quiet controls.
The landscape is the expressive moment; operational screens are for getting work
done. Never place ornamental charts, waves or landscape images behind forms.

The public landing page and sign-in use a split composition: product language
on calm ground, an original generated fjord photograph alongside a real-text
explanation of the live-work/official-submission distinction. The landscape is
illustrative, not evidence of an event venue.

Participant, organizer, organization, judging and community screens share one
fluid application shell. They retain routes, permissions, server commands and
immutable submission behavior. Page links make long forms and operations
reachable without hiding essential controls behind tabs or collapsed panels.

## Color

| Token | Value | Use |
|---|---|---|
| ink | `#202724` | Primary text, footer |
| muted | `#58625d` | Secondary text, captions, placeholders |
| ground | `#f6f7f5` | Daylight page background |
| ground-2 | `#edf0ec` | Quiet secondary surfaces |
| panel | `#ffffff` | Inputs and purposeful panels |
| line | `#dce1db` | Non-interactive dividers |
| line-strong | `#bbc5bc` | Panel and secondary button edges |
| field-border | `#839087` | Distinguishable input boundaries |
| accent | `#275e50` | Primary actions, links, selected navigation |
| accent-hover | `#194739` | Interactive hover |
| accent-soft | `#e4eee7` | Selection and positive-state surface |
| beacon | `#b54932` | Official submissions only |
| beacon-soft | `#faf0e9` | Official receipt surface |
| danger | `#992d39` | Destructive actions and errors |
| danger-soft | `#fcf0f1` | Error background |
| warning | `#79500d` | Incomplete or divergent state |
| warning-soft | `#faf3e3` | Warning background |
| on-dark | `#f3f5f0` | Inverse text and logo contour |
| on-dark-muted | `#c1cfc7` | Secondary footer text |
| logo sounding | `#f0ad8e` | Small marker within the green logo |

This is intentionally a light application for daytime work, not an incomplete
automatic dark theme. Color is never the sole carrier of state. All statuses
have readable text; focus uses a three-pixel accent outline.

## Typography

Schibsted Grotesk, self-hosted under the SIL OFL, is the sole interface family.
Body 15px/1.6; secondary copy 14px; metadata 12–13px; form inputs 16px.
Headings use 18, 20, 24, 26, 32, 40, 44, 56, 64 and 68px as appropriate.
Fluid display text is 40–68px, weight 400, line-height 1.06, tracking -0.035em.
App titles are 32–44px/1.2, weight 500. No negative tracking on small text.
Use weights 400 and 500; 600 only for the wordmark and meaningful emphasis.
No italic UI text. Numeric figures use tabular numbers.

System monospace (`ui-monospace`, SFMono-Regular, Consolas, monospace) is only
for receipts, hashes and account IDs, not decorative labels.

## Space, shape and layout

- Four-pixel rhythm; two-pixel optical adjustments within controls are allowed.
- Page spacing 24–64px, section separation 40px, group separation 24px,
  related controls 8–12px. A 1280px public composition and 1600px app shell.
- Desktop event sidebar 248px; 224px below 1100px. Below 800px it becomes
  wrapping navigation above the content, never a clipped horizontal carousel.
- Controls 8px radius, badges 4px, inset landscape panel 12px, large panels 16px.
  Circular shapes are reserved for the submission marker and active indicator.
- Touch controls are at least 44px tall. Form labels, not just checkbox squares,
  are clickable. Use native buttons, links, inputs and disclosure elements.
- One neutral shadow (`0 8px 24px rgb(32 39 36 / 0.06)`) separates the
  submission explanation from the landscape. Operational UI needs no shadows.
- Border-separated lists for events, projects, people, assignments and history.
  Panels are reserved for distinct tasks: event facts, empty states, review,
  upload and immutable receipts. Do not box every section.
- Dashboard projects get the larger column; registrations and pending team
  actions share the narrower column. Everything stacks in reading order.

## Interaction and accessibility

Use one easing curve, `cubic-bezier(0.22, 1, 0.36, 1)`, and 160ms color/border
transitions. No autonomous animation. Reduced motion disables smooth scrolling
and button transitions while preserving visible hover, focus and state changes.

Mobile main navigation has a labelled trigger, expanded state, controlled
region, Escape-to-close with focus return, and closes after link activation.
Page anchors remain visible, keyboard-operable and wrap on small screens.
Error and success feedback retain alert/status semantics. Loading, empty,
permission-denied, archived and closed-window states must remain actionable.

## Brand generation

`npm run brand` builds the retained logo geometry in the new palette and creates
all favicon/app sizes, light/dark wordmarks, Open Graph/Twitter 1200x630,
GitHub 1280x640, square 1080x1080 and story 1080x1920 assets.
Each aspect ratio has its own composition, not a crop of embedded text.
Text is outlined from the bundled font for deterministic output.

`public/brand/fjord-landscape.webp` is the optimized source photograph, generated
for this redesign. The application uses Next Image with explicit sizes and
reserved image space; no third-party image host, client animation or UI text
baked into the photograph.

The deployed read-only demo, role tour, technical-audience copy and open-source
guide remain available. Feature tabs use native keyboard patterns and wrap
on small screens. Their real product screenshots are regenerated with
`npm run screenshots` after interface changes, never substituted with mock data
that implies unsupported functionality. Tour navigation is a neutral strip;
its read-only status remains explicit.

## Design workflow

Unslop by Damir Sokolovsky (@heydamir), CC BY 4.0, is installed under
`.github/skills/unslop`, from upstream commit
`8091f22aaf303843caf45528541f746b4767e3de`. Apply its spacing, color, icon,
copy, typography, layout, detail, visual and motion passes in order.
The new direction is intentional, not drift back toward the prior chart theme.
Impeccable audits measurable accessibility, performance, theming, responsive
behavior and implementation integrity after the redesign.
