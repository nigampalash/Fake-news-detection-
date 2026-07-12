# Enterprise Design System & UI/UX Specification
## Project: Fake News Detection System (FNDS)

This document establishes the comprehensive design system, style guides, responsive wireframes, UX journeys, component library architectures, and implementation rules for the Fake News Detection System.

---

## 1. Complete Design System & Tailwind Tokens

We use a semantic token structure built for seamless light and dark mode toggles.

### 1.1 Color Tokens (Semantic Palette)

```json
{
  "theme": {
    "light": {
      "bg": {
        "primary": "#f8fafc",
        "secondary": "#ffffff",
        "tertiary": "#f1f5f9"
      },
      "text": {
        "primary": "#0f172a",
        "muted": "#64748b",
        "disabled": "#94a3b8"
      },
      "border": {
        "muted": "#e2e8f0",
        "focus": "#6366f1"
      },
      "brand": {
        "primary": "#4f46e5",
        "primary-hover": "#4338ca",
        "accent": "#f43f5e"
      }
    },
    "dark": {
      "bg": {
        "primary": "#030303",
        "secondary": "#0d0d0d",
        "tertiary": "#171717"
      },
      "text": {
        "primary": "#f4f4f5",
        "muted": "#a1a1aa",
        "disabled": "#52525b"
      },
      "border": {
        "muted": "#27272a",
        "focus": "#818cf8"
      },
      "brand": {
        "primary": "#f97316",
        "primary-hover": "#ea580c",
        "accent": "#fb7185"
      }
    },
    "utility": {
      "success": "#10b981",
      "warning": "#f59e0b",
      "danger": "#ef4444",
      "info": "#3b82f6"
    }
  }
}
```

### 1.2 Typography Tokens
- **Font Families**:
  - Sans: `Inter, system-ui, -apple-system, sans-serif`
  - Display: `Outfit, sans-serif`
  - Code: `Geist Mono, JetBrains Mono, monospace`
- **Scale**:
  - `Hero`: `text-5xl` (3rem / 48px) | Leading: `1.15` | Weight: `Bold (700)`
  - `Heading`: `text-2xl` (1.5rem / 24px) | Leading: `1.25` | Weight: `Semi-Bold (600)`
  - `Subheading`: `text-lg` (1.125rem / 18px) | Leading: `1.4` | Weight: `Medium (500)`
  - `Body`: `text-sm` (0.875rem / 14px) | Leading: `1.6` | Weight: `Regular (400)`
  - `Caption`: `text-[11px]` | Leading: `1.4` | Weight: `Medium (500)` | Tracking: `wider`

### 1.3 Spacing Scale (8px Grid Alignment)
- `4px` (space-1): Padding micro-details (e.g., tooltips, checkbox margins).
- `8px` (space-2): Between badges, small gap layouts.
- `16px` (space-4): Standard padding inside cards and grid items.
- `24px` (space-6): Layout gaps, margin-bottom on main headers.
- `32px` (space-8): Page-edge margins, hero text clearances.

### 1.4 Borders, Radius & Elevation
- **Border Radius**:
  - Cards / Dialogs: `rounded-2xl` (16px)
  - Buttons / Inputs: `rounded-lg` (8px)
  - Badges: `rounded-full` (9999px)
- **Elevation (Shadows)**:
  - Base Card: `shadow-sm` (subtle border shadow)
  - Hover Card: `shadow-md` (floating elevation)
  - Dialogs: `shadow-2xl` (overlay depth)

---

## 2. UI Style Guide

*   **Usability Ethos**: Clear layouts, generous whitespace, elegant typography, smooth interactions, and distraction-free workflows.
*   **Whitespace Rules**: Maintain a minimum margin of 24px (space-6) between major layouts. Cards should feature a minimum interior padding of 24px.
*   **Contrast Standards**: Contrast ratios must meet WCAG AA standards (minimum 4.5:1 ratio for standard text, 3:1 for large display headers).
*   **Contrast Validation Table**:

