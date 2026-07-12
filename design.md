# System Design & UI/UX Specifications: Fake News Detection System

This document defines the comprehensive UI/UX guidelines, design systems, color tokens, page blueprints, and animations for the Fake News Detection System web application.

---

## 1. Design System Tokens

### 1.1 Color Palette (Dark Theme / Glassmorphism)
The design prioritizes a premium, high-tech aesthetic using subtle gradients, deep shadows, and semi-transparent backdrops.

| Token | Name | Color Value (HEX / HSL) | Purpose |
| :--- | :--- | :--- | :--- |
| **bg-primary** | Deep Space | `#030712` / `hsl(224, 71%, 4%)` | Primary layout background |
| **bg-secondary** | Charcoal Slate | `#0f172a` / `hsl(222, 47%, 11%)` | Card backgrounds, nav bars |
| **border-muted** | Metallic Aura | `rgba(255, 255, 255, 0.08)` | Glassmorphic borders |
| **primary** | Neon Violet | `#8b5cf6` / `hsl(263, 90%, 62%)` | CTA buttons, active state indicators |
| **success** | Cyber Emerald | `#10b981` / `hsl(142, 70%, 45%)` | Real news indicator |
| **danger** | Crimson Flare | `#ef4444` / `hsl(0, 84%, 60%)` | Fake news indicator |
| **warning** | Cyber Amber | `#f59e0b` / `hsl(38, 92%, 50%)` | Partially Misleading indicator |
| **info** | Electric Azure | `#3b82f6` / `hsl(217, 91%, 60%)` | AI-Generated indicator |

### 1.2 Typography
- **Primary Typeface**: [Outfit](https://fonts.google.com/specimen/Outfit) (Used for headings, large metrics, and brand typography).
- **Secondary Typeface**: [Inter](https://fonts.google.com/specimen/Inter) (Used for body text, form elements, descriptions, and code labels).
- **Sizes & Weights**:
    - `H1`: 2.5rem (40px) | Semi-Bold (600) | Letter-spacing: -0.05em
    - `H2`: 1.875rem (30px) | Medium (500)
    - `Body`: 1rem (16px) | Regular (400) | Line-height: 1.6
    - `Caption`: 0.75rem (12px) | Medium (500) | Tracking: 0.05em

### 1.3 Spacing Scale
A strict 8px layout grid is used for margins, paddings, and absolute alignments.
- `xs`: 0.25rem (4px)
- `sm`: 0.5rem (8px)
- `md`: 1rem (16px)
- `lg`: 1.5rem (24px)
- `xl`: 2rem (32px)
- `xxl`: 3rem (48px)

---

## 2. Page Blueprints

### 2.1 Landing Page
- **Visuals**:
    - Hero section featuring an interactive, particle-network background (WebGL/Framer Motion) representing a web of claims.
    - Large typography header: "Verify Before You Believe".
    - Instant analysis search box (Honeypot-protected) allowing non-authenticated guests to run 3 trial checks.
- **Key Sections**:
    - Hero Claim Verification Box.
    - Real-Time Global Detection Feed (live metrics showing analyzed volumes).
    - Features Grid (Transformer efficiency explanation, RAG integration illustration).
    - Pricing / SaaS Tier Toggles.

### 2.2 User Dashboard
- **Layout**: Sidebar Navigation (collapsible) + Main Content Panel.
- **Top Row Metrics**:
    - Total Articles Checked.
    - Average Content Reliability Score.
    - Percentage of Clean vs. Flagged Content.
    - API usage token indicator with a progress ring.
- **Main Area**:
    - Ingestion interface selection tabs (Article, Headline, URL, Social Post).
    - Interactive input field (rich text support with file drag-and-drop area for CSV/PDF files).
    - Quick-submit button with integrated Google reCAPTCHA v3.

### 2.3 Article Analysis View
A rich, split-screen diagnostic environment:
- **Left Panel**: Original submitted text. Sentences are highlighted with colored underlines corresponding to predictions (e.g., Red underline for fake claims, Purple underline for suspected AI-generated lines).
- **Right Panel**:
    - **Radial Gauge Chart**: Large confidence and reliability score visuals (0-100 scale).
    - **Fact-Checking evidence Map**: Cards showing matching facts fetched from Elasticsearch with similarity scores.
    - **AI Reasoning Inspector**: Token-level entropy maps showing syntactic anomalies pointing to AI text origins.

### 2.4 History & Archive
- **Features**:
    - Datatable listing past submissions.
    - Columns: Input Preview, Prediction, Confidence Score, Date, Action (View / Export PDF / Share Report).
    - Advanced filters: Date range picker, Status type dropdown, search field for full-text lookup in past analysis logs.

### 2.5 User Settings & Profile
- **Information**:
    - Profile Details (avatar, username, email).
    - Security Configurations (password alteration fields, MFA toggle, active session revocation table).
    - API Key Management: A key generation console for developers. API keys are masked by default, and a rotation button regenerates them.

### 2.6 Admin Dashboard (Superusers)
- **Features**:
    - System health monitors (CPU/GPU load, worker queue depth, API latencies).
    - User list management with search, ban, and role configuration triggers.
    - Model control switches: allows testing new model checkpoints on live shadow traffic.

### 2.7 Authentication Page
- A split layout:
    - Left side: Dynamic data visualization loop presenting live fact-checking summaries.
    - Right side: Dark glassmorphic login form with Google and GitHub OAuth buttons, input fields, email verification link, and password resets.

---

## 3. Interaction & Animation Specifications

### 3.1 Framer Motion Page Transition Config
All pages must transition smoothly with horizontal translation and opacity fades:
```typescript
export const pageTransition = {
  initial: { opacity: 0, x: -15 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 15 },
  transition: { duration: 0.25, ease: "easeInOut" }
};
```

### 3.2 Micro-Animations & Hover States
- **Button Hover**:
    - Scaled slightly up ($1.02\times$).
    - Dynamic gradient glow shifts to the right by modifying background positions.
    - Transition speed: `transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1)`.
- **Card Hover**:
    - Translate upward by 4px.
    - Border color changes from `rgba(255, 255, 255, 0.08)` to `rgba(139, 92, 246, 0.3)` (Neon Violet border).

### 3.3 Loading & Error States
- **Loading State**:
    - Dashboard panels display skeleton screens with pulse animations matching the color structure of the component.
    - Analysis submit triggers a progress sequence showing: "Sanitizing Input..." $\rightarrow$ "Running Model Ensemble..." $\rightarrow$ "Verifying Facts against Elasticsearch..."
- **Error State**:
    - Inputs that trigger rate limits or API issues are styled with a Crimson border.
    - The validation warning displays inline toast notifications containing actionable recovery guidelines (e.g., "MIME type invalid: Please upload a valid PDF file").
