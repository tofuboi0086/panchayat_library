# Manual Testing Checklist — Gram Library Manager

Instructions for the team: Open `index.html` in a browser (and also test on a mobile screen width), follow each test below, and fill in **Actual result** and **Pass/Fail** during verification.

| # | Test | Steps | Expected Result | Actual Result | Pass/Fail |
|---|------|-------|-----------------|---------------|-----------|
| 1 | Open app offline (`file://`) | Double-click `index.html` to open in Chrome/Edge with Wi-Fi turned off. | Dashboard loads with `SAMPLE DATA` banner, 5 KPI cards, 5 bar charts, and 2 impact indicators. | | |
| 2 | Catalogue search (title/author/subject) | Go to **Catalogue**, type `Kuvempu`, then `Agriculture`, then `Malgudi`. | Matching books appear immediately; count updates accurately. | | |
| 3 | Catalogue filters | Filter by Subject = `Children`, Language = `Kannada`, Availability = `Available now`. | Only available Kannada children's books are shown. | | |
| 4 | Add, edit, and delete book | Add a test book, edit its shelf, then delete it. | New accession ID (`GPL-0041`) is created, edit persists after reload, delete removes it. | | |
| 5 | Print accession labels | Click **Print Accession Labels** in **Catalogue**, then click **Print Sheet**. | Printable grid of accession IDs and book titles opens without navigation clutter. | | |
| 6 | Register member & view loans | Go to **Members**, add a new member, then click **Loans** on an existing member. | New member (`M-016`) saves; active and past loans display clearly. | | |
| 7 | Issue & max-book limit | Go to **Issue / Return**, issue 2 books to one member, then try issuing a 3rd book. | First 2 succeed with auto due date (+14 days); 3rd is blocked with a clear error message. | | |
| 8 | Zero-copy issue block | Try to select or issue a book with `0 avail` copies. | Book option is disabled / issuing is blocked with an error message. | | |
| 9 | Return book & overdue list | Click **Return** on an overdue loan in **Issue / Return**. | Loan disappears from active/overdue lists and available copies increase by 1. | | |
| 10 | Quick visit logging | Go to **Visits**, choose `Evening`, `Farmer`, `Female`, click **Log Visit**. | Visit appears at top of Recent Visits and Dashboard visit counts update. | | |
| 11 | Participation session logging | Go to **Sessions**, enter title, type, and attendance counts, click **Save Session**. | Session appears in the table with correct total attendance. | | |
| 12 | Accessibility checklist | Go to **Accessibility**, toggle 2 checkboxes. | Score out of 10 updates immediately and missing items summary updates. | | |
| 13 | CSV export & import | Go to **Reports / Export**, export Books CSV, then import `data/sample_books.csv`. | `books.csv` downloads cleanly; importing CSV adds/updates rows with confirmation message. | | |
| 14 | JSON backup, clear & restore | Download JSON backup, click **Clear All Data**, then restore the JSON file. | Clear sets all counts to 0; restoring brings back all previous books, members, loans, and visits. | | |
| 15 | Bilingual toggle | Click **ಕನ್ನಡ / EN** in the header. | Main navigation labels switch between English and Kannada. | | |
| 16 | Automated logic suite | Open `tests/tests.html` in a browser. | All 16 checks show green `PASS` badges. | | |
