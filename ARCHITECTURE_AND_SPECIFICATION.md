# MediCore — Hospital Communication & Appointment Management CRM
## Architecture & System Specification

| Field | Value |
|---|---|
| **Project Name** | MediCore Hospital CRM (`hospital_fe`) |
| **Repository Scope** | Frontend Single-Page Application (SPA) |
| **Document Version** | 1.0 |
| **Date** | 2026-12-08 |
| **Status** | Baseline Architecture & Target Functional Specification |

---

## 1. Executive Summary & System Purpose

**MediCore** is a web-based Hospital Communication & Appointment Management CRM designed to unify front-desk patient communications (**Phone Calls** and **WhatsApp Enquiries**) with **Patient Directory Management**, **Outpatient Appointment Scheduling**, **Calendar Slot Tracking**, and **Operational Reporting**.

### Core Business Goals
1. **Centralize Patient Communication:** Log incoming/outgoing reception calls and manage WhatsApp patient enquiries in one workspace.
2. **Convert Enquiries to Appointments:** Track every patient interaction through a structured status pipeline (`Call / WhatsApp` → `Pending / Booked` → `Confirmed / Rescheduled / Cancelled`).
3. **Role-Scoped Workflows:** Provide dedicated views and access controls for **Receptionists** (full communication + scheduling workflow) and **Doctors** (patient profiles, appointments, calendar, and reports).
4. **Operational Visibility:** Deliver daily appointment KPIs, call distribution analytics, and exportable date-wise reports.

### Current Implementation Maturity ("As-Is" Snapshot)
- **Implemented & Active:** Project scaffolding, design system, client-side routing, role-based route guards (`ProtectedRoute`), and demo credential login (`DOC001` / `REC001`) backed by `localStorage`.
- **Static UI Prototypes (Not Yet Wired):** All post-login CRM modules (`Dashboard`, `CallManagement`, `WhatsAppEnquiries`, `Patients`, `Appointments`, `CalendarPage`, `Reports`, `SettingsPage`, and `Topbar` controls) currently render hardcoded JSX markup without interactive React state, form validation, or data persistence. A comprehensive mock dataset exists in `src/data/mockData.js` and a reusable modal exists in `src/components/ui/Modal.jsx`, but neither is imported by the pages yet.

---

## 2. Technology Stack & Tooling

| Layer | Technology | Version (`package.json`) | Responsibility |
|---|---|---|---|
| **UI Framework** | React & React DOM | `^19.3.1` | Component rendering (`StrictMode` enabled) |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^8.4.0` / `^6.3.0` | Dev server, HMR, production bundling |
| **Routing** | `react-router-dom` | `^7.18.7` | Client-side routing, nested layouts, route guards |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `^4.3.5` | Utility-first styling and `@theme` design tokens |
| **Data Visualization** | `recharts` | `^3.11.3` | Donut pie chart (Dashboard) and grouped bar chart (Reports) |
| **Iconography** | `lucide-react` | `^1.87.0` | Healthcare, communication, navigation, and status icons |
| **Static Linting** | `oxlint` | `^1.94.0` | React hooks and export rules (`.oxlintrc.json`) |
| **Deployment** | Vercel (`vercel.json`) | — | Static SPA hosting with URL rewrite fallback |

---

## 3. System Architecture

### 3.1 High-Level Frontend & Target Integration Architecture

```mermaid
flowchart TD
    User["Hospital Staff (Doctor / Receptionist)"] --> Browser["Web Browser (React 19 SPA)"]

    subgraph SPA["MediCore Frontend (Hospital_FE)"]
        Router["BrowserRouter & Route Guards (App.jsx / ProtectedRoute.jsx)"]
        AuthUtil["Session & Role Utility (src/utils/auth.js)"]
        Login["LoginPage (Public Route)"]
        Shell["Layout Shell (Layout + Sidebar + Topbar)"]

        subgraph ReceptionOnly["Receptionist-Only Modules"]
            Calls["CallManagement (/calls)"]
            WhatsApp["WhatsAppEnquiries (/whatsapp)"]
        end

        subgraph SharedModules["Shared Role Modules"]
            Dash["Dashboard (/doctor/dashboard & /receptionist/dashboard)"]
            Patients["Patients (/patients)"]
            Appts["Appointments (/appointments)"]
            Calendar["CalendarPage (/calendar)"]
            Reports["Reports (/reports)"]
            Settings["SettingsPage (/settings)"]
        end

        UI["Shared UI Primitives (BrandLogo, StatCard, StatusBadge, WorkflowTracker, Modal)"]
        Store["Target: Shared App Context / Query Cache (Currently: Static JSX + Unused mockData.js)"]
    end

    subgraph TargetBackend["Target Backend Services (To-Be)"]
        API["REST / GraphQL API Gateway"]
        AuthSvc["Auth & RBAC Service (JWT / HttpOnly Cookies)"]
        DB["Relational Database (Patients, Calls, Chats, Appointments)"]
        Telephony["PBX / VoIP Telephony Webhook"]
        WABiz["WhatsApp Business Cloud API"]
    end

    Browser --> Router
    Router --> AuthUtil
    Router --> Login
    Router --> Shell
    Shell --> ReceptionOnly
    Shell --> SharedModules
    ReceptionOnly --> UI
    SharedModules --> UI
    ReceptionOnly -.-> Store
    SharedModules -.-> Store
    Store -.-> API
    API --> AuthSvc
    API --> DB
    API --> Telephony
    API --> WABiz