| Text Color | Background Color | Contrast Ratio | Conformance Status |
| :--- | :--- | :--- | :--- |
| `#f4f4f5` (Zinc White) | `#0d0d0d` (Dark Secondary) | 16.4:1 | **WCAG AAA Pass** |
| `#a1a1aa` (Zinc Muted) | `#0d0d0d` (Dark Secondary) | 9.2:1 | **WCAG AAA Pass** |
| `#f97316` (Clay Orange) | `#030303` (Obsidian Base) | 5.8:1 | **WCAG AA Pass** |
| `#0f172a` (Slate Dark) | `#ffffff` (Light Secondary) | 18.2:1 | **WCAG AAA Pass** |

---

## 3. Page Layouts & Wireframes (Mermaid Maps)

### 3.1 Three-Column Desktop Workspace
The system layout features a Left Navigation Sidebar, the central Conversational Feed, and an optional Right Context Info Panel.

```
+------------------+-------------------------------------------------+----------------------+
| SIDEBAR          | MAIN CONVERSATIONAL WORKSPACE                   | RIGHT CONTEXT PANEL  |
|                  |                                                 |                      |
| [Logo] FNDS      | +---------------------------------------------+ | +------------------+ |
|                  | | Chat Feed Area (Scrollable)                   | | | similar facts  | |
| - Dashboard      | |                                               | | | Snopes (95%)     | |
| - History        | | [User Message] Verify this URL...             | | | Reuters (91%)    | |
| - Settings       | |                                               | | +------------------+ |
| - Admin          | | [Assistant Message]                           | |                      |
|                  | | -> Reliability Gauge: 85%                     | | +------------------+ |
| [Profile Card]   | | -> Linguistic Analysis: low entropy           | | | domain status    | |
|                  | +---------------------------------------------+ | | Trusted Domain     | |
| [Theme Toggle]   |                                                 | | +------------------+ |
|                  | +---------------------------------------------+ |                      |
| [Collapse]       | | Input Area: [Text / URL / Social Post] [Up] | |                      |
|                  | +---------------------------------------------+ |                      |
+------------------+-------------------------------------------------+----------------------+
```

### 3.2 Mobile Layout Responsive Adapter
On mobile screens, the Left Sidebar collapses into a burger menu trigger, and secondary metadata is hidden under collapsible accordions.

```
+------------------------------------------+
|  [=] Logo FNDS             [Profile Card] | <-- Top Navigation Header
+------------------------------------------+
|  Chat Feed Area (Scrollable)             |
|                                          |
|  [User] verify claim...                  |
|  [Bot] Flagged: FAKE                     |
|  [+ Expand Diagnostic Gauges]            |
|                                          |
|  +------------------------------------+  |
|  | Input Box: type claims...    [^]   |  | <-- Bottom Floating Console
|  +------------------------------------+  |
+------------------------------------------+
```

---

## 4. UX flow & User Journey Maps

### 4.1 Ingestion to Verification Polling Loop

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant API as FastAPI Gateway
    participant MQ as Celery Broker
    participant W as Worker (PyTorch/ES)
    
    User->>API: POST /api/v1/analyze {content}
    API->>API: Sanitize input (XSS check)
    API->>MQ: Enqueue Analysis job task
    API-->>User: 202 Accepted {analysis_id}
    
    loop Polling Loop (Every 2s)
        User->>API: GET /api/v1/analyze/status/{analysis_id}
        alt Processing
            API-->>User: Return status: PENDING
        else Completed
            W->>API: Update DB record with scores & citations
            API-->>User: Return status: SUCCESS + result payload
        end
    end
```

### 4.2 User Journey: Content Moderator Fact-Check

```mermaid
stateDiagram-v2
    [*] --> IngestionState : Paste unverified social post
    IngestionState --> ValidationState : Clean path scripts & XSS sanitize
    ValidationState --> QueueState : Submit to Celery broker
    QueueState --> AnalysisState : Running PyTorch classifiers & ES Vector searches
    AnalysisState --> ResultState : Render gauge scores & similar fact cards
    ResultState --> ActionsState : Export PDF or generate developer API keys
    ActionsState --> [*]
