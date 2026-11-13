# TimeMapper Mobile Application

Cross-platform iOS and Android mobile companion for the TimeMap academic timetable, real-time schedule shifting, venue allocation, and class representative attendance auditing platform. Built with React Native, Expo SDK 55, Expo Router, TypeScript, and TanStack Query.

---

## Table of Contents

1. [Executive Overview](#1-executive-overview)
2. [Target User Roles & Permissions](#2-target-user-roles--permissions)
3. [Technology Stack & Core Dependencies](#3-technology-stack--core-dependencies)
4. [Architecture & Mobile Directory Layout](#4-architecture--mobile-directory-layout)
   - [4.1 File-Based Routing with Expo Router](#41-file-based-routing-with-expo-router)
   - [4.2 Layered Architecture (Routes $\to$ Screens $\to$ Components $\to$ API)](#42-layered-architecture)
   - [4.3 Bottom Sheets Design Paradigm](#43-bottom-sheets-design-paradigm)
5. [Feature-by-Feature Implementation Guide](#5-feature-by-feature-implementation-guide)
   - [5.1 Authentication, Hydration & Security](#51-authentication-hydration--security)
   - [5.2 Today's Schedule Timeline (`/today`)](#52-todays-schedule-timeline-today)
   - [5.3 Term Calendar & Week Navigation (`/calendar`)](#53-term-calendar--week-navigation-calendar)
   - [5.4 Session Details & Real-Time Lecturer Actions (`/sessions/[id]`)](#54-session-details--real-time-lecturer-actions-sessionsid)
     - [5.4.1 Real-Time Lecture Shifting Bottom Sheet](#541-real-time-lecture-shifting-bottom-sheet)
     - [5.4.2 Lecture Cancellation](#542-lecture-cancellation)
     - [5.4.3 Recurring Shift Discrepancies](#543-recurring-shift-discrepancies)
   - [5.5 Class Representative Reporting Suite (`/reports`)](#55-class-representative-reporting-suite-reports)
     - [5.5.1 The 30-Minute Post-Lecture Reporting Window](#551-the-30-minute-post-lecture-reporting-window)
     - [5.5.2 Tab Badge Notification Indicator](#552-tab-badge-notification-indicator)
     - [5.5.3 Submit Report Bottom Sheet & Validation Rules](#553-submit-report-bottom-sheet--validation-rules)
   - [5.6 Lecturer Dispute & Clarification Response Flow](#56-lecturer-dispute--clarification-response-flow)
   - [5.7 Notifications Center & FCM Push Alerts (`/notifications`)](#57-notifications-center--fcm-push-alerts-notifications)
   - [5.8 Profile, Push Settings & Account Management (`/profile`)](#58-profile-push-settings--account-management-profile)
   - [5.9 Delivery Performance Analytics (`/analytics`)](#59-delivery-performance-analytics-analytics)
6. [Offline Resilience, Storage & Caching Layer](#6-offline-resilience-storage--caching-layer)
7. [Design System, Theme Tokens & Mobile UX Standards](#7-design-system-theme-tokens--mobile-ux-standards)
8. [Installation, Environment Setup & Running Guide](#8-installation-environment-setup--running-guide)
   - [8.1 Prerequisites](#81-prerequisites)
   - [8.2 Local Development Server](#82-local-development-server)
   - [8.3 Android Emulator & iOS Simulator Setup](#83-android-emulator--ios-simulator-setup)
   - [8.4 Building Standalone APK / Production Bundles (EAS)](#84-building-standalone-apk--production-bundles-eas)
9. [Linting, Type Checking & Quality Verification](#9-linting-type-checking--quality-verification)

---

## 1. Executive Overview

The **TimeMapper Mobile Application** (`TimeMap_mobile`) is an intuitive, offline-resilient mobile app built for university students, class representatives, and lecturers. 

Key mobile capabilities:
- **Personalized Timetable Feeds**: Displays daily schedules with room numbers, lecturer profiles, and real-time status updates (`Upcoming`, `In Progress`, `Past`, `Shifted`, `Cancelled`).
- **Real-Time Lecture Shifting**: Allows lecturers to shift sessions on the fly with live venue availability checks, standard slot pickers, and automated notifications to affected students.
- **Server-Enforced Class Rep Auditing**: Enforces a strict 30-minute reporting window post-lecture for class reps to verify lecture holding status.
- **Dispute Resolution**: Enables lecturers to review reports for their courses and submit dispute clarifications.
- **Push & In-App Notification Infrastructure**: Delivers immediate FCM push alerts when lectures are shifted, cancelled, or contested.
- **Offline Resilience**: Automatically caches user profiles and timetable data in local SQLite storage for offline access.

---

## 2. Target User Roles & Permissions

The mobile app tailors its navigation, actions, and features according to the authenticated user's role:

| Feature / Action | Student | Class Representative | Lecturer |
|---|:---:|:---:|:---:|
| View Daily & Term Timetables | Yes | Yes | Yes (Assigned Courses) |
| Receive Push & In-App Alerts | Yes | Yes | Yes |
| Shift Lecture Time or Venue | No | No | Yes (Assigned Sessions) |
| Cancel Scheduled Lecture | No | No | Yes (Assigned Sessions) |
| Submit Lecture-Hold Verification | No | Yes (Active 30-min window) | No |
| Respond to / Dispute Report | No | No | Yes (Assigned Courses) |
| Manage Push Notification Settings | Yes | Yes | Yes |

*Note: University, School, and Faculty administrators manage institutional schedules via the Web Admin Dashboard (`TimeMap_web`).*

---

## 3. Technology Stack & Core Dependencies

| Component | Library / Tool | Version | Purpose |
|---|---|---|---|
| **Runtime** | Expo / React Native | SDK `55` / `0.83+` | Cross-platform mobile framework |
| **Language** | TypeScript | `5.9+` | Strict static typing across models and API contracts |
| **Routing** | Expo Router | `v4` (`~55.0.17`) | File-based navigation with stack and bottom-tab groups |
| **State & Cache** | `@tanstack/react-query` | `5.101+` | Server state caching, background polling, and optimistic updates |
| **Secure Storage** | `expo-secure-store` | `~55.0.16` | Encrypted hardware storage for JWT tokens |
| **Offline Cache** | `expo-sqlite` | `~55.0.18` | Embedded SQLite database for offline timetable access |
| **Push Alerts** | `expo-notifications` | `~55.0.25` | Device token registration and push notification handling |
| **Forms** | `react-hook-form` + `zod` | `7.85+` / `4.4+` | Performant form controls with declarative validation schemas |
| **Styling** | NativeWind / StyleSheet | `4.2+` | Consistent utility-first dark styling matching web tokens |
| **Icons** | `lucide-react-native` | `1.27+` | Consistent SVG icons |
| **Toast Feedback**| `react-native-toast-message`| `2.4+` | Animated toast notifications |

---

## 4. Architecture & Mobile Directory Layout

### 4.1 File-Based Routing with Expo Router

The app utilizes Expo Router under `src/app/`:
```
src/app/
├── _layout.tsx                 # Root layout (QueryClient, AuthProvider, ToastConfig)
├── index.tsx                   # Brand splash / onboarding gateway
├── (auth)/                     # Unauthenticated auth group
│   ├── _layout.tsx             # Stack navigator
│   ├── login.tsx               # Login screen
│   └── reset-password.tsx      # Forced password reset gate
├── (tabs)/                     # Protected bottom tabs group
│   ├── _layout.tsx             # Tab bar with unread notification badges
│   ├── index.tsx               # Today's schedule tab
│   ├── calendar.tsx            # Term calendar tab
│   ├── reports.tsx             # Class rep reporting tab
│   ├── notifications.tsx       # In-app notifications inbox tab
│   └── profile.tsx             # Profile and preferences tab
└── sessions/
    └── [id].tsx                # Deep session detail & quick action route
```

### 4.2 Layered Architecture

To keep route files thin and code easily maintainable, the codebase follows strict separation:
- **Routes (`src/app/`)**: Route handlers that parse route params, configure header options, and render screen components.
- **Screens (`src/screens/`)**: High-level visual screens composing headers, lists, and bottom sheets.
- **Components (`src/components/`)**: Shared UI primitives (`Button`, `Card`, `Badge`, `Input`) and feature bottom sheets.
- **API (`src/api/`)**: Domain-specific API service modules (`authAPI.ts`, `schedulesAPI.ts`, `venuesAPI.ts`, `reportingAPI.ts`, `notificationsAPI.ts`).
- **Context (`src/context/`)**: Centralized `AuthContext.tsx` handling token hydration, profile caching, and push sync.

### 4.3 Bottom Sheets Design Paradigm

On mobile, contextual actions, forms, confirmations, and detail inspections are implemented as **Bottom Sheets** (anchored to the bottom of the screen) rather than centered web modals:
- Anchored to thumb reach for comfortable one-handed use.
- Uses `react-native-gesture-handler` and smooth backdrop animations.
- Automatically handles keyboard avoiding behavior for input fields.

---

## 5. Feature-by-Feature Implementation Guide

### 5.1 Authentication, Hydration & Security

- **Login Screen (`src/screens/auth/LoginScreen.tsx`)**:
  - Authenticates students via Matriculation Number (e.g., `NSUK/NAS/CSC/21/001`) and staff via Staff ID (e.g., `STF/CMP/012`).
  - Passes credentials to `POST /api/auth/login/`.
  - Encrypts and stores JWT `access` and `refresh` tokens using `expo-secure-store`.
  - Caches user profile data into local SQLite (`user_profile` table) for offline startup.
- **Forced Password Reset Gate (`src/screens/auth/ResetPasswordScreen.tsx`)**:
  - Newly seeded accounts have `requires_password_reset = true`.
  - The navigation gate locks tabs and redirects the user to `/reset-password`.
  - Calling `POST /api/auth/password-reset/` updates the password and unlocks the app.
- **Automatic Token Refresh**:
  - `src/api/apiClient.ts` intercepts `401 Unauthorized` responses.
  - Queues pending requests and calls `POST /api/auth/token/refresh/`.
  - Replays queued requests with the new access token. If refresh fails, securely clears tokens and returns to login.

---

### 5.2 Today's Schedule Timeline (`/today`)

- **Today Screen (`src/screens/today/TodayScreen.tsx`)**:
  - Chronological timeline of the user's scheduled lecture sessions for today.
  - **Dynamic Status Badges**:
    - `Upcoming`: Lecture scheduled later today.
    - `In Progress`: Lecture currently ongoing.
    - `Past`: Lecture whose time has ended, displayed in subtle gray (`#71717A`).
    - `Shifted`: Shifted session displayed in amber (`#F59E0B`) with an updated room indicator.
    - `Cancelled`: Cancelled lecture highlighted in red (`#EF4444`).
  - **Pull-to-Refresh**: Fetches live sessions from `GET /api/scheduling/sessions/` while falling back gracefully to SQLite cache if offline.

---

### 5.3 Term Calendar & Week Navigation (`/calendar`)

- **Calendar Screen (`src/screens/calendar/CalendarScreen.tsx`)**:
  - Week selector horizontal strip (Week 1 to Week 15+).
  - Weekday tab pills (Monday through Friday).
  - Displays lecture cards with course code, title, room code, capacity, and lecturer name.
  - Tapping a session card navigates to `/sessions/[id]`.
  - `ScheduleFilterBottomSheet.tsx`: Allows filtering by course level or target academic program.

---

### 5.4 Session Details & Real-Time Lecturer Actions (`/sessions/[id]`)

- **Session Detail Screen (`src/screens/sessions/SessionDetailScreen.tsx`)**:
  - Detailed course overview: Course Code, Course Title, Level, Course Type (Lecture / Practical), Assigned Venue, Room Capacity, and Assigned Lecturers.
  - Current session status badge.

#### 5.4.1 Real-Time Lecture Shifting Bottom Sheet (`ShiftLectureBottomSheet.tsx`)
Lecturers can shift an upcoming lecture instance to a new slot or venue in real-time:
1. **Course-Scoped Venue Selection**: Queries venues allowed for the course's department and type (`GET /api/venues/venues/?course=...`).
2. **Real-Time Availability Check**: As soon as a venue and day are picked, calls `GET /api/venues/{id}/availability/` to retrieve standard 2-hour slots free of collisions.
3. **Smart Weekday Filtering**:
   - **Single Session Shift**: Only displays weekdays that are yet to come (today or future weekdays). Past days of the week are strictly hidden.
   - **Recurring Change**: Toggling "Recurring Change" makes all 5 weekdays (Monday through Friday) available for term-wide updates.
4. **Execution & Push Alerts**:
   - Submits `PATCH /api/scheduling/sessions/{id}/` with the new date, slot, and venue.
   - The initiating lecturer receives a confirmation toast.
   - All assigned co-lecturers, class reps, and enrolled students receive high-priority push notifications and in-app alerts.

#### 5.4.2 Lecture Cancellation (`CancelLectureBottomSheet.tsx`)
Allows a lecturer to cancel a specific lecture instance. Prompts for a cancellation reason and notifies students immediately.

#### 5.4.3 Recurring Shift Discrepancies
If a lecturer requests a recurring weekly shift, the action is submitted as a `DiscrepancyRequest` routed to the department administrator for formal approval.

---

### 5.5 Class Representative Reporting Suite (`/reports`)

Authorized class representatives (`user.is_class_rep === true`) use this suite to audit and report whether lectures held as scheduled.

#### 5.5.1 The 30-Minute Post-Lecture Reporting Window
The reporting window is enforced by the backend and tracked by the mobile app:
$$\text{Window Start} = \text{Session Start Time}$$
$$\text{Window End} = \text{Session End Time} + \mathbf{30 \text{ minutes}}$$
- If `now < Window Start`, the report action is disabled.
- If `now > Window End`, the reporting window is closed.
- During the open window, the session card displays an active green badge: **"Reporting window open"**.

#### 5.5.2 Tab Badge Notification Indicator
When one or more unreported sessions have active, open reporting windows, a **numbered badge indicator** appears on the "Reports" bottom tab icon, alerting the class rep to submit their audit before the window expires.

#### 5.5.3 Submit Report Bottom Sheet & Validation Rules (`SubmitReportBottomSheet.tsx`)
- **"Lecture was held" Toggle**: Default is **OFF**.
- **Reason & Notes Field**:
  - When toggle is **OFF** (lecture did not hold): The reason field is **strictly required**.
  - When toggle is **ON** (lecture held): The notes field is optional and disabled.
- **Submission Feedback**:
  - Displays an animated loading spinner on the submit button.
  - Surfaces a toast confirming report status.
  - Automatically updates the session badge to **"Reported"** and moves it from the "To Report" tab to the "Reported" history tab.

---

### 5.6 Lecturer Dispute & Clarification Response Flow

- When a class rep marks a lecture as `not_held`, the assigned lecturer receives an alert.
- In the Reports tab, lecturers can review the report details and submitted reason notes.
- **Lecturer Response Bottom Sheet (`LecturerResponseBottomSheet.tsx`)**:
  - Allows the lecturer to enter clarification remarks (e.g., explaining that the lecture was rescheduled with prior notice).
  - Submits to `POST /api/reporting/disputes/`, routing the thread to the department administrator.

---

### 5.7 Notifications Center & FCM Push Alerts (`/notifications`)

- **Notifications Screen (`src/screens/notifications/NotificationsScreen.tsx`)**:
  - Inbox of in-app alerts: `SESSION_SHIFTED`, `LECTURE_CANCELLED`, `REPORT_WINDOW_OPEN`, `DISCREPANCY_APPROVAL`.
  - Read vs unread indicator with unread count badge on the tab bar.
  - One-click "Mark All as Read" (`POST /api/notifications/inbox/mark-all-read/`).
- **Notification Detail Bottom Sheet (`NotificationDetailBottomSheet.tsx`)**:
  - Displays full message details with action buttons deep linking directly to the affected session.
- **Push Notification Service (`src/services/notificationService.ts`)**:
  - Registers device push tokens via Firebase Cloud Messaging (FCM).
  - Dispatches token to `POST /api/notifications/devices/` on login.
  - Handles foreground, background, and notification tap events.

---

### 5.8 Profile, Push Settings & Account Management (`/profile`)

- **Profile Screen (`src/screens/profile/ProfileScreen.tsx`)**:
  - User identity header with role badge (`Student`, `Class Rep`, `Lecturer`).
  - Academic metadata (Department, Program, Study Level, Staff ID, Matric Number).
  - Push notification toggle with OS permission prompts.
  - `LogoutConfirmBottomSheet.tsx`: Safe confirmation dialog that unregisters device tokens, clears `expo-secure-store`, and wipes cached session state.

---

### 5.9 Delivery Performance Analytics (`/analytics`)

- Displays personalized attendance and delivery compliance metrics for lecturers and class reps:
  - Total assigned hours vs delivered hours.
  - Percentage of lectures verified as held.
  - Historical delivery trends across academic weeks.

---

## 6. Offline Resilience, Storage & Caching Layer

The mobile application is built to function reliably in low-connectivity campus environments:

```
┌────────────────────────────────────────────────────────┐
│                   NETWORK REQUEST                      │
│            (TanStack Query Cache Check)                │
└───────────┬────────────────────────────────┬───────────┘
            │                                │
    Online  ▼                        Offline ▼
┌────────────────────────┐      ┌────────────────────────┐
│  REST API (apiClient)  │      │  SQLite DB (localDB)   │
│  - Bearer Token Auth   │      │  - user_profile table  │
│  - Automatic Refresh   │      │  - offline_cache table │
└───────────┬────────────┘      └────────────┬───────────┘
            │                                │
            ▼ Write-Through                  │ Read-Fallback
┌────────────────────────────────────────────▼───────────┐
│                    MOBILE UI STATE                     │
│         Consistent, Zero-Flicker Timetable View        │
└────────────────────────────────────────────────────────┘
```

1. **Encrypted Token Vault (`secureStore.ts`)**: Stores access and refresh tokens using `expo-secure-store` (backed by Android KeyStore and iOS Keychain). Tokens are never exposed to insecure storage.
2. **Local SQLite Database (`db.ts`)**: Uses `expo-sqlite` to maintain:
   - `user_profile`: Cached identity and role flags for immediate startup rendering.
   - `offline_cache`: Key-value cache storing the user's latest timetable sessions. If the network is unavailable, the app loads previously fetched schedules seamlessly.

---

## 7. Design System, Theme Tokens & Mobile UX Standards

The mobile app follows a polished, high-contrast dark theme configured in `src/theme/`:

### 7.1 Color Tokens (`src/theme/colors.ts`)

| Token | Hex Value | Semantic Role |
|---|---|---|
| `background` | `#09090b` | Main app canvas background |
| `surface` | `#121214` | Card, container, and sheet surface |
| `surfaceRaised` | `#18181b` | Input fields, active pills, and elevated tiles |
| `border` | `#27272a` | Container boundaries and dividers |
| `primary` | `#10B981` | Emerald brand accent, active tabs, buttons |
| `warning` | `#F59E0B` | Shifted session highlight, reporting warnings |
| `danger` | `#EF4444` | Cancelled lecture badge, destructive actions |
| `textMain` | `#FAFAFA` | High-contrast primary headers and body text |
| `textMuted` | `#A1A1AA` | Secondary labels, descriptions, room codes |
| `textSubtle` | `#71717A` | Inactive icons, timestamps, past lecture tags |

### 7.2 Mobile UX Invariants
- **Comfortable Touch Targets**: All interactive elements maintain a minimum $44 \times 44$ pt touch area.
- **Safe Area Insets**: Respects device notches, dynamic islands, and home indicator bars via `react-native-safe-area-context`.
- **Keyboard Handling**: Form sheets use `KeyboardAvoidingView` with automatic scroll offsets.

---

## 8. Installation, Environment Setup & Running Guide

### 8.1 Prerequisites
- **Node.js**: Version `20.x` or higher
- **Package Manager**: `npm` or `yarn`
- **Expo CLI**: Installed globally or invoked via `npx expo`
- **Mobile Emulator / Device**:
  - Android Studio with Android Virtual Device (AVD), or
  - Xcode with iOS Simulator (macOS only), or
  - Physical device running the **Expo Go** application.

### 8.2 Local Development Server

1. **Enter the mobile application directory**:
   ```bash
   cd TimeMapper/TimeMap_mobile/app
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   Create a `.env` file in `TimeMap_mobile/app/`:
   ```env
   EXPO_PUBLIC_API_URL=http://<YOUR_LOCAL_IP>:8000/api
   ```
   *Note: When testing on a physical device or emulator, replace `localhost` with your workstation's LAN IP address (e.g. `192.168.1.100`).*

4. **Start the Expo development server**:
   ```bash
   npx expo start
   ```

### 8.3 Android Emulator & iOS Simulator Setup

- **Launch on Android Emulator**:
  Press `a` in the terminal, or run:
  ```bash
  npm run android
  ```
- **Launch on iOS Simulator** (macOS only):
  Press `i` in the terminal, or run:
  ```bash
  npm run ios
  ```
- **Scan with Physical Device**:
  Open the Expo Go app on your phone and scan the terminal QR code.

### 8.4 Building Standalone APK / Production Bundles (EAS)

To produce production binaries using Expo Application Services (EAS):

1. **Install EAS CLI**:
   ```bash
   npm install -g eas-cli
   eas login
   ```

2. **Configure project**:
   ```bash
   eas build:configure
   ```

3. **Build Android APK (Preview/Testing)**:
   ```bash
   eas build -p android --profile preview
   ```

4. **Build Production Release**:
   ```bash
   eas build -p android --profile production
   eas build -p ios --profile production
   ```

---

## 9. Linting, Type Checking & Quality Verification

To verify code quality and TypeScript compilation:

- **Run TypeScript Compiler**:
  ```bash
  npx tsc --noEmit
  ```
- **Run ESLint**:
  ```bash
  npm run lint
  ```