```

### 3.2 Repository Structure & Component Inventory

```text
Hospital_FE/
├── index.html                        # HTML shell, Inter Google Font, root mount (missing favicon link)
├── package.json                      # Dependencies & scripts (dev, build, lint, preview)
├── vite.config.js                    # Vite + React + Tailwind v4 plugin setup
├── vercel.json                       # SPA rewrite rule (currently rewrites to "/"; should be "/index.html")
├── .oxlintrc.json                    # Oxlint config (react/rules-of-hooks, react/only-export-components)
├── public/
│   ├── favicon.svg                   # Brand icon asset (not currently linked in index.html)
│   ├── icons.svg                     # Unused Vite template sprite
│   └── videos/bg.mp4                 # Login background video (30.3 MB — needs compression)
└── src/
    ├── main.jsx                      # React 19 createRoot entry point
    ├── index.css                     # Tailwind v4 @theme palette, typography, .hospital-card, scrollbars
    ├── App.css                       # Empty unused stylesheet
    ├── App.jsx                       # Route hierarchy and nested ProtectedRoute role guards
    ├── utils/
    │   └── auth.js                   # localStorage user parser and role dashboard resolver
    ├── data/
    │   └── mockData.js               # Structured seed datasets (currently unused by pages)
    ├── components/
    │   ├── ProtectedRoute.jsx        # Auth & allowedRoles route guard wrapper
    │   ├── layout/
    │   │   ├── Layout.jsx            # Main page wrapper + pure-CSS mobile drawer checkbox toggle
    │   │   ├── Sidebar.jsx           # Role-filtered navigation links, static badges, Sign Out action
    │   │   └── Topbar.jsx            # Mobile menu toggle, global search UI, notification bell, staff avatar
    │   └── ui/
    │       ├── BrandLogo.jsx         # MediCore emblem (default & light variants, md & lg sizes)
    │       ├── StatCard.jsx          # Reusable KPI card with 6 semantic accent themes
    │       ├── StatusBadge.jsx       # Pill status badge for call, appointment, and enquiry variants
    │       ├── WorkflowTracker.jsx   # Visual status progression bar (currently hardcoded green)
    │       └── Modal.jsx             # Reusable dialog shell (unused; missing onClose handler)
    └── pages/
        ├── LoginPage.jsx             # Staff portal authentication screen
        ├── Dashboard.jsx             # Overview KPIs, call donut chart, mini calendar, activity, tables
        ├── CallManagement.jsx        # Call logs table, filters, call detail & notes panel
        ├── WhatsAppEnquiries.jsx     # Split-pane WhatsApp inbox, status controls, chat thread
        ├── Patients.jsx              # Patient directory table and 3-column communication/visit history
        ├── Appointments.jsx          # Appointment KPIs, table with row actions, inline booking form
        ├── CalendarPage.jsx          # Month calendar grid + selected date scheduled & available slots
        ├── Reports.jsx               # Date-range KPIs, Recharts bar chart, daily breakdown table
        └── SettingsPage.jsx          # Hospital info, staff account profile, notification toggles
```

---

## 4. Design System & Visual Tokens

Defined in `src/index.css` using Tailwind CSS v4 `@theme`:

| Token | Hex Value | Usage |
|---|---|---|
| `--color-primary` | `#159A9A` | Primary buttons, active navigation state, chart primary series |
| `--color-primary-deep` | `#075B5B` | Icon accents, hover states, headings, badges |
| `--color-aqua` | `#DDF3F2` | Soft icon containers, active pills, selected badges |
| `--color-bg-page` | `#F1FAF9` | Global page background, table header surfaces |
| `--color-mint-surface` | `#E8F6F5` | Sidebar surface, selected row highlights, welcome banner |
| `--color-card` | `#FFFFFF` | Card background (`.hospital-card`: `16px` radius, `1px solid #DCEDEC`) |
| `--color-text-main` | `#17343D` | Primary copy and headings |
| `--color-text-secondary` | `#62777D` | Subtitles, metadata, table headers |
| `--color-border-subtle` | `#DCEDEC` | Card borders, dividers, input outlines |
| `--color-success` | `#16865D` | Answered, Booked, Confirmed, Replied states |
| `--color-warning` | `#D99A32` | Busy, Pending, Pending Reply states |
| `--color-danger` | `#D95C5C` | Missed, Cancelled, Sign Out hover, Destructive actions |