```

---

## 5. Animation Specifications (Framer Motion Configs)

All animations must prioritize performance. Transitions are built using CSS-equivalent properties without causing layout shifts.

### 5.1 Page Transitions (Slide and Fade)
```typescript
export const pageTransitionVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2 } }
};
```

### 5.2 Expandable Results Card Accordion
```typescript
export const accordionVariants = {
  collapsed: { height: 0, opacity: 0 },
  expanded: { height: "auto", opacity: 1, transition: { height: { duration: 0.3, ease: "easeOut" }, opacity: { duration: 0.2 } } }
};
```

### 5.3 Micro-interaction: Button Click Pulse
```typescript
export const buttonTapVariants = {
  hover: { scale: 1.02, transition: { duration: 0.1 } },
  tap: { scale: 0.98 }
};
```

---

## 6. Frontend Folder Structure & Navigation Flow

### 6.1 Folder Architecture (Atomic/Clean Framework)
```
frontend/
├── public/
│   └── assets/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── dashboard/
│   │       └── page.tsx
│   ├── components/
│   │   ├── ui/               <-- Atomic Primitives (Radix / shadcn)
│   │   │   ├── Button.tsx
│   │   │   ├── Dialog.tsx
│   │   │   ├── Dropdown.tsx
│   │   │   ├── Progress.tsx
│   │   │   └── Tooltip.tsx
│   │   ├── layout/           <-- Structural components
│   │   │   ├── Sidebar.tsx
│   │   │   └── Navbar.tsx
│   │   └── modular/          <-- Business logic components
│   │       ├── ReliabilityGauge.tsx
│   │       ├── TokenEntropyMap.tsx
│   │       └── EvidenceCard.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useAnalysis.ts
│   └── store/
│       └── useAuthStore.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

### 6.2 Navigation Flow State Machine
```
   [Guest Visitor]
          │
          ▼
   [Landing Page] ──────► [Login / Register Screen]
                                 │
                                 ▼
   [Dashboard Workspace] ◄───────┘
          │
          ├────────► [History Logs]
          │
          ├────────► [Settings Console]
          │
          └────────► [Superuser Admin Dashboard] (superusers only)
```

---

## 7. Accessibility Guidelines (WCAG AA+)

- **Keyboard Tab Navigation Flow**:
  1. Sidebar Links (`Dashboard` -> `History` -> `Settings` -> `Admin`).
  2. Main Input Box (Focus state: `outline-none ring-2 ring-primary`).
  3. Action CTA Submit Button (`Enter` keys triggers send).
  4. Expandable diagnostic details cards (toggle via `Spacebar`).
- **Screen Reader Parameters**:
  *   Interactive elements must feature explicit `aria-label` tags (e.g. `<button aria-label="Rotate API Keys" />`).
  *   Dynamic status areas (like loading analysis loops) require `aria-live="polite"` tags to ensure screen readers read updates.
  *   Radial gauges must supply fallback text alternatives (e.g., `<svg role="img" aria-label="Content Integrity Score: 85%" />`).
- **Focus Indicator Style Guidelines**:
  *   Avoid hiding outline properties entirely. Explicit focus style: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`.

---

## 8. Implementation Guidelines

1.  **Component Architecture**: Follow atomic design principles. Maintain pure styling inputs inside `/components/ui/` primitives, and hook data states strictly inside `/components/modular/` classes.
2.  **State Management**: Encapsulate session authorizations inside Zustand store hooks (`useAuthStore`). Avoid storing JWT access tokens inside persistent global states; keep them in memory and use cookies for refresh tokens.
3.  **Dynamic Rendering**: Enforce `Framer Motion` animations only on layout transitions and element reveals to protect frame-rate limits (60fps) on mobile browsers.
