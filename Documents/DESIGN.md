# Magic Approvals — Design System

> **Design intent:** Calm institutional clarity with a little digital fluidity. The interface should feel like a beautifully organized case file—not a finance dashboard, not a generic AI product, and not a glassmorphism showcase.

## 1. Product personality

Magic Approvals is:
- **Clear:** users understand what is requested, what is missing, and who must act next.
- **Trustworthy:** decisions, source evidence, and status are explicit.
- **Quietly premium:** thoughtful typography, spacing, and motion; no gratuitous decoration.
- **Fluid:** transitions and gradients add a sense of continuity without competing with content.
- **Human:** names, roles, comments, and decisions remain visible and understandable.

It is not:
- A neon cyberpunk interface.
- A wall of glowing cards.
- A generic analytics template with arbitrary charts.
- An “AI-first” interface filled with magic sparkles and vague AI labels.
- A clone of Ramp, Linear, or any other product.

## 2. Core visual concept

### “A clear thread through complexity”

Use a light, warm-neutral workspace as the default. Let a subtle, cool atmospheric gradient live behind the application shell. The approval itself should read like a well-structured dossier: a strong title, a readable document, clearly grouped requirements, and a legible route of decisions.

Liquid glass is reserved for selected floating or layered elements:
- Sidebar / organization switcher
- Compact process-flow container
- Floating action controls
- Dialogs, popovers, and command surfaces

Dense information surfaces—tables, requirement lists, document text, and activity feeds—should use solid backgrounds for legibility.

## 3. Color system

Use CSS variables/design tokens. These values are starting points; maintain contrast and consistency.

### Light theme

| Token | Value | Use |
|---|---|---|
| `--canvas` | `#F5F7FA` | App background |
| `--surface` | `#FFFFFF` | Main cards and content surfaces |
| `--surface-subtle` | `#F8FAFC` | Secondary panels |
| `--surface-glass` | `rgba(255,255,255,0.72)` | Select glass layers |
| `--ink` | `#17212B` | Primary text |
| `--ink-secondary` | `#526170` | Secondary text |
| `--ink-muted` | `#7C8996` | Metadata and hints |
| `--line` | `#E4EAF0` | Borders and dividers |
| `--line-strong` | `#D5DEE7` | Emphasized borders |
| `--brand` | `#3457D5` | Primary actions and active navigation |
| `--brand-strong` | `#2646B8` | Hover/pressed brand |
| `--brand-soft` | `#EAF0FF` | Soft brand surfaces |
| `--aqua` | `#62C9C2` | Gradient accent only |
| `--violet` | `#9A8CF2` | Gradient accent only |
| `--success` | `#16845B` | Approved / complete |
| `--success-soft` | `#E8F6EF` | Success background |
| `--warning` | `#A96812` | Needs attention |
| `--warning-soft` | `#FFF4E3` | Warning background |
| `--danger` | `#C3444D` | Rejected / destructive |
| `--danger-soft` | `#FCECEE` | Danger background |
| `--info` | `#3567A8` | Informational |
| `--info-soft` | `#EAF2FC` | Informational background |

### Dark theme (optional in iteration 1)

If implemented, do not simply invert the light theme. Use:
- Canvas: `#0D131B`
- Surface: `#141D28`
- Raised surface: `#1B2734`
- Primary text: `#EDF3F8`
- Secondary text: `#AAB7C4`
- Border: `#293746`
- Brand: `#8EA7FF`

Maintain the same semantic status colors, adjusted for dark backgrounds and contrast.

### Gradient language

Use gradients as ambient atmosphere, not as a default card fill.

Preferred:
- A large, low-opacity radial wash behind the main shell: cool blue → muted violet → pale aqua.
- A subtle animated gradient in the landing-page hero illustration.
- A restrained highlight along a glass edge or selected active element.

Example direction (not mandatory exact implementation):

```css
background:
  radial-gradient(60rem 40rem at 8% 0%, rgba(98, 201, 194, .12), transparent 60%),
  radial-gradient(52rem 38rem at 92% 4%, rgba(154, 140, 242, .12), transparent 58%),
  var(--canvas);
```

Never place animated gradients behind long paragraphs or document text.

## 4. Typography