- **Typography:** `Inter` sans-serif with `tabular-nums` applied to dates, times, phone numbers, and counters.
- **Layout Geometry:** Fixed `256px` left sidebar on `lg` (`>= 1024px`) screens, slide-over drawer below `1024px`, sticky `68px` topbar, centered main content container (`max-w-[1480px]`).

---

## 5. Authentication, Session & RBAC Logic

### 5.1 Current Authentication & Guard Flow ("As-Is")

```mermaid
sequenceDiagram
    participant U as Staff User
    participant LP as LoginPage
    participant LS as localStorage
    participant PR as ProtectedRoute
    participant App as Target Page

    U->>LP: Enter employeeId + password & Submit
    LP->>LP: Check hardcoded credentials (DOC001 / REC001)
    alt Valid Credentials
        LP->>LS: setItem("user", "{ employeeId, role }")
        LP->>PR: navigate("/doctor/dashboard" or "/receptionist/dashboard")
        PR->>LS: getStoredUser() validates employeeId & role
        alt Role Allowed
            PR->>App: Render Layout + Outlet
        else Role Not Allowed
            PR->>App: Redirect to getRoleDashboardPath(user.role)
        end
    else Invalid Credentials
        LP->>U: Render "Invalid Employee ID or Password"
    end
```

### 5.2 Complete Route & Access Control Matrix

| Path | Guard Level | Allowed Roles | Rendered Component | Notes / Current Gaps |
|---|---|---|---|---|
| `/` | Public | Anyone | `LoginPage` | Should redirect already-authenticated users to their dashboard |
| `/login` | Public | Anyone | `Navigate` → `/` | Alias for login |
| `/forgot-password` | **Missing** | — | Falls through to `*` → `/` | Linked from `LoginPage`, but no route exists |
| `/dashboard` | Authenticated | `doctor`, `receptionist` | `RoleDashboardRedirect` | Redirects to `/doctor/dashboard` or `/receptionist/dashboard` |
| `/doctor/dashboard` | Role-Guarded | `doctor` | `Dashboard` | Currently renders identical Receptionist UI & links to `/calls`, `/whatsapp` |
| `/receptionist/dashboard` | Role-Guarded | `receptionist` | `Dashboard` | Receptionist landing page |
| `/calls` | Role-Guarded | `receptionist` | `CallManagement` | Hidden from Doctor sidebar; direct URL redirects Doctor to `/doctor/dashboard` |
| `/whatsapp` | Role-Guarded | `receptionist` | `WhatsAppEnquiries` | Hidden from Doctor sidebar; direct URL redirects Doctor to `/doctor/dashboard` |
| `/patients` | Role-Guarded | `doctor`, `receptionist` | `Patients` | Shared directory |
| `/appointments` | Role-Guarded | `doctor`, `receptionist` | `Appointments` | Shared scheduling module |
| `/calendar` | Role-Guarded | `doctor`, `receptionist` | `CalendarPage` | Shared calendar view |
| `/reports` | Role-Guarded | `doctor`, `receptionist` | `Reports` | Shared analytics |
| `/settings` | Role-Guarded | `doctor`, `receptionist` | `SettingsPage` | Currently hardcoded as Receptionist account |
| `*` | Fallback | Anyone | `Navigate` → `/` | Catch-all redirect |

### 5.3 Target Authentication & RBAC Specification ("To-Be")
1. **Backend Authentication:** Replace hardcoded credentials in `LoginPage.jsx` with `POST /api/auth/login` returning a signed JWT (preferably stored in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie) plus user profile metadata (`id`, `employeeId`, `fullName`, `initials`, `email`, `role`, `department`).
2. **React Auth Context (`AuthContext`):** Centralize `user`, `isAuthenticated`, `isLoading`, `login()`, and `logout()` instead of calling `localStorage.getItem('user')` directly inside components.
3. **Guest-Only Route Wrapper (`PublicOnlyRoute`):** Wrap `/` and `/login` so authenticated users cannot reopen the login form via URL or browser Back (`navigate(..., { replace: true })`).
4. **Remember Me Persistence:** When checked, request a persistent session/token; when unchecked, use a session-scoped cookie or `sessionStorage`.
5. **Role-Specific Identity & Views:**
   - `Topbar` and `SettingsPage` must dynamically reflect the authenticated user (`fullName`, `role`, `email`, `initials`).
   - `Dashboard` must conditionally render role-appropriate sections:
     - **Receptionist:** Calls KPIs, Call Overview donut chart, Missed Call alerts, WhatsApp Inbox preview, Upcoming Appointments, Mini Calendar, Recent Activity.
     - **Doctor:** Today's Patient Queue, My Upcoming Appointments, Consultation Status breakdown, Mini Calendar, Patient Follow-up Alerts (with zero links to `/calls` or `/whatsapp`).
