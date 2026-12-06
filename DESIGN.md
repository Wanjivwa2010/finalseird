# Sentinel Design & Architecture Specification (`DESIGN.md`)

**Status:** Phase B Specification — Awaiting Approval before Phase C Implementation  
**Scope Covered:** Full visual redesign across Sentinel + Offline PWA & Clinic Cache + Multilingual Support (English, Bemba, Nyanja, Tonga, Lozi) + Family & Under-5 Profiles, Reminders & Prescription Vault + Official Outbreak Field Reporting, Multi-District Comparison & SitRep PDF Export + Facility Admin Verification Portal & Partner Pharmacy/Telehealth Listings.

---

## 1. Visual Theme & Atmosphere

Sentinel blends **Apple Health's calm, human-centered clarity** with **clinical public-health rigor**. Instead of dense software chrome or decorative SaaS gradients, the interface behaves like a clean personal health journal and clinical dispatch desk:

- **Light Clinical Canvas:** Warm-free neutral alabaster page background (`#F8FAFC` / Slate-tinted pure neutral `#F7F8F9`) paired with crisp white elevated cards (`#FFFFFF`) and dark charcoal ink (`#0F172A`) so symptom guidance, vitals, and hospital maps read effortlessly outdoors on mobile phones or inside clinics.
- **Role-Separated Clarity:**
  - **Individual & Family Care (`/`, `/doctor`, `/services`, `/hospitals`, `/remedies`, `/media`):** Rounded, approachable Apple Health-inspired vitals cards, clear safety flags, and low-clutter triage flows with Google AdSense & verified partner listings cleanly labeled.
  - **Health Officials, NGOs & Researchers (`/simulate`, `/map`, `/history`, Field Reporting & SitRep):** High-density analytical panels, tabular metrics, multi-district SEIRD comparisons, and export-ready briefings using the same cohesive token scale.
- **All-Tier Motion Philosophy (`L1 + L2 + L3`):** Instant tactile `L1` button/hover feedback, `L2` sticky header & smooth scroll reveals, and `L3` Apple Health-style pinned workflow story + subtle pointer-tracked tilt/spotlight on showcase tiles—all running strictly on GPU-composited `transform`/`opacity` at 60fps with full `prefers-reduced-motion` fallbacks.

---

## 2. Color Palette & Roles (60-30-10 Rule & WCAG AA+)

Single cool-neutral surface family (`slate/neutral`), high-contrast ink, and **one functional clinical emerald accent** (plus strict semantic status tokens only for medical alerts).

```css
:root {
  /* 60% Primary Page Canvas */
  --bg: #F6F8F7;
  --bg-rgb: 246, 248, 247;

  /* 30% Elevated Surfaces & Subtle Containers */
  --surface: #FFFFFF;
  --surface-rgb: 255, 255, 255;
  --surface-muted: #EEF2F0;
  --surface-muted-rgb: 238, 242, 240;
  --surface-dark: #0B1310;
  --surface-dark-rgb: 11, 19, 16;

  /* High-Contrast Ink Scale (WCAG AAA on --surface / --bg) */
  --text: #0F1714;
  --text-rgb: 15, 23, 20;
  --text-muted: #4A5852;
  --text-muted-rgb: 74, 88, 82;
  --text-subtle: #66756F;
  --text-subtle-rgb: 102, 117, 111;
  --text-inverse: #F8FAF9;
  --text-inverse-rgb: 248, 250, 249;

  /* Hairline Borders */
  --border: #DCE3DF;
  --border-rgb: 220, 227, 223;
  --border-strong: #C2CDC7;
  --border-strong-rgb: 194, 205, 199;

  /* 10% Single Intentional Accent — Clinical Emerald */
  --accent: #047857;
  --accent-rgb: 4, 120, 87;
  --accent-hover: #065F46;
  --accent-active: #064E3B;
  --accent-soft: #ECFDF5;
  --accent-soft-rgb: 236, 253, 245;

  /* Clinical Semantic Status (Strict Medical Meaning Only) */
  --danger: #B91C1C;
  --danger-rgb: 185, 28, 28;
  --danger-soft: #FEF2F2;
  --warning: #B45309;
  --warning-rgb: 180, 83, 9;
  --warning-soft: #FFFBEB;
  --success: #047857;
  --success-rgb: 4, 120, 87;
  --info: #0F766E;
  --info-rgb: 15, 118, 110;
}
```

