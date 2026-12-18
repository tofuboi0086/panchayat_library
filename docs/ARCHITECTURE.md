# Architecture — Gram Library Manager

## System Diagram

```mermaid
flowchart TD
  UI["index.html + css/style.css (9 Tabs)"] --> APP["js/app.js (Router, Export/Import, Settings)"]
  APP --> DASH["js/dashboard.js (KPIs, SVG Bar Charts, Impact Indicators)"]
  APP --> CAT["js/catalogue.js (Search, Filters, CRUD, Print Labels)"]
  APP --> MEM["js/members.js (Member Register, Loan History)"]
  APP --> CIRC["js/circulation.js (Issue, Return, Overdue Rules)"]
  APP --> VIS["js/visits.js (Quick Walk-in Visit Counter)"]
  APP --> SES["js/sessions.js (Community Events & Attendance)"]
  APP --> ACC["js/accessibility.js (10-Item Readiness Checklist)"]
  APP --> I18N["js/i18n.js (English / Kannada Labels)"]

  CAT --> STORE["js/storage.js (localStorage 'gpl.v1', CSV/JSON, Sample Seeder)"]
  MEM --> STORE
  CIRC --> STORE
  VIS --> STORE
  SES --> STORE
  ACC --> STORE
  DASH --> STORE
  STORE --> LS[("Browser localStorage ('gpl.v1')")]
```

## Data Model

Stored as one JSON object under `localStorage` key `"gpl.v1"`:

- **Book**: `{ id, title, author, subject, language, shelf, copies, available }`
- **Member**: `{ id, name, ageGroup, gender, group, joinedOn }`
- **Loan**: `{ id, bookId, memberId, issuedOn, dueOn, returnedOn }` (`returnedOn` is `null` until returned)
- **Visit**: `{ id, date, slot, group, gender }` (`slot` is `"Morning"` or `"Evening"`)
- **Session**: `{ id, date, title, type, women, children, farmers, others }`
- **Accessibility**: `{ ramp, seating, lighting, water, women_seating, children_corner, power_backup, internet, hours_board, evening_timings }` (booleans)
- **Settings**: `{ libraryName, panchayatName, openingHours, loanDays, maxBooksPerMember }`

## JavaScript Modules (One-Line Summary Each)

- `js/storage.js`: Saves/loads data in `localStorage` (`"gpl.v1"`), parses/exports CSV & JSON, and generates fictional sample data offline.
- `js/catalogue.js`: Searches books by title/author/subject, filters by subject/language/availability, manages book records, and formats printable accession labels.
- `js/members.js`: Registers, edits, and searches library members and displays each member's active and past loans.
- `js/circulation.js`: Enforces borrowing rules (available copies > 0, max active books), sets automatic due dates, processes returns, and lists overdue books.
- `js/visits.js`: Provides a one-tap walk-in visit counter (slot, group, gender) without requiring member lookup.
- `js/sessions.js`: Records reading clubs, story hours, awareness talks, and exam guidance sessions with attendance counts.
- `js/accessibility.js`: Tracks 10 physical and operational readiness items, computes a score out of 10, and summarizes missing items.
- `js/dashboard.js`: Computes KPIs, renders plain-SVG bar charts, and calculates Women's share and Evening visits share impact indicators.
- `js/i18n.js`: Holds English and unreviewed Kannada label dictionaries and toggles the navigation language.
- `js/app.js`: Coordinates tab navigation, notifications, CSV/JSON import-export, sample/clear controls, and library settings.