6. **Password Recovery:** Implement `/forgot-password` (or an inline password-reset request flow notifying Hospital IT / sending reset email).

---

## 6. Domain Data Models & Relationships

### 6.1 Entity-Relationship Diagram

```mermaid
erDiagram
    STAFF_USER ||--o{ CALL_RECORD : handles
    STAFF_USER ||--o{ WHATSAPP_MESSAGE : sends
    DOCTOR ||--o{ PATIENT : primary_doctor
    DOCTOR ||--o{ APPOINTMENT : assigned_to
    PATIENT ||--o{ CALL_RECORD : initiates_or_receives
    PATIENT ||--o{ WHATSAPP_CONVERSATION : owns
    WHATSAPP_CONVERSATION ||--|{ WHATSAPP_MESSAGE : contains
    PATIENT ||--o{ APPOINTMENT : books
    CALL_RECORD |o--o| APPOINTMENT : converts_to
    WHATSAPP_CONVERSATION |o--o| APPOINTMENT : converts_to

    STAFF_USER {
        string id PK
        string employeeId UK
        string fullName
        string email
        string role "doctor | receptionist"
        string department
    }

    DOCTOR {
        string id PK "DOC-01"
        string name
        string department
        string slotDuration "20 min | 30 min"
    }

    PATIENT {
        string id PK "PT-10421"
        string name
        string phone
        string email
        number age
        string gender
        string bloodGroup
        string lastVisit "YYYY-MM-DD"
        number totalAppointments
        string primaryDoctor
        string address
    }

    CALL_RECORD {
        string id PK "CALL-301"
        string patientId FK
        string callType "Incoming | Outgoing"
        string date "YYYY-MM-DD"
        string time "hh:mm A"
        string duration "00m 00s"
        string callStatus
        string appointmentStatus
        boolean appointmentConfirmed
        string handledBy
        string notes
    }

    WHATSAPP_CONVERSATION {
        string id PK "WA-501"
        string patientId FK
        string lastMessage
        string date
        string time
        number unreadCount
        string enquiryStatus
        string appointmentStatus
        boolean appointmentConfirmed
    }

    WHATSAPP_MESSAGE {
        string id PK
        string conversationId FK
        string sender "patient | staff"
        string text
        string time
    }

    APPOINTMENT {
        string id PK "APT-201"
        string patientId FK
        string doctorId FK
        string date "YYYY-MM-DD"
        string time "hh:mm A"
        string department
        string type
        string status
        string source "Phone Call | WhatsApp | Walk-in | Direct"
    }
```

### 6.2 Core Enumerations & Controlled Vocabularies

| Enum | Allowed Values | Badge Variant (`StatusBadge`) |
|---|---|---|
| **User Role** | `doctor`, `receptionist` | — |
| **Call Type** | `Incoming`, `Outgoing` | — |
| **Call Status** | `Answered`, `Missed`, `Outgoing`, `Busy`, `Follow-up Required` | `call` |
| **Enquiry Status** | `Unread`, `Read`, `Pending Reply`, `Replied`, `Appointment Booked` | `enquiry` |
| **Appointment Status** | `Booked`, `Confirmed`, `Pending`, `Not Booked`, `Completed`, `Cancelled`, `Rescheduled` | `appointment` |
| **Appointment Type** | `General Consultation`, `Follow-up Visit`, `Cardiology Checkup`, `Diagnostic Review`, `Pediatric Checkup`, `Orthopedic Evaluation`, `Annual Health Screening` | — |
| **Standard Time Slots** | `09:00 AM`, `09:30 AM`, `10:00 AM`, `10:30 AM`, `11:00 AM`, `11:30 AM`, `01:00 PM`, `02:00 PM`, `02:30 PM`, `03:00 PM`, `03:30 PM`, `04:00 PM`, `04:30 PM` | — |

---

## 7. Core Business Logic & Workflow State Machines

### 7.1 Call-to-Appointment Pipeline

