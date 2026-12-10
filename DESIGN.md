---
name: OpenInnovation
description: A fjord chart for running innovation events. Live work is the moving water surface; the official submission is the fixed red sounding judges review.
colors:
  water-950: "#061a25"
  water-900: "#0a2230"
  water-800: "#103447"
  water-700: "#17506a"
  ink: "#0a2230"
  glacier: "#5cc3c0"
  glacier-soft: "#86d8d5"
  foam: "#e9f4f3"
  white: "#ffffff"
  ground: "#eef3f2"
  ground-2: "#e1eae9"
  panel: "#f8fbfa"
  line: "#c6d6d7"
  line-strong: "#9fb6b9"
  field-border: "#6d8c93"
  muted: "#455e69"
  link: "#0b6470"
  link-hover: "#08454e"
  on-dark: "#c7dde0"
  on-dark-soft: "#9fbcc3"
  beacon: "#c4412b"
  beacon-text: "#a8341c"
  beacon-bright: "#e8664a"
  danger: "#7c1d4a"
  danger-wash: "#f9eef3"
  green-ink: "#0d5a4a"
  green-wash: "#d8efe9"
  amber-ink: "#6f4708"
  amber-wash: "#fbefd2"
  badge-ink: "#2c4a56"
  badge-wash: "#dde8e8"
typography:
  display:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(40px, 5.4vw, 72px)"
    fontWeight: 780
    lineHeight: 1
    letterSpacing: "-0.028em"
  headline:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(32px, 3.8vw, 50px)"
    fontWeight: 750
    lineHeight: 1.15
    letterSpacing: "-0.032em"
  title:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(22px, 2vw, 28px)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.022em"
  subtitle:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 680
    lineHeight: 1.15
    letterSpacing: "-0.012em"
  body:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  lead:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 650
    lineHeight: 1.6
  caption:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.6
  badge:
    fontFamily: "Schibsted Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 650
    lineHeight: 1.5
  chart-numeral:
    fontFamily: "Spectral, Georgia, Times New Roman, serif"
    fontSize: "44px"
    fontWeight: 400
    lineHeight: 1.1
    fontFeature: "\"tnum\""
  chart-label:
    fontFamily: "Spectral, Georgia, Times New Roman, serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.2
rounded:
  badge: "2px"
  control: "3px"
  panel: "4px"
  circle: "50%"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  field: "20px"
  lg: "24px"
  xl: "32px"
  section: "46px"
  page-top: "52px"
components:
  button-primary:
    backgroundColor: "{colors.water-900}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "11px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.water-700}"
    textColor: "{colors.white}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.water-900}"
    rounded: "{rounded.control}"
    padding: "11px 20px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.ground-2}"
    textColor: "{colors.water-900}"
  button-on-dark:
    backgroundColor: "{colors.glacier}"
    textColor: "{colors.water-950}"
    rounded: "{rounded.control}"
    padding: "11px 20px"
    height: "44px"
  button-on-dark-hover:
    backgroundColor: "{colors.glacier-soft}"
    textColor: "{colors.water-950}"
  button-compact:
    padding: "8px 14px"
    height: "38px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "44px"
  badge:
    backgroundColor: "{colors.badge-wash}"
    textColor: "{colors.badge-ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.badge}"
    padding: "3px 9px"
  badge-green:
    backgroundColor: "{colors.green-wash}"
    textColor: "{colors.green-ink}"
  badge-amber:
    backgroundColor: "{colors.amber-wash}"
    textColor: "{colors.amber-ink}"
  panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "24px"
  alert-error:
    backgroundColor: "{colors.danger-wash}"
    textColor: "{colors.danger}"
    rounded: "{rounded.panel}"
    padding: "16px 20px"
  receipt-plate:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "0"
    padding: "32px"
  app-header:
    backgroundColor: "{colors.water-900}"
    textColor: "{colors.white}"
    height: "64px"
  app-footer:
    backgroundColor: "{colors.water-950}"
    textColor: "{colors.on-dark-soft}"
---

# Design System: OpenInnovation

## Overview

**Creative North Star: "The Fjord Chart"**