### Contrast Verification
- `--text` (`#0F1714`) on `--surface` (`#FFFFFF`): **17.9:1** (WCAG AAA)
- `--text` (`#0F1714`) on `--bg` (`#F6F8F7`): **16.7:1** (WCAG AAA)
- `--text-muted` (`#4A5852`) on `--surface` (`#FFFFFF`): **7.1:1** (WCAG AAA)
- `--text-inverse` (`#F8FAF9`) on `--accent` (`#047857`): **5.3:1** (WCAG AA+ for normal text, AAA for bold UI labels)

---

## 3. Typography Rules

- **Google Fonts Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');
```

- **Font Families:**
  - `--font-display`: `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` (Crisp geometric sans-serif for section headers, hero headlines, and vitals figures)
  - `--font-body`: `'DM Sans', system-ui, -apple-system, sans-serif` (High-legibility clinical body copy and form labels)
  - `--font-mono`: `'IBM Plex Mono', ui-monospace, monospace` (Timestamps, blood pressure numbers, R₀ coefficients, facility coordinates)

- **Banned Generic Fonts:** `Inter`, `Roboto`, `Arial`, `Helvetica Neue`, `Open Sans`, `Poppins`, `Space Grotesk`, `Comic Sans`, and decorative scripts.

- **Modular Type Scale (`16px` Root Base):**
  - **Hero Title:** `clamp(2.25rem, 4vw, 3.25rem)` (`36px–52px`), weight `700`, `line-height: 1.12`, `letter-spacing: -0.025em`
  - **Page Title (`h1`):** `clamp(1.75rem, 2.5vw, 2.25rem)` (`28px–36px`), weight `700`, `line-height: 1.18`, `letter-spacing: -0.02em`
  - **Section Heading (`h2`):** `1.375rem` (`22px`), weight `700`, `line-height: 1.28`, `letter-spacing: -0.015em`
  - **Card Title (`h3`):** `1.0625rem` (`17px`), weight `600`, `line-height: 1.35`
  - **Body Copy:** `1rem` (`16px`), weight `400`, `line-height: 1.55`, constrained to `max-width: 65ch`
  - **Compact UI / Table Copy:** `0.875rem` (`14px`), weight `400–500`, `line-height: 1.5`
  - **Clinical Telemetry & Badges:** `0.75rem` (`12px`), `font-variant-numeric: tabular-nums`

---

## 4. Component Stylings (All Interactive States)

### A. Buttons (`.btn-primary`, `.btn-secondary`, `.btn-danger`)
Minimum height `44px` on touch devices, crisp `10px` radius (`0.625rem`), zero pill shapes on rectangular actions.

```css
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 10px 18px;
  border-radius: 10px;
  font-family: var(--font-body);
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text-inverse);
  background-color: var(--accent);
  border: 1px solid var(--accent);
  transition: background-color 160ms cubic-bezier(0.16, 1, 0.3, 1),
              transform 120ms cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 160ms ease;
}
.btn-primary:hover:not(:disabled) {
  background-color: var(--accent-hover);
  box-shadow: 0 2px 6px rgba(var(--accent-rgb), 0.18);
}
.btn-primary:active:not(:disabled) {
  background-color: var(--accent-active);
  transform: scale(0.98);
}
.btn-primary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.btn-primary:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 10px 16px;
  border-radius: 10px;
  font-family: var(--font-body);
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--text);
  background-color: var(--surface);
  border: 1px solid var(--border-strong);
  transition: background-color 160ms ease, border-color 160ms ease, transform 120ms ease;
}
.btn-secondary:hover:not(:disabled) {
  background-color: var(--surface-muted);
  border-color: rgba(var(--text-rgb), 0.25);
}
.btn-secondary:active:not(:disabled) {
  background-color: var(--border);
  transform: scale(0.98);
}
.btn-secondary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.btn-secondary:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
```

### B. Cards (`.health-card` & `.showcase-card`)
Apple Health-inspired clean cards (`16px` radius) with hairline borders rather than heavy shadows.

```css
.health-card {
  background-color: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 24px;
  box-shadow: var(--shadow-xs);
  transition: border-color 200ms ease, box-shadow 220ms cubic-bezier(0.16, 1, 0.3, 1), transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
}
.health-card[data-interactive="true"]:hover {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
}
.health-card[data-interactive="true"]:active {
  transform: translateY(0) scale(0.992);
}
.health-card:focus-within {
  border-color: rgba(var(--accent-rgb), 0.45);
}
```

### C. Badges (`.status-badge`)
Reserved strictly for live status indicators, clinical urgency tags, offline cache status, and numeric counters (`rounded-full` allowed exclusively on compact badges/dots).

```css
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 9999px;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.2;
  background-color: var(--surface-muted);
  color: var(--text);
  border: 1px solid var(--border);
}
.status-badge--accent {
  background-color: var(--accent-soft);
  color: var(--accent-hover);
  border-color: rgba(var(--accent-rgb), 0.25);
}
.status-badge--danger {
  background-color: var(--danger-soft);
  color: var(--danger);
  border-color: rgba(var(--danger-rgb), 0.25);
}
```

### D. Navigation (`.nav-shell` & `.nav-link`)
Sticky header (`height: 64px`) transitioning seamlessly from clean surface to subtle translucent frosted glass only once scrolled (`scrollY > 12`).

```css
.nav-shell {
  position: sticky;
  top: 0;
  z-index: 40;
  height: 64px;
  background-color: rgba(var(--surface-rgb), 0.94);
  border-bottom: 1px solid var(--border);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: background-color 200ms ease, box-shadow 200ms ease;
}
.nav-shell[data-scrolled="true"] {
  background-color: rgba(var(--surface-rgb), 0.88);
  box-shadow: var(--shadow-xs);
}
.nav-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-muted);
  transition: color 150ms ease, background-color 150ms ease;
}
.nav-link:hover {
  color: var(--text);
  background-color: var(--surface-muted);
}
.nav-link[aria-current="page"] {
  color: var(--accent-hover);
  background-color: var(--accent-soft);
  font-weight: 600;
}
.nav-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
```

---

## 5. Layout Principles & Feature Architecture

- **12-Column Responsive Grid:** `max-width: 1280px` (`80rem`) centered container with `16px` mobile gutter, `24px` tablet gutter, and `24px–32px` desktop column gap.
- **4px / 8px Spacing Rhythm:** All padding, margins, and vertical section rhythms use `4, 8, 12, 16, 24, 32, 48, 64px`.
- **Three Memorable Focal Points (Phase C Implementation):**
  1. **Focal Point 1 — Hero Hook (Asymmetric Apple Health Summary Split):** Left 7 columns feature direct health action ("Clear personal triage, 2,843 Zambian clinics, and offline care"), language selector (`EN / Bemba / Nyanja / Tonga / Lozi`), and instant PWA offline status; Right 5 columns present an interactive live **Family Vitals & Clinical Readiness Snapshot** card showing real BP classification, next immunization/medication reminder, and local clinic lookup.
  2. **Focal Point 2 — First-Scroll Hook (Pinned L3 Clinical Journey Story):** A smooth pinned scroll timeline walking through the 3 real Sentinel workflows as you scroll: *(1) Symptom Triage & Local Chatbot → (2) Family Vault, ORS & Herb Safety → (3) Nearest Verified Clinic & Emergency Dispatch*, updating a single live preview panel alongside scroll progress.
  3. **Focal Point 3 — Asymmetric Interactive Bento Showcase Grid:** Varied column spans (`col-span-7` + `col-span-5`, `col-span-4` + `col-span-8`—never three identical boxes) with subtle L3 pointer spotlight/tilt highlighting:
     - **Offline PWA & Multilingual Engine** (Install prompt, cached 2,843 facilities, Bemba/Nyanja/Tonga/Lozi switcher)
     - **Family & Under-5 Health Vault** (Switchable member profiles, Under-5 weight-for-age & EPI schedule, browser/SMS reminders, prescription/lab photo vault)
     - **Official Epidemiology & SitRep Suite** (Role-gated to Health Officials/NGOs/Researchers: District outbreak incident reporting form, multi-district SEIRD comparison chart, one-click SitRep PDF/CSV export)
     - **Hospital Verification & Partner Care Directory** (Claim/verify facility hours & 24/7 status + clearly labeled verified pharmacy/telehealth listings alongside Google AdSense)
- **Micro-Interaction Detail:** Shared spring-animated tab indicator + gentle tactile numeric roll (`tabular-nums`) and subtle pointer-driven radial highlight (`rgba(var(--accent-rgb), 0.06)`) inside interactive showcase cards.

---

## 6. Depth & Elevation

Static structure uses **1px hairline borders**, reserving shadows strictly for elevated interactive elements, sticky bars, and popovers:

```css
:root {
  --shadow-xs: 0 1px 2px rgba(var(--text-rgb), 0.04);
  --shadow-sm: 0 4px 12px rgba(var(--text-rgb), 0.06), 0 1px 3px rgba(var(--text-rgb), 0.04);
  --shadow-popover: 0 12px 28px rgba(var(--text-rgb), 0.10), 0 2px 6px rgba(var(--text-rgb), 0.05);
}
```

- **Level 0 (Canvas):** `--bg` (`#F6F8F7`), no shadow.
- **Level 1 (Card / Container):** `--surface` (`#FFFFFF`) + `1px solid var(--border)` + `--shadow-xs`.
- **Level 2 (Hover / Active Card):** `--surface` + `1px solid var(--border-strong)` + `--shadow-sm`.
- **Level 3 (Sticky Header, Dropdowns, Drawers, Modals):** `--shadow-popover` + `1px solid var(--border-strong)`.