```mermaid
stateDiagram-v2
    [*] --> IncomingOrOutgoing : Call Logged
    IncomingOrOutgoing --> Answered : Staff picks up
    IncomingOrOutgoing --> Missed : Unanswered / After hours
    IncomingOrOutgoing --> Busy : Line busy on callback
    IncomingOrOutgoing --> Outgoing : Reminder / Callback completed

    Missed --> FollowUpRequired : Callback queued
    Busy --> FollowUpRequired : Retry scheduled
    Answered --> FollowUpRequired : Needs doctor slot check

    Answered --> ApptBooked : Slot created
    Outgoing --> ApptBooked : Attendance confirmed
    FollowUpRequired --> ApptPending : Tentative slot held
    Busy --> NotBooked : No slot yet
    Missed --> NotBooked : No slot yet

    ApptPending --> ApptConfirmed : Patient confirms
    ApptBooked --> ApptConfirmed : Confirmation sent
    ApptConfirmed --> Rescheduled : Patient changes date/time
    ApptConfirmed --> Cancelled : Patient cancels
    ApptPending --> Cancelled : Patient declines
```

### 7.2 WhatsApp Enquiry-to-Appointment Pipeline

```mermaid
stateDiagram-v2
    [*] --> Unread : Patient sends message
    Unread --> Read : Staff opens conversation (unreadCount = 0)
    Read --> PendingReply : Staff awaits info / fee / slot
    Unread --> Replied : Staff sends reply
    PendingReply --> Replied : Staff answers enquiry
    Replied --> AppointmentBooked : Appointment linked / created
    AppointmentBooked --> Confirmed : Appointment confirmed & message sent
```

### 7.3 Cross-Module Data Synchronization Rules
When state management and backend integration are implemented, all modules must stay synchronized around a single source of truth:
1. **Booking an Appointment** (from Appointments form, Calendar available slot, Call Details, or WhatsApp chat):
   - Validates that the selected `(doctor, date, time)` is not already booked (`status` not `Cancelled`).
   - Inserts the `Appointment` record with `source` (`Direct`, `Phone Call`, or `WhatsApp`).
   - Increments the linked `Patient.totalAppointments` count.
   - Removes the slot from `CalendarPage` Available Slots for that doctor/date.
   - Updates Dashboard KPIs, Upcoming Appointments table, and Reports daily aggregates.
2. **Updating Appointment Status** (`Confirm`, `Reschedule`, `Cancel`):
   - `Confirm`: Allowed on `Pending` or `Rescheduled` appointments (disabled on `Cancelled` unless explicitly rebooked). Updates linked Call/WhatsApp `appointmentConfirmed = true`.
   - `Reschedule`: Opens modal to pick new valid date + available time slot; marks status `Rescheduled` and frees the old slot.
   - `Cancel`: Prompts confirmation; marks status `Cancelled` and frees the slot for other patients.
3. **Reading / Replying to WhatsApp Messages**:
   - Opening a conversation resets its `unreadCount` to `0`, updates `enquiryStatus` from `Unread` to `Read` (if not already replied/booked), and recalculates the Sidebar WhatsApp badge and Topbar notification counter.
   - Sending a staff reply appends a `WhatsAppMessage` (`sender: 'staff'`), updates `lastMessage` and timestamp, and transitions `enquiryStatus` to `Replied` (unless already `Appointment Booked`).
4. **Updating Call Notes or Callback Status**:
   - Persists `notes` per `callId`, updates `handledBy` to the signed-in receptionist if previously `Unassigned`, and refreshes Sidebar missed/follow-up badge count.

---

## 8. Module-by-Module Functional Specification

### 8.1 Login Module (`src/pages/LoginPage.jsx`)
- **Inputs:** `employeeId` (text), `password` (password with Eye/EyeOff toggle), `rememberMe` (checkbox).
- **Validation Rules:**
  - Trim leading/trailing whitespace on `employeeId`.
  - Reject empty or whitespace-only inputs with inline field errors (`aria-invalid`, `role="alert"`).
  - Clear error banner immediately when user edits either field.
  - Disable submit button with loading spinner during API authentication.
- **Recovery:** Wire **Forgot password?** to `/forgot-password` recovery flow.

### 8.2 Navigation Shell (`Layout.jsx`, `Sidebar.jsx`, `Topbar.jsx`)
- **Sidebar:**
  - Role-filtered navigation: Receptionist sees all 8 items (`Dashboard`, `Call Management`, `WhatsApp Inbox`, `Patient Management`, `Appointments`, `Calendar`, `Reports`, `Settings`); Doctor sees 6 items (omits `Call Management` and `WhatsApp Inbox`).
  - Dynamic badges computed from live store: Call Management badge = count of `Missed` / `Follow-up Required` calls; WhatsApp badge = count of conversations with `unreadCount > 0`.
  - Mobile drawer controlled via React state (`isMobileNavOpen`) — automatically closes on route change, backdrop click, close button click, or `Escape` key. Uses `h-dvh` for mobile viewport accuracy.