OpenInnovation is drawn as a nautical chart of a glacial fjord with Norwegian coastal-route grammar: isobath contour lines, harbour markers, ferry-timetable rows, chart-plate corner ticks. The product's one rule becomes the one metaphor. Live work is the moving water surface; the official submission is a fixed plumb-line sounding that judges review. The signature is the glacial U-valley cross-section with nested depth contours and exactly one red sounding dot. It appears as the logo mark, the landing and sign-in chart, the empty-state ground and the social cards.

The surface strategy is deep water for chrome, pale ground for work. The header, hero and footer are fjord ink (#0a2230 / #061a25); every working page sits on a pale glacial ground (#eef3f2). The hero meets the ground at a wave edge. Inside the ground, structure comes from 1px rules, whitespace and type weight, not from stacked cards. The tone is calm, precise and unhurried: a chart you can read under deadline pressure. The pilot status is honest, so nothing is ornamented to imply scale.

Beacon red is rare on purpose. Its meaning is "this is the fixed, official record"; the red sounding dot on the dark water is the reference image for it.

**Key Characteristics:**
- Dark fjord chrome (header, hero, footer) over pale glacial work ground; wave edge between them.
- One typeface family for everything (Schibsted Grotesk); Spectral Italic 400 only as chart-margin annotation and big numerals.
- Flat: no `box-shadow` and no `backdrop-filter` anywhere in the stylesheet. Depth is tonal (ink, ground, panel, ground-2) plus 1px lines.
- Square-ish geometry: 2px/3px/4px radii; circles only for route markers, dots and avatars.
- Event navigation is a vertical "route line" with harbour-dot stops.
- Empty states are faint isobath contours fading upward, never dashed boxes.

## Colors

A cold, desaturated teal-ink palette with one hot signal. Water carries chrome, glacier teal carries action and affordance on dark, pale ground carries the work, and beacon red marks the fixed record.

### Primary
- **Fjord Ink** (#0a2230, `--water-900`, also `--ink`): header, primary button fill, body text, avatar fill, hero ground, theme color (`#0a2230` in viewport and manifest), logo tile in exported assets. In the in-app brand mark the tile is Deep Fjord Blue (#103447) so it lifts off the header.
- **Abyss** (#061a25, `--water-950`): footer ground, text on glacier fills, text selection ink.
- **Deep Fjord Blue** (#103447, `--water-800`): in-app logo tile only. **Tarn Blue** (#17506a, `--water-700`): primary button hover, checkbox accent.

### Secondary
- **Glacier Teal** (#5cc3c0, `--glacier`): the accent on dark water: primary actions inside the header and hero, current-page underline in the global nav, focus ring on dark surfaces, skip link, chart contours and wave, selection background, avatar initial. Never used for text on the pale ground. **Glacier Soft** (#86d8d5): hover for glacier buttons.
- **Foam** (#e9f4f3): chart labels, plumb line and logo plumb line.

### Tertiary
- **Beacon Red** (#c4412b, `--beacon`): fills and rules on pale ground (receipt corner ticks, route markers). **Beacon Bright** (#e8664a, `--beacon-bright`): on dark water (the sounding dot in the chart and logo) and the 8px unread dot. **Beacon Text** (#a8341c, `--beacon-text`): the only red allowed as text on pale ground (award placement numerals).
- **Wine** (#7c1d4a, `--danger`): errors and destructive zones. Deliberately a plum-wine, not a red, so error is never confused with the official record.

### Neutral
- **Glacial Ground** (#eef3f2, `--ground`): page background, wave-edge fill. **Meltwater Sidebar** (#e1eae9, `--ground-2`): event sidebar, table header, hover fill for secondary buttons, disabled inputs. **Snowfield Panel** (#f8fbfa, `--panel`): the one lighter-than-ground layer: panels, alerts, empty states, row hover, receipt plate.
- **Hairline** (#c6d6d7, `--line`): row and section rules, panel borders. **Strong Hairline** (#9fb6b9, `--line-strong`): route line, nav dividers, wave-hair strokes; decorative only (about 1.9:1 on ground). **Field Edge** (#6d8c93, `--field-border`): input and secondary-button outline (about 3.6:1 on white).
- **Slate Muted** (#455e69, `--muted`): secondary text (about 6.1:1 on ground). **Tarn Link** (#0b6470, `--link`; hover #08454e): links and the 3px focus ring on pale ground.
- **On-dark** (#c7dde0) and **On-dark Soft** (#9fbcc3): body copy and footer on water. Global nav links on the header use #bcd3d8.
- **Status washes** (used by badges and alerts): green ink #0d5a4a on #d8efe9, amber ink #6f4708 on #fbefd2, neutral badge #2c4a56 on #dde8e8, error wine on #f9eef3.

### Named Rules
**The Sounding Rule.** Beacon red means one thing: the fixed, official record. It appears in tiny doses: the sounding dot, receipt corner ticks, the final lifecycle harbour. Never use it for warnings, errors, calls to action, decoration or "brand colour".

**As-built note (not precedent).** The build also uses beacon for the sidebar's current-stop marker and the mobile current-tab underline, the unread-notification dot, and award placement numerals. These stretch the Sounding Rule (navigation position, inbox state, published results) and are recorded as built, not as licence for further red.

**The Water and Ground Rule.** Dark water is chrome and hero; pale ground is work. Dark panels do not appear inside working pages, except the sign-in chart panel. Text on ground is Fjord Ink, Slate Muted or Tarn Link; glacier teal is never text on ground.

**The Wine-Is-Not-Red Rule.** Errors, destructive zones and required-field failures use Wine (#7c1d4a). If it could be mistaken for beacon, it is wrong.

## Typography

**Display / Headline / Body Font:** Schibsted Grotesk, variable 400-800, self-hosted (`--font-grotesk`), with "Segoe UI", system-ui, sans-serif fallback.
**Chart Font:** Spectral Italic, weight 400 only, self-hosted (`--font-spectral`, exposed as `--font-chart`), with Georgia, "Times New Roman", serif fallback.
**Mono:** system `ui-monospace, SFMono-Regular, Consolas, monospace` at 13px, used only for literal identifiers (receipt ID, SHA-256 hash).

**Character:** A compressed, confident grotesk for everything you act on; an italic serif that reads like handwriting on a survey sheet for the things you measure. Headings are heavy (680-780) with tight negative tracking and balanced wrapping; body is regular 400 at 1.6.

### Hierarchy
- **Display** (780, clamp(40px, 5.4vw, 72px), line-height 1, -0.028em, max 13ch): landing hero h1 only; mobile clamp(40px, 11.5vw, 60px).
- **Headline** (750, clamp(32px, 3.8vw, 50px), 1.15, -0.032em): page h1.
- **Title** (700, clamp(22px, 2vw, 28px), 1.15, -0.022em): section h2. Contextual steps: 20px (sidebar title, facts panel), 22px (person row), 23px (project row), clamp(21px, 1.8vw, 24px) (lifecycle), clamp(22px, 2vw, 26px) (event-row title).
- **Subtitle** (680, 18px, 1.15, -0.012em): h3.
- **Body** (400, 16px, 1.6, max-width 72ch): paragraphs and reading text (`.reading` is 72ch). Lead paragraphs under page headings are 17px muted at 62ch; hero lede clamp(17px, 1.5vw, 20px) at 46ch; sign-in lede 18px.
- **Label** (650, 14px): form field labels, nav links (400), summary toggles (650). Buttons 15px/650. Table headers 13px/650 (12px on mobile). Badges 12px/650. Small and definition terms 13px muted. Sentence case everywhere; the only text-transform is `capitalize` on timeline labels.
- **Chart numeral and label** (Spectral Italic 400): operations-summary numbers 44px (36px mobile, tabular numerals); award placement 64px (52px mobile, beacon text); chart labels 24px, chart note 18px, depth figures 16px (mobile 29px / 22px / 19px, enlarged so SVG text stays legible when the chart scales down); event-date caption 16px; timeline label 20px; sidebar note 15px.

### Named Rules
**The Italic-Is-Chart Rule.** Spectral Italic 400 annotates the chart and states the numbers. Never bold, never faux-bold, never for headings that carry action, never for body paragraphs. (As built it also sets the sidebar's two-sentence note and the timeline label; recorded, not precedent.)

**The No-Eyebrow Rule.** No kicker lines above headings, no numbered sections, no uppercase tracked labels, no gradient text. A heading starts the block.

**The Honest-Mono Rule.** Monospace appears only where the content is literally an identifier or hash. It is never a styling choice.

## Layout

A two-zone shell: a full-width dark header, then either a single column (max 1280px) or an event workspace grid of a 260px sidebar plus fluid content (grid `260px minmax(0, 1fr)`, container max 1600px). The landing page is full-bleed and aligns content to a `--gutter` (`max(24px, calc((100% - 1280px) / 2))`). Content padding is `52px clamp(24px, 4vw, 64px) 80px`. Forms cap at 800px; compact forms at 600px; search at 580px.

Structure over decoration. Sections divide on a 1px rule (`--line`) with 46px top margin and 34px padding; list rows are `border-bottom: 1px solid --line` with 16-32px vertical padding, and linked rows (events, projects, assignments) hover to Snowfield Panel. On the landing page a hairline wave (48x8px, `--line-strong`) replaces the section rule. The spacing rhythm in use is 8, 12, 16, 20, 24, 32, 46, 52px; there is no spacing custom-property scale in the code, so those are observed values.

Landing structure: dark hero (2 columns, 1.05fr copy / 0.95fr chart, gap clamp(32px, 5vw, 88px)) -> 24px wave edge in ground colour -> three-stop "lifecycle" route (three equal columns on a 1px line with 15px harbour circles; the last is beacon) -> feature route -> event rows -> open-source band -> footer. The feature route is a two-column grid (`minmax(240px, 330px) minmax(0, 1fr)`; 210-250px under 1050px): heading, lead and a vertical tablist that reuses the event-sidebar route grammar (1px line, 11px harbour dots, the selected dot fills Fjord Ink; only the "Official submission" stop's dot is beacon, filled when selected) beside one chart plate (14px padding, ink corner ticks, a 1px `--line` border around a real product screenshot) and its caption (h3, body, a Spectral Italic note naming who sees that view, e.g. "Judge view."). Screens are generated by `npm run screenshots`. Event rows read like a ferry timetable: `1fr 230px`, 30px gap, 30px vertical padding, a Spectral Italic caption ("Submission closes"), then date and "View event". The open-source band is full-bleed Fjord Ink with a 24px ground-coloured wave edge flipped at its top: heading, MIT statement and glacier/secondary buttons beside a three-stop vertical route (glacier harbour markers, the last filled) of how to get the code, run it locally and deploy.

### Responsive (breakpoints 1050px and 720px)
- **≤1050px:** sidebar narrows to 220px; header wraps and nav gap tightens to 14px; content padding 36px 28px 64px; overview, review and sign-in layouts collapse to one column; hero gap 28px.
- **≤720px:** header drops to 60px with a "Menu" button (aria-expanded, secondary-on-dark style) that reveals the nav as a stacked list; the app grid becomes a block; the event sidebar becomes a horizontal tab strip (hides back link, status badge and sidebar note; stops and route line are removed; current tab = 2px beacon bottom border; 18px gap; horizontal scroll with a 32px sticky fade into `--ground-2` at the right edge so the last tab is never hidden). Content padding 32px 20px 56px. Hero collapses to one column (36px gap, 32px 20px 104px). Lifecycle becomes a vertical route (36px gap, 40px left padding, vertical 1px line). Event rows, challenge rows and form grids go to one column. Operations summary becomes a 3-column grid (36px numerals, 12px labels). Table cells shrink to `12px 9px`. Chart captions are enlarged (29/22/19px). Plates and review forms pad 22px; media grid goes single column; footer stacks.
- Tables sit in an overflow-x scroll wrapper. Minimum width 320px.

## Elevation & Depth

Flat by design. The stylesheet contains no `box-shadow` and no `backdrop-filter`. Depth is expressed as tonal layering and rules: Glacial Ground is the base, Snowfield Panel (#f8fbfa) sits one step above it, Meltwater Sidebar (#e1eae9) one step below, and Fjord Ink is the deep end. A 1px line carries all separation. The only "relief" in the product is drawn: contour lines, the halo ring around the sounding dot, and the 8px hanging wave under the header.

### Named Rules
**The Flat Water Rule.** Surfaces never gain a shadow, glow or blur, at rest or on hover. Hover changes colour (link colour, Snowfield fill, button fill) and nothing else.

**Motion as built.** Buttons transition `background` and `border-color` over 0.15s ease-out. The hero chart's wave drifts one wave period (58px) every 9s, linear, infinite, only under `prefers-reduced-motion: no-preference`. `scroll-behavior: smooth` on the root. Under `prefers-reduced-motion: reduce`, smooth scrolling and button transitions are turned off. There are no entrance animations, no page transitions, no parallax.

**Focus.** Visible focus is a 3px solid ring in Tarn Link (#0b6470) with 3px offset; on dark surfaces (header, hero, sign-in panel, footer, skip link) the ring is Glacier Teal. Inputs use a 1px offset and a link-coloured border.

## Shapes

Quiet, survey-sheet geometry. Radii are small: 2px for badges, 3px for buttons, inputs, media and form errors, 4px for panels, alerts, empty states, filters and the sign-in chart panel. Circles are reserved for route markers (11px sidebar stops, 15px lifecycle harbours), the 8px unread dot, the 48px avatar and the sounding dot. Submission and receipt plates are square (radius 0) with 2px x 16px corner ticks at all four corners, drawn as background gradients: Fjord Ink ticks for the working submission panel, Beacon ticks on the official receipt (border `--line-strong`), like a chart-plate graticule. The chart frame is 3px-radius, 1px glacier at 35% opacity, with a 28px graticule tick border.

Borders are 1px everywhere. Side-stripe accent borders do not exist; the one directional accent is the 2px bottom border under the current nav item or tab.

## Components

### Buttons
- **Shape:** Gently squared (3px radius), min height 44px (compact 38px), padding 11px 20px (compact 8px 14px), 15px/650 text.
- **Primary:** Fjord Ink fill, white text, 1px Fjord Ink border. Hover: Tarn Blue (#17506a) fill and border over 0.15s.
- **Secondary:** transparent, Fjord Ink text, Field Edge (#6d8c93) border. Hover: Meltwater fill, Tarn Blue border.
- **On dark (header and hero):** Glacier Teal fill, Abyss text; hover Glacier Soft. Secondary-on-dark is transparent with a #5a8794 (header) or #6d97a3 (hero) border and white-ish text, hovering to a white 8% fill.
- **Text button:** link-coloured, underlined (3px offset), 14px, padding 8px 4px. Disabled: 55% opacity, `not-allowed`.

### Inputs / Fields
- **Style:** White fill, 1px Field Edge border, 3px radius, min height 44px, padding 10px 12px, 16px/400 text (labels above at 14px/650, 6px gap, 20px below). Placeholder #587079. Checkboxes 18px with Tarn Blue accent. Two-column form grids use a 20px gap and collapse at 720px.
- **Focus:** 3px link outline with 1px offset plus link-coloured border.
- **Error / Disabled:** form errors are Wine on #f9eef3 with a #e3b4ad border (3px radius); disabled fields fill with Meltwater.

### Badges
- 12px/650, 3px 9px padding, 2px radius, sentence case. Neutral (#2c4a56 on #dde8e8), green (#0d5a4a on #d8efe9) for ready, recruiting, official version; amber (#6f4708 on #fbefd2) for pending quorum. A badge is a status word, never beacon red.

### Alerts and Panels
- Panels (alerts, facts, filters, questions, review form, empty state) are single-level: Snowfield fill, 1px `--line` border (alerts `--line-strong`), 4px radius, 16-26px padding (empty state 40px 24px). Alert variants: error (Wine on #f9eef3, #d8b4c6 border), success (#0d5a4a on #e3f1ee, #a9d3ca), warning (#6f4708 on #fbefd2, #e2c987). Panels do not nest.

### Navigation
- **Global header:** 64px Fjord Ink bar, wordmark (17px/700, -0.02em, white) beside the 34px brand mark. Links 14px, #bcd3d8, white on hover; current page gets a 2px Glacier Teal underline. An 8px hanging hairline wave sits under the header on working pages and is hidden on the landing page. The sign-in action is a compact glacier button; sign-out is a text button. Inbox shows an 8px beacon-bright dot when unread.
- **Event route line (sidebar):** back link, event title (20px), status badge, then a vertical route: 1px #9fb6b9 line with 11px harbour dots at each stop; the current stop's dot fills beacon and its label goes 750 weight in Fjord Ink; hover underlines in Glacier Teal 2px. Ends with a Spectral Italic note explaining workspace versus submission. Mobile: horizontal tab strip (see Layout).
- **Footer:** Abyss ground with a glacier 35% hairline wave on top, 13px on-dark text.

### Tables and Rows
- Table headers fill Meltwater, 13px/650; cells pad 14px 16px with a 1px bottom rule; no zebra and no outer border. List, notification and audit rows are plain rules.

### Empty State (isobath ground)
- Panel fill with a 1px line border, centred copy (title, 58ch muted text, optional secondary button), and six nested U-contour strokes (#9fb6b9 at 35% to 85% opacity) anchored bottom-centre and masked to fade out toward the top. "An unsounded stretch of water."

### The Fjord Chart (signature)
- SVG 560x470 on Fjord Ink: 3px-radius glacier frame at 35%, graticule ticks every 28px, eight U contours (from outer rock at 10% opacity to the 3px water-line contour at 90% to inner depths at 26-50%), five Spectral Italic depth figures, a glacier wave that drifts inside a clip, a Foam plumb line with six cross-ticks, and one Beacon Bright sounding dot (r 11) inside a 50%-opacity halo ring (r 24). Labels: "Live work" at the surface; "Official submission" and "what judges review" under the dot. Text has a 9px Fjord Ink halo (paint-order stroke) so it stays legible over contours. Appears in the landing hero and the sign-in panel.

### Brand Mark and Assets
- 96x96 tile (rx 22): U-valley in glacier (5px stroke, with a second inner contour at 55%), Foam plumb line, red sounding dot. Below 48px it simplifies (one wall at 7.5px stroke, 3.5px plumb, r 8 dot) so it reads at favicon and header sizes; the header uses 34px (simplified). Assets are generated from code by `scripts/generate-brand-assets.mjs` (`npm run brand`) with text outlined from the self-hosted fonts: mark, light and dark lockups, `icon.svg`, favicon (16/32/48), Apple icon (180), PWA icons (192, 512, 512 maskable at 0.72 scale), Open Graph and Twitter cards (1200x630), GitHub social preview (1280x640). Social cards: Fjord Ink ground, 78px/800 white two-line headline "Hackathons / with receipts." over a 27px/500 Mist line "Live work moves. Submissions don't.", the chart on the right. Manifest background #eef3f2, theme #0a2230.

## Do's and Don'ts

### Do:
- **Do** keep chrome on dark water (Fjord Ink #0a2230, Abyss #061a25) and all work on pale ground (#eef3f2); join them with the wave edge.
- **Do** use Beacon Red only to mark the fixed, official record; keep it to dots, ticks and one numeral.
- **Do** separate content with 1px `--line` rules, whitespace and weight. Use Snowfield (#f8fbfa) panels sparingly and never inside each other.
- **Do** keep a 44px minimum control height (38px compact), 3px radius, visible 3px focus ring.
- **Do** use Spectral Italic 400 for chart annotation and large numerals only, and enlarge chart text on small screens.
- **Do** draw empty states as faint isobath contours fading upward.
- **Do** respect `prefers-reduced-motion`; the only ambient motion is the chart's wave.
- **Do** keep labels sentence case and headings tight (-0.012em to -0.032em).

### Don't:
- **Don't** use eyebrows or kickers, section numbers, uppercase tracked labels, or gradient text.
- **Don't** use glassmorphism, blur, glow or any `box-shadow`.
- **Don't** use side-stripe borders thicker than 1px. The one directional accent is the 2px current-page underline.
- **Don't** build icon-card grids, hero-metric templates (big number, small label, gradient accent) or nested cards.
- **Don't** use monospace as costume; it is for receipt IDs and hashes only.
- **Don't** use the reflex fonts (Inter, Roboto, Fraunces, Geist, Plus Jakarta Sans, Space Grotesk) or any second sans.
- **Don't** use Beacon Red for errors, warnings, buttons, links, badges or decoration; errors are Wine (#7c1d4a).
- **Don't** use dashed boxes for empty states. (The single dashed container in the build is the file-upload area, a drop affordance, not a precedent.)
- **Don't** set Spectral Italic bold, or use it for body copy or action headings.