---

## 7. Animation & Interaction (`L1 + L2 + L3`)

- **Motion Curves & Timings:**
  - `--ease-out-expo`: `cubic-bezier(0.16, 1, 0.3, 1)` (primary curve for entrances, drawers, and scroll reveals)
  - `--ease-tactile`: `cubic-bezier(0.2, 0.8, 0.2, 1)` (`120ms–160ms` button press & hover states)
  - **Staggered Reveal Cadence:** `50ms` stagger per sibling item (max 5 items staggered, capping total delay under `250ms` so UI never feels sluggish).
- **L1 (Refined Static):** Crisp color/border shifts, `scale(0.98)` press feedback, accessible `2px` focus rings.
- **L2 (Fluid Interactive):** `IntersectionObserver` / Framer `whileInView` upward fade (`opacity: 0 -> 1`, `translateY(12px -> 0)` over `320ms`), sticky header elevation swap on scroll, shared `layoutId` tab indicators.
- **L3 (Cinematic Scroll-Story & Showcase Tilt):**
  - Pinned 3-step scroll walkthrough on the landing page (`position: sticky` viewport panel + scroll-linked active step).
  - Subtle `±2.5deg` 3D tilt + `6%` emerald radial spotlight tracking pointer coordinates on showcase bento cards (disabled automatically on coarse/touch pointers).