- **Topbar:**
  - Global search bar searches `Patients` by name, ID, or phone with instant dropdown results navigating directly to the patient profile.
  - Notification bell toggles a popover populated from unread `NOTIFICATIONS` (clicking an item marks it read and navigates to `targetPage`).
  - Profile chip dynamically displays signed-in user initials, full name, and role (also visible inside mobile sidebar footer for `< 640px` screens).

### 8.3 Dashboard (`src/pages/Dashboard.jsx`)
- **Header Banner:** Dynamic time-of-day greeting (`Good Morning` / `Good Afternoon` / `Good Evening`), signed-in user's real name, and live local date/clock.
- **KPI Grid:** 4 `StatCard` metrics derived dynamically from actual calls, enquiries, and appointments data.
- **Charts & Widgets:**
  - *Call Overview (Receptionist only):* Recharts Donut `PieChart` driven by live call status distribution; legend and center total dynamically calculated.
  - *Mini Calendar:* Dynamic current month grid highlighting dates with appointments; clicking a date updates the summary footer or deep-links to `/calendar?date=YYYY-MM-DD`.
  - *Recent Activity:* Chronological feed of latest system events.
  - *Upcoming Appointments:* Next 5 non-cancelled appointments (scoped to signed-in doctor for Doctor role).
  - *WhatsApp Inbox Preview (Receptionist only):* Latest 4 conversations; clicking any card navigates to `/whatsapp` with that conversation pre-selected.

### 8.4 Call Management (`src/pages/CallManagement.jsx`)
- **KPIs:** Total Calls, Answered, Missed, Outgoing — dynamically computed from the calls list.
- **Filters:** Segmented tabs (`All Calls`, `Incoming`, `Outgoing`), text search (patient name, ID, phone), date filter, and call status filter — all composable (AND logic).
- **Table & Master-Detail Panel:**
  - Clicking a row or **View Details** selects that `CallRecord` and highlights the active row.
  - Detail panel dynamically populates Patient info (joined via `patientId`), Call & Appointment metadata, dynamic `WorkflowTracker` reflecting actual call/appointment status, and editable Enquiry Notes.
  - **Save Notes** persists changes with a success indicator and tracks unsaved changes.
  - Support logging a new call / converting a `Not Booked` call into an Appointment via `Modal`.

### 8.5 WhatsApp Inbox (`src/pages/WhatsAppEnquiries.jsx`)
- **Filters:** Search by patient name/phone/message text, filter by date, filter by `enquiryStatus`.
- **Two-Column Interface (Desktop) / Master-Detail Switcher (Mobile):**
  - Left column lists filtered conversations with live unread count badges and total unread conversations count.
  - Clicking a conversation loads its full `messages[]` thread, patient contact header, `WorkflowTracker`, linked `appointmentInfo` card, and resets its `unreadCount` to `0`.
  - Header dropdowns update `enquiryStatus` and `appointmentStatus` in state/API.
  - Chat input wrapped in `<form>` supporting Enter-to-send, empty/whitespace guard, auto-scroll to latest message, and optimistic timestamped bubble rendering.

### 8.6 Patient Management (`src/pages/Patients.jsx`)
- **Directory:** Displays all registered patients with live search by name, `PT-*` ID, phone, or email, plus **Add Patient** modal (with validation for name, phone, email, age, gender, blood group).
- **Profile & Unified History Panel:**
  - Selecting any row / **View Profile** loads that patient's demographics and dynamically aggregates:
    1. **Call History:** All `CallRecord` items matching `patientId`.
    2. **WhatsApp History:** All `WhatsAppConversation` snippets matching `patientId`.
    3. **Appointment History:** All `Appointment` records matching `patientId`.

### 8.7 Appointments (`src/pages/Appointments.jsx`)
- **KPIs:** Dynamically computed `Total`, `Confirmed`, `Pending`, `Cancelled`, `Rescheduled` counts matching the full dataset.
- **Filtering:** Search (patient, phone, doctor, appointment type), Status filter, Doctor filter (defaulted to own schedule for Doctors with optional toggle).
- **Row Actions:**
  - `Confirm` (shown for `Pending` / `Rescheduled`) → transitions status to `Confirmed`.
  - `Reschedule` (shown for non-`Completed`) → opens `Modal` to select new date + available time slot.
  - `Cancel` (shown for non-`Cancelled`, non-`Completed`) → opens confirmation `Modal` and transitions to `Cancelled`.
- **New Appointment Form (and Header "Book Appointment" button):**
  - Header button scrolls to the booking form or opens a booking `Modal`.
  - Wrapped in semantic `<form>` with linked `htmlFor`/`id` labels.
  - **Validation:** All fields required; `date >= today` (`min` attribute + JS check); doctor slot conflict prevention; displays all registered patients and all appointment types.
  - **Reset** restores default form values and clears validation errors; **Confirm Booking** validates, creates appointment, and shows confirmation toast.