Use a modern, highly legible sans-serif. Preferred stack:
- `Inter` or `Geist` if already available in the project.
- System fallback: `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.

Use a restrained type scale:
- Display / landing hero: 48–60px desktop, 38–44px mobile; tight but readable line-height.
- Page title: 28–34px.
- Section title: 17–20px, semibold.
- Card title: 14–16px, semibold.
- Body: 14–16px, line-height 1.5–1.65.
- Metadata: 12–13px.
- Numeric KPI: 26–32px, medium/semibold.

Rules:
- Use sentence case, not all caps, for section headings.
- Use tabular numerals for money, IDs, and metrics.
- Avoid tiny text for important data.
- Do not use more than two font families.
- Avoid excessive bolding; hierarchy should come from size, spacing, and placement.

## 5. Layout and spacing

Use a consistent 4px base spacing system:
`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80`.

Suggested desktop shell:
- Sidebar: 232–256px expanded; 68–76px collapsed.
- Main content max width: 1440px or a sensible responsive equivalent.
- Main horizontal padding: 28–36px.
- Right context rail: 280–340px.
- Column gap: 20–24px.
- Card radius: 14–18px.
- Small control radius: 8–10px.
- Pill radius: 999px.

The approval detail should prioritize the source document and structured information. The right rail is contextual, not the main event. Keep the approval process visible near the top of the right rail.

Avoid:
- Huge empty hero spacing inside operational pages.
- Every element inside a separate card.
- Overly rounded “everything”.
- Inconsistent horizontal alignment.
- Tables that become unreadable on mobile.

## 6. Surface, border, and shadow language

### Solid surfaces
Use white or near-white surfaces for:
- Document preview
- Requirements
- Tables
- Activity feed
- Forms
- Dense content

### Glass surfaces
Use sparingly for:
- Sidebar or floating nav
- Popovers and menus
- Compact approval process panel
- Floating toolbar
- Modal backdrop / elevated dialog

Glass recipe:
- Background: white at 65–82% opacity.
- `backdrop-filter: blur(16–24px) saturate(130%)`.
- 1px subtle border with white/neutral tint.
- Soft shadow with low opacity.
- Ensure fallback to an opaque surface when `backdrop-filter` is unsupported.

Never use glass as the only contrast boundary. Text must remain readable against every possible backdrop.

### Shadows
Use soft, low-elevation shadows:
- Resting card: nearly imperceptible.
- Hovered card: slight lift and increased shadow.
- Dialog: stronger but diffuse.
- Avoid dark, hard, multi-layer shadows.

## 7. Components and patterns

### Navigation
- Clear active state using a soft brand background and a narrow visual marker.
- Icons should be consistent in size and stroke.
- Organization switcher should communicate current context.
- Avoid icon-only navigation without accessible labels/tooltips.

### Buttons
- Primary: solid brand fill, white text.
- Secondary: neutral surface with border.
- Tertiary: quiet text/ghost button.
- Destructive: danger treatment and confirmation when consequential.
- Heights: 36–40px compact; 44px standard.
- Buttons should have clear hover, focus, pressed, disabled, and loading states.

### Status badges
Every status must include text, not color alone.

Suggested mapping:
- Draft: neutral
- Submitted / Under review: blue
- Approved: green
- Changes requested: amber
- Rejected: red
- Blocked: red/amber depending on meaning

Keep badges compact and consistent. Avoid oversized status pills.

### Requirement groups
- Distinct category headings: Logistical, Financial, Administrative.
- Each requirement should read as a row with label, value, status, and evidence/source.
- Use progressive disclosure for long notes.
- Use clear “Not specified” / “Needs confirmation” states.
- Financial values should align numerically and use a consistent currency format.

### Approval process stepper
- Vertical stepper in the right rail.
- Completed: check icon + timestamp.
- Current: clear brand emphasis and “Current step” label.
- Pending: quiet neutral treatment.
- Rejected / changes requested: semantic state plus text.
- Connecting line should communicate sequence without becoming decorative clutter.
- Animate state changes with a short, restrained transition.

### Document preview
- Make the page itself visually resemble a real document.
- Use an off-white page against a muted preview frame.
- Keep document text readable and not too small.
- Toolbar controls should be secondary to the document.
- Clearly distinguish source content from extracted summary.

### Activity feed
- Chronological, compact, and human.
- Use small avatars/initials, actor, action, timestamp, and optional note.
- Distinguish a comment from a formal approval decision.

### Data visualization
- Use charts only when they answer a real organizational question.
- Prefer simple bars, progress indicators, and small trend lines.
- Label axes and time ranges.
- Never use decorative charts with meaningless data.

## 8. Illustration direction

Use clean, minimal, geometric illustrations:
- Thin, consistent strokes.
- Soft neutral fills.
- One or two brand accents.
- Simple document sheets, checkmarks, routing nodes, and connected steps.
- Abstract flowing lines can suggest continuity and routing.

Avoid:
- 3D blob characters.
- Random floating shapes.
- Generic robot/AI mascots.
- Excessive sparkles.
- Stock illustration packs that do not relate to approvals.

The landing hero can feature an abstract approval document with a connected reviewer path and subtle glass layers. Operational screens should use icons and small diagrams, not large illustrations.

## 9. Motion and interaction

Motion should explain state, hierarchy, and continuity.

Suggested timing:
- Hover/focus: 120–180ms.
- Button press: 90–140ms.
- Popover/dialog: 160–220ms.
- Tab/section transition: 180–240ms.
- Process-step state transition: 220–320ms.
- Ambient gradient drift: 12–20s, very low amplitude.

Preferred easing:
- `cubic-bezier(0.2, 0.8, 0.2, 1)` for entrances.
- `cubic-bezier(0.2, 0, 0, 1)` for state transitions.

Good motion:
- A stepper node fills and its connecting line progresses when a decision is made.
- A requirement group expands with a short height/opacity transition.
- A dialog fades and scales in slightly.
- A navigation panel glides between states.
- A subtle gradient shifts slowly on the landing page.

Bad motion:
- Constantly moving backgrounds on operational screens.
- Parallax that makes reading harder.
- Bouncy transitions on serious approval actions.
- Animations that delay a reviewer from acting.
- Motion used only to make a static UI look “AI-generated”.

Always support `prefers-reduced-motion: reduce`. In reduced-motion mode, remove ambient movement and use immediate or near-immediate state changes.

## 10. Responsive behavior

### Desktop
- Three-zone approval workspace.
- Sidebar visible.
- Process rail visible at the top right.

### Tablet
- Sidebar collapses or becomes a drawer.
- Main content remains primary.
- Process panel can move above activity or become a collapsible panel.

### Mobile
- Single-column content.
- Navigation via drawer or bottom navigation where appropriate.
- Process flow becomes a full-width compact section.
- Requirement rows stack label/value/status.
- Tables become cards or horizontally scrollable with clear affordance.
- Document preview supports horizontal/fit-width controls.
- No critical action should require hover.

## 11. Accessibility and trust

- Meet WCAG AA contrast where practical, especially for body text and controls.
- Do not rely on blur/transparency for legibility.
- Use semantic headings, buttons, forms, and landmarks.
- Keyboard access for menus, tabs, dialogs, and document controls.
- Focus rings must be visible.
- Provide text labels for status and icons.
- Use confirmation for reject/approve actions where appropriate.
- Show timestamps and actor identity for formal decisions.
- Never imply a decision was made if it was only simulated in demo state.
- Label seeded information as sample/demo data.

## 12. Anti-patterns to actively reject

- Default SaaS dashboard layouts with arbitrary KPI cards.
- Gradient text for every heading.
- Neon purple/blue glow around every card.
- Glass panels stacked on top of more glass panels.
- Excessive pill buttons and rounded containers.
- Tiny grey text for metadata that is actually important.
- Emoji used as core interface icons.
- Unexplained charts, gauges, or progress rings.
- Fake AI assistant chat bubbles that do not solve a task.
- “AI-powered” labels without a real capability.
- Huge empty hero sections inside the product.
- Every interaction animated.
- Generic lorem ipsum or obviously synthetic placeholder data.
- Buttons that look active but do nothing.

## 13. Definition of done

A screen is visually complete when:
1. Its information hierarchy is obvious within a few seconds.
2. The most important task is visually clear.
3. Content remains readable without relying on blur or gradients.
4. Components use consistent tokens and spacing.
5. Motion reinforces a real interaction.
6. Empty, loading, error, disabled, and success states are considered.
7. The screen feels specific to approvals and institutional workflows.
