# Gram Library Manager

A simple, offline-first web prototype built for our second-year ECE Community Project at **RNS Institute of Technology, Bengaluru**:  
**"Creation of a Panchayat Library: A Hybrid (Print + Digital) Library Model with Searchable Catalogue and Usage Tracking for a Gram Panchayat near Bengaluru."**

## Gaps Addressed in Karnataka Gram Panchayat Libraries

Field studies of rural Gram Panchayat libraries highlight five recurring gaps that this prototype targets:

1. **No cataloguing tools**: Librarians and visitors cannot quickly check which books exist or whether a copy is available.
2. **No usage data**: Paper registers make it hard to track monthly borrowing, popular subjects, or walk-in footfall.
3. **Short opening hours**: Daytime-only hours exclude daily-wage workers, farmers, and many women; tracking **Evening visits share** helps justify evening timings.
4. **Low participation of women and farmers**: Highlighting **Women's share of visits and loans** plus community **Sessions** (agriculture talks, women's reading clubs, children's story hours) helps measure inclusion.
5. **Low digital use**: Runs completely offline in any standard browser with spreadsheet (CSV) export and a readiness checklist tracking power backup and internet availability.

## Features

- **Dashboard**: 5 KPIs, 5 plain-SVG bar charts (no external chart library), and plain-English explanations of impact indicators.
- **Book Catalogue**: Instant combined search (title, author, subject, accession ID), filters (subject, language, availability), add/edit/delete, and printable accession labels.
- **Members & Circulation**: Member register (`M-001`), borrowing history, automatic due dates (default 14 days), max-books limit (default 2), zero-copy guard, one-click return, and overdue list with days late.
- **Visits, Sessions & Accessibility**: One-tap walk-in visit counter, community event attendance tracker, and 10-point physical readiness checklist.
- **Offline Backup**: Export books, members, loans, and visits to CSV; import books CSV; full JSON backup/restore; Load Sample Data / Clear All Data controls.
- **Bilingual Toggle**: English / Kannada navigation labels (Kannada strings marked as unreviewed drafts).

## Screenshots

- `[Placeholder: Dashboard screenshot]`
- `[Placeholder: Catalogue & Printable Labels screenshot]`
- `[Placeholder: Issue / Return & Overdue List screenshot]`

## How to Run Locally

1. Download or clone this repository.
2. Double-click `index.html` to open it in any modern browser (Chrome, Edge, Firefox). No server, `npm`, or internet connection is required.
3. To run automated logic checks, open `tests/tests.html` in your browser.

## How to Host on GitHub Pages

1. Push the repository to GitHub (keep `index.html` and `.nojekyll` in the root folder).
2. Open **Settings -> Pages** on your GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. Open the published GitHub Pages URL shown at the top of the Pages settings.

## Limitations

- All data is stored inside a single browser's `localStorage` (`"gpl.v1"`). Clearing browser site data deletes records unless exported to CSV/JSON first.
- There is no multi-device sync, user login, or central database server.
- Currently tested only with fictional **SAMPLE DATA** (`data/sample_books.csv`, `data/sample_members.csv`, and generated demo loans/visits/sessions).

## Future Work

- Have a Kannada-speaking librarian review and refine the Kannada translations in `js/i18n.js`.
- Add a low-cost hardware visitor counter (IR/ultrasonic sensor with ESP32/Arduino) that exports daily counts into the Visits CSV format.
- Add periodic backup reminders and barcode/QR scanning for accession labels using a webcam or smartphone.

---

This prototype was developed with AI assistance (Google Antigravity) under the direction of the team, who selected the data, tested the software and wrote the documentation.