### 8.8 Calendar (`src/pages/CalendarPage.jsx`)
- **Navigation Controls:** `Previous`, `Today`, `Next` buttons shift the active day/week/month dynamically.
- **View Switcher:** Implements **Day View** (hourly timeline), **Week View** (7-day column grid), and **Month View** (dynamic calendar math for any month/year).
- **Interactive Date Selection:** Clicking any date cell highlights it and updates the right-hand sidebar with that date's scheduled appointments (accurately distinguishing active booked vs. cancelled count) and unbooked **Available Slots**.
- **Slot Booking:** Clicking any available time slot (`+`) opens the booking `Modal` pre-filled with the selected date and time.

### 8.9 Reports (`src/pages/Reports.jsx`)
- **Date Range Filter:** Selecting `Last 7 Days`, `Last 5 Days`, or `Last 3 Days` (plus optional custom range) dynamically slices the dataset and recalculates KPIs, confirmation/cancellation percentages, Recharts Bar Chart, and Daily Breakdown Table.
- **Metric Reconciliation:** Include **Rescheduled** in both KPI summary (or breakdown subtitle) and the Bar Chart series so `Confirmed + Pending + Rescheduled + Cancelled === Total Appointments` with zero unexplained variance.
- **Excel/CSV Export:** Clicking **Export Excel** generates and downloads a properly formatted `.xlsx` (or `.csv`) file containing the currently selected date range's daily metrics.

### 8.10 Settings (`src/pages/SettingsPage.jsx`)
- **Role-Aware Account Section:** Displays the logged-in user's role title (`Doctor Account` vs. `Receptionist Account`), Employee ID, Full Name, and Work Email.
- **Hospital Info (Admin/Receptionist editable, read-only or role-scoped for Doctors as needed):** Hospital Name, Main Reception Number, Front Desk Email, Outpatient Hours.
- **Alert Preferences:** Persisted boolean toggles controlling live notification behavior.
- **Validation & Persistence:** Wrapped in `<form>` with `htmlFor`/`id` bindings, required checks, email RFC format validation, phone number format validation, dirty-state tracking, and save confirmation feedback.

### 8.11 Shared UI Components (`src/components/ui/`)
- **`Modal.jsx`:** Must accept `onClose`, wire it to the `X` close button, backdrop click, and `Escape` key listener, plus `role="dialog"` and `aria-modal="true"`.
- **`WorkflowTracker.jsx`:** Must accept `currentStatus` and `appointmentStatus` (not just `channel`) and style completed, current, pending, and failed/cancelled steps distinctly.
- **`StatCard.jsx`, `StatusBadge.jsx`, `BrandLogo.jsx`:** Clean and reusable as-is.

---

## 9. Target Backend REST API Specification

To transition MediCore from a mock SPA to a full-stack hospital CRM, the frontend should integrate with the following REST contract:

| Domain | Method & Endpoint | Roles | Purpose |
|---|---|---|---|
| **Auth** | `POST /api/auth/login` | Public | Authenticate `employeeId` + `password` (`rememberMe`), return session/user |
| **Auth** | `POST /api/auth/logout` | Any Auth | Invalidate session/cookie |
| **Auth** | `GET /api/auth/me` | Any Auth | Restore current authenticated staff profile |
| **Auth** | `POST /api/auth/forgot-password` | Public | Trigger password reset workflow |
| **Patients** | `GET /api/patients?search=` | Doctor, Receptionist | Paginated/filtered patient directory |
| **Patients** | `POST /api/patients` | Receptionist | Register new patient |
| **Patients** | `GET /api/patients/:id/history` | Doctor, Receptionist | Fetch patient details + calls + WhatsApp + appointments |
| **Calls** | `GET /api/calls?type=&status=&date=&search=` | Receptionist | List call logs & summary counts |
| **Calls** | `POST /api/calls` | Receptionist | Log manual incoming/outgoing call |
| **Calls** | `PATCH /api/calls/:id` | Receptionist | Update notes, status, handledBy, or linked appointment |
| **WhatsApp** | `GET /api/whatsapp/conversations?status=&date=&search=` | Receptionist | List WhatsApp conversations & unread counts |
| **WhatsApp** | `POST /api/whatsapp/conversations/:id/messages` | Receptionist | Send reply message via WhatsApp Business API |
| **WhatsApp** | `PATCH /api/whatsapp/conversations/:id` | Receptionist | Mark read / update enquiry & appointment status |
| **Appointments** | `GET /api/appointments?status=&doctorId=&date=&search=` | Doctor, Receptionist | List appointments (doctors scoped or filterable) |
| **Appointments** | `POST /api/appointments` | Doctor, Receptionist | Book appointment with slot-conflict check |
| **Appointments** | `PATCH /api/appointments/:id` | Doctor, Receptionist | Confirm, reschedule, complete, or cancel appointment |
| **Calendar** | `GET /api/calendar?view=day\|week\|month&date=` | Doctor, Receptionist | Fetch scheduled appointments + available doctor slots |
| **Reports** | `GET /api/reports/appointments?range=7d\|5d\|3d` | Doctor, Receptionist | Aggregated KPIs and daily breakdown |
| **Reports** | `GET /api/reports/appointments/export?format=xlsx` | Doctor, Receptionist | Download Excel/CSV report |
| **Notifications** | `GET /api/notifications` & `PATCH /api/notifications/:id/read` | Doctor, Receptionist | Role-relevant notification feed |
| **Settings** | `GET /api/settings` & `PUT /api/settings` | Doctor, Receptionist | Load and save hospital & user alert settings |

