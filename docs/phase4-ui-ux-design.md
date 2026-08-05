# RDA – Request Driver Application
## Phase 4 — Enterprise UI/UX Design System Blueprint
### Document ID: RDA-UIUX-2026-004 | Version: 1.0.0 | August 2026

---

> **Canonical UI/UX design blueprint. This defines the complete design system, user flows, screens, and components for the RDA platform across Driver App, Owner App, and Admin Dashboard.**

---

## Table of Contents

1. [Design System Core](#task-1-design-system-core)
2. [Branding & Identity](#task-2-branding)
3. [User Flows](#task-3-user-flows)
4. [Screen Inventory](#task-4-screen-inventory)
5. [Navigation Architecture](#task-5-navigation-architecture)
6. [Reusable Components](#task-6-reusable-components)
7. [Responsive Layouts](#task-7-responsive-layouts)
8. [Accessibility (a11y)](#task-8-accessibility)
9. [Design Tokens](#task-9-design-tokens)
10. [Flutter Implementation Guide](#task-10-flutter-implementation-guide)

---

## Task 1: Design System Core

### 1.1 Color Palette

**Primary Colors (Brand)**
- **Primary 500**: `#0B4A6F` (Deep Maritime Blue) — Main brand color, app bars, primary buttons
- **Primary 600**: `#073552` (Hover state)
- **Primary 100**: `#E1F0F8` (Light backgrounds, selected states)

**Secondary Colors (Accent)**
- **Accent 500**: `#FF8A00` (Safety Orange) — CTAs, unread badges, active dispatch rings
- **Accent 600**: `#E57A00` (Hover state)

**Semantic Colors (Status)**
- **Success**: `#00C853` (Green) — Completed trips, successful payments
- **Warning**: `#FFD600` (Yellow) — Pending states, expiries
- **Error**: `#D50000` (Red) — Errors, destructive actions, cancelled loads
- **Info**: `#2962FF` (Blue) — Informational messages

**Neutral Colors (Grays)**
- **Gray 900**: `#121212` (Primary Text)
- **Gray 700**: `#424242` (Secondary Text, Icons)
- **Gray 500**: `#757575` (Disabled text, placeholders)
- **Gray 200**: `#EEEEEE` (Borders, dividers)
- **Gray 50**: `#FAFAFA` (App background)
- **White**: `#FFFFFF` (Card surfaces, dialogs)

### 1.2 Typography
**Font Family**: `Inter` (Sans-serif, modern, highly legible for data-dense screens)

**Scale**:
- **Display**: 32px, Bold (Splash, major headers)
- **H1**: 24px, Semi-Bold (Screen titles)
- **H2**: 20px, Semi-Bold (Card titles, sections)
- **Subtitle 1**: 16px, Medium (List items, buttons)
- **Body 1**: 16px, Regular (Main content)
- **Body 2**: 14px, Regular (Secondary content, descriptions)
- **Caption**: 12px, Regular (Timestamps, very small labels)

### 1.3 Shapes & Spacing
- **Border Radius**: 
  - Small (Buttons, inputs): `8px`
  - Medium (Cards, dialogs): `16px`
  - Large (Bottom sheets): `24px`
- **Spacing Grid**: 8pt system (4, 8, 16, 24, 32, 48, 64)
- **Elevation / Shadows**:
  - Level 1: `0px 2px 4px rgba(0,0,0,0.05)` (Cards)
  - Level 2: `0px 4px 8px rgba(0,0,0,0.1)` (Dropdowns)
  - Level 3: `0px 8px 16px rgba(0,0,0,0.15)` (Bottom sheets, Modals)

---

## Task 2: Branding

### 2.1 Logo Concept
- **Icon**: A stylized route line connecting a truck (transport) to a pin (destination), forming the letters 'R' and 'D'.
- **Typography**: RDA written in 'Outfit' font, bold, uppercase.

### 2.2 App Icon
- **Driver App**: Deep Maritime Blue background, white logo with an Accent Orange steering wheel motif.
- **Owner App**: White background, Deep Maritime Blue logo with a subtle box/load motif.

### 2.3 Splash Screen
- **Background**: Solid Primary 500.
- **Center**: High-resolution white logo.
- **Bottom**: "Empowering Logistics" in Caption font, Gray 200.

---

## Task 3: User Flows

### 3.1 Driver Flow
1. **Onboarding**: Splash → Phone entry → OTP → KYC Upload → Wait for Admin Approval.
2. **Active Operation**: Home (Toggle 'Available') → PRDE Notification received.
3. **Dispatch Flow**: Alert sound → View Load Details (Radius, Price, Route) → Slide to Accept.
4. **Trip Flow**: Navigate to Pickup → Confirm Pickup → Navigate to Drop → Submit POD (Photo/Sign) → Trip Complete.
5. **Post-Trip**: Rate Owner → View Wallet → Check Earnings.

### 3.2 Owner Flow
1. **Onboarding**: Splash → Phone entry → OTP → Business Details → Wait for Admin Approval.
2. **Post Load**: Home (+) → Enter Origin/Dest → Select Vehicle Type → Enter Weight/Price → Confirm Posting.
3. **Dispatch Monitoring**: View Active Load → See "Dispatching to drivers in 10km..." → Auto-updates when assigned.
4. **Trip Tracking**: Live Map tracking driver → Receive "Arrived" notification.
5. **Post-Trip**: Review POD → Confirm Delivery → Rate Driver → Settle Payment.

### 3.3 Administrator Flow
1. **Login**: Web Dashboard → Email/Password → MFA.
2. **Verification Queue**: View pending drivers/owners → Review Docs → Approve/Reject.
3. **Monitoring**: Live Dispatch Engine Map → Watch PRDE radius expansions in real-time.
4. **Disputes**: View flagged trips → Review GPS history → Adjudicate.

---

## Task 4: Screen Inventory

### 4.1 Driver App (Mobile First)
1. **Auth**: Splash, Phone Input, OTP Verify, KYC Document Upload (Camera/Gallery), Approval Pending state.
2. **Home (Offline)**: Large toggle switch "Go Online", earnings summary, offline illustration.
3. **Home (Online)**: Live map with current location, "Searching for loads..." pulsing radar animation.
4. **Incoming Load (PRDE)**: Bottom sheet overlays map, shows distance, payload, price. "Slide to Accept" button. Timer counting down.
5. **Active Trip**: Turn-by-turn navigation view, status toggles (Arrived at Pickup, Loaded, Arrived at Drop).
6. **POD Submission**: Camera view for recipient signature / parcel photo.
7. **Wallet/Earnings**: Balance card, recent transactions list, withdraw button.
8. **Profile/Vehicle**: Manage active vehicle, view expiry warnings.

### 4.2 Owner App (Mobile First)
1. **Auth**: Splash, Phone Input, OTP Verify, Business Setup.
2. **Home**: Dashboard showing "Active Loads", "Pending", "Completed". Floating Action Button (+) for New Load.
3. **Create Load Form**: Stepper (1. Route, 2. Goods Info, 3. Pricing). Place picker integrated with map.
4. **Live Tracking**: Map showing driver's vehicle moving along route polyline, ETA, call driver button.
5. **Load Details**: Full breakdown of load, PRDE status (e.g., "Cycle 2: 20km"), Driver details if assigned.
6. **Payment/History**: Ledger of past trips and invoices.

### 4.3 Admin Dashboard (Desktop React SPA)
1. **Auth**: Login screen.
2. **Overview**: KPI Cards (Active trips, Revenue, Pending KYCs), High-level system health.
3. **Users Panel**: Data table of drivers/owners, status chips, action menus (Suspend, View).
4. **Verification Center**: Split pane. Left: List of pending. Right: Document image viewer + Approve/Reject buttons.
5. **PRDE Live Monitor**: Geographical map showing loads as dots, expanding circles representing PRDE radius, live driver counts.
6. **Audit Logs**: Dense data table, advanced filtering (Date, Actor, Event).

---

## Task 5: Navigation Architecture

### Driver App
- **Bottom Navigation**: 
  - Home (Map/Radar)
  - Loads (History/Upcoming)
  - Wallet (Earnings)
  - Account (Settings, Documents, Support)

### Owner App
- **Bottom Navigation**: 
  - Home (Dashboard)
  - My Loads (List view)
  - Payments (Invoices)
  - Profile (Settings)

### Admin Dashboard
- **Sidebar (Left, Collapsible)**: 
  - Dashboard
  - Identity (Users, KYCs)
  - Logistics (Loads, Trips, Live Map)
  - Finances (Payments, Disputes)
  - Settings (System Config)

---

## Task 6: Reusable Components

### 6.1 Buttons
- **Primary**: Solid Primary 500, White text, 8px radius, elevation 1.
- **Secondary**: Outline Primary 500, transparent background.
- **Destructive**: Solid Error (Red), White text.
- **Slider**: "Slide to Accept" (used for critical dispatch actions to prevent accidental taps).

### 6.2 Inputs
- **Text Field**: Outline style, Gray 200 border. Focus state changes border to Primary 500. Floating label.
- **Location Picker**: Input field with map icon leading to full-screen place picker.

### 6.3 Cards
- **Load Summary Card**: Origin/Dest with vertical dashed line, price prominently in Accent color, status chip top-right.

### 6.4 Status Chips
- Rounded pill shape, 12px text.
- E.g., `[IN TRANSIT]` (Info Blue bg), `[DELIVERED]` (Success Green bg).

---

## Task 7: Responsive Layouts

**Mobile (Flutter)**
- Safe area considerations for notches/home indicators.
- Bottom sheets used heavily instead of full-screen pushes for context retention (e.g., viewing load details while keeping map visible).
- 16px horizontal padding standard on all scrollable views.

**Desktop (Admin React)**
- Fluid layout, max-width container for content (1440px).
- Sidebar hidden behind hamburger menu on tablets (<1024px).
- Data tables use horizontal scroll for overflow, sticky headers.

---

## Task 8: Accessibility (a11y)

1. **Contrast**: All text must pass WCAG AA (4.5:1 ratio). Primary 500 on White achieves 9.8:1.
2. **Touch Targets**: Minimum tap area of 48x48 dp for all interactive elements in Flutter.
3. **Screen Readers**:
   - Flutter `Semantics` widget applied to custom elements.
   - Meaningful alt-text for document images.
4. **Dynamic Type**: Text sizes must scale if user increases OS font size (avoid fixed height containers for text).

---

## Task 9: Design Tokens

```json
{
  "colors": {
    "primary": "#0B4A6F",
    "accent": "#FF8A00",
    "background": "#FAFAFA",
    "surface": "#FFFFFF",
    "error": "#D50000",
    "success": "#00C853"
  },
  "spacing": {
    "xs": "4px", "sm": "8px", "md": "16px", "lg": "24px", "xl": "32px"
  },
  "typography": {
    "fontFamily": "Inter",
    "h1": { "size": "24px", "weight": "600" },
    "body1": { "size": "16px", "weight": "400" }
  },
  "radii": {
    "button": "8px", "card": "16px", "sheet": "24px"
  }
}
```

---

## Task 10: Flutter Implementation Guide

To maintain 100% fidelity to this design system in Flutter:

1. **ThemeData**: Create a central `AppTheme` class defining `lightTheme` and `darkTheme` mapping directly to the Design Tokens.
2. **TextTheme**: Override Flutter's default Material typography with the `Inter` based scale.
3. **Custom Widgets**:
   - `PrimaryButton(text, onPressed)`
   - `SlideToAcceptWidget(onSlided)`
   - `LoadCard(loadModel)`
   - `StatusChip(statusEnum)`
4. **State Management**: Keep UI strictly separated from business logic (BLoC or Riverpod) to ensure UI animations (like the radar pulse) run smoothly at 60fps without being blocked by network calls.

---

*RDA-UIUX-2026-004 v1.0.0 | Phase 4 Enterprise UI/UX Design System Blueprint — Complete*
*Next Phase: Phase 5 — Authentication & Authorization Implementation*