- **Performance & Accessibility Rules:**
  - Animate **only** `transform`, `opacity`, and `background-color`/`border-color`—never `width`, `height`, `top`, `left`, or `box-shadow` keyframes.
  - Mandatory fallback:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## 8. Do's and Don'ts (Anti-Slop Guardrails)

1. **DON'T** use purple/indigo/cyan mesh gradients, dark-mode glowing orbs, or `shadow-purple-500/50` drop shadows anywhere.
2. **DO** enforce the 60-30-10 split (`--bg` canvas, `--surface` cards, single `--accent` `#047857` strictly for primary CTAs, active tabs, and focus outlines).
3. **DON'T** force features into identical 3-column icon-top bento grids; vary grid spans and use clean `divide-y` lists for vitals, records, and facilities.
4. **DO** maintain `1px` structural hairline borders and avoid nested card-inside-a-card boxes (`divide-y` inside one container instead).
5. **DON'T** insert decorative uppercase eyebrow pills (`✨ NEXT-GEN HEALTHCARE`) above headings or gratuitous emojis in navigation, headings, or buttons.
6. **DO** keep copy direct, clinical, and free of LLM clichés (*empower, elevate, unleash, revolutionize, seamless, holistic, cutting-edge*).
7. **DON'T** place translucent `backdrop-blur` glass cards over flat static backgrounds—reserve backdrop blur strictly for the sticky header and modal overlays.
8. **DO** constrain narrative paragraphs to `max-w-prose` (`65ch`), apply `tabular-nums` to all metrics/BP/R₀ values/timestamps, and ensure every image uses real bundled or verified public-health media with source attribution.
9. **DON'T** gate patient e-health tools behind subscriptions or expose SEIRD predictive tools/field reporting to non-official individual accounts.
10. **DO** keep Google AdSense and sponsored partner pharmacy cards visually distinct and unobtrusive on individual views without disrupting triage or emergency actions.

---

## 9. Responsive Behavior & Multi-Orientation Support

- **Breakpoints:**
  - **Mobile (`< 600px`):** Single-column flow, `16px` horizontal padding, collapsible mobile menu + bottom-friendly quick actions, scrollable tab strips (`no-scrollbar`), `100dvh` safe chat/map containers.
  - **Tablet (`600px – 1023px`):** 2-column grid for vitals + trend chart and hospital directory + map split; pinned L3 scroll-story degrades gracefully to a clean stacked interactive stepper.
  - **Desktop (`>= 1024px`):** Full 12-column grid (`max-w-[1280px]`), sticky side-by-side forms + live charts, persistent pinned L3 scroll-story, and Leaflet `ResizeObserver` invalidation.
- **Short Mobile Landscape (`@media (orientation: landscape) and (max-height: 540px)`):** Compact `48px` header, bounded map (`230px`) and chat (`calc(100dvh - 5.5rem)`) viewports, and `viewport-fit=cover` safe-area insets.
- **Minimum Touch Target Rule:** Every button, tab, link, checkbox row, and icon action enforces at least `44px × 44px` hit area (`min-h-[44px] min-w-[44px]`).