---

## 10. Non-Functional Requirements

### 10.1 Security
- Remove all hardcoded credentials from client code (`LoginPage.jsx`).
- Enforce RBAC server-side on every API endpoint (frontend `ProtectedRoute` is for UX only, never a security boundary).
- Sanitize user-generated text (notes, WhatsApp messages) and use standard React escaping (no `dangerouslySetInnerHTML`).
- Audit-log access to patient medical/contact records (HIPAA / healthcare privacy compliance readiness).

### 10.2 Performance
- Compress or replace `public/videos/bg.mp4` (currently **30.3 MB**) to `< 2 MB` (H.264/WebM), add a lightweight `poster` image, and disable autoplay when `prefers-reduced-motion: reduce` is active.
- Lazy-load heavy chart routes (`Dashboard`, `Reports`) with `React.lazy` + `Suspense` so `recharts` does not bloat the initial login bundle.
- Add `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` to `index.html`.

### 10.3 Responsive Design Standards
- **Mobile (`320px–639px`):** Auto-closing `h-dvh` navigation drawer, fluid login typography (`text-4xl sm:text-7xl`), `overflow-x-hidden` on login container, stacked master-detail mode for WhatsApp Inbox, accessible card layouts or sticky-action scrolling for wide tables.
- **Tablet (`640px–1023px`):** Two-column KPI grids, collapsible drawer navigation.
- **Desktop (`>= 1024px`):** Persistent `256px` sidebar, split-pane WhatsApp view, multi-column calendar and detail grids.

### 10.4 Accessibility (WCAG 2.1 AA)
- Associate every `<label>` with its control using matching `htmlFor` and `id`.
- Provide `aria-label` on icon-only buttons, search bars, chat inputs, and notes textareas.
- Use `role="alert"` for form validation/login errors and `role="dialog"` + focus trapping for `Modal`.
- Ensure keyboard navigation (`Tab`, `Enter`, `Escape`) works across all menus, forms, and modals.

### 10.5 Build, Lint & Deployment
- Update `vercel.json` rewrite destination from `"/"` to `"/index.html"`.
- Remove unused boilerplate files (`src/App.css`, `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`, `public/icons.svg`).
- Keep `npm run lint` (`oxlint`) and `npm run build` (`vite build`) passing with zero errors in CI.

---

## 11. Recommended Implementation Roadmap

| Phase | Scope | Deliverables |
|---|---|---|
| **Phase 1 — Auth, RBAC & Navigation Fixes** | Fix login edge cases, route guards, role identity, and mobile drawer | Dynamic user profile in `Topbar`/`SettingsPage`, role-tailored `Dashboard`, logged-in redirect on `/`, Remember Me persistence, `/forgot-password`, React-controlled auto-closing mobile drawer |
| **Phase 2 — Interactive State Layer (Mock Store)** | Activate `mockData.js` through a shared React Context (`CRMContext`) | Full interactivity across Calls, WhatsApp, Patients, Appointments, Calendar (Day/Week/Month), Reports (range filter + CSV/Excel export), Settings, and Topbar search/notifications |
| **Phase 3 — Validation, UI Polish & Optimization** | Harden forms, components, accessibility, and assets | `<form>` validation on Appointments & Settings, working `Modal` (`onClose`/Esc), dynamic `WorkflowTracker`, compressed `bg.mp4`, linked favicon, `htmlFor`/`id` bindings, dead-code cleanup |
| **Phase 4 — Backend & Live Channel Integration** | Replace mock store with production APIs | JWT/cookie authentication, REST API integration, real-time WebSocket/SSE updates for Calls & WhatsApp Business API, automated unit/E2E test suite |
