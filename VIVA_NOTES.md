# Viva Questions & Short Answers — Gram Library Manager

1. **Why did you build a static web app instead of a Python/Node backend with a database?**  
   Many Gram Panchayat libraries have one basic PC and unreliable internet. A static HTML/CSS/JS app works immediately by opening `index.html`, needs zero installation or server maintenance, and can also be hosted free on GitHub Pages.

2. **Why use `localStorage` instead of MySQL or Firebase?**  
   `localStorage` works 100% offline with zero setup. Its limitation is that data stays inside one browser on one computer, so we added JSON backup and CSV export/import to move or back up records safely.

3. **What is the exact `localStorage` key and structure used?**  
   All data is stored as one JSON string under key `"gpl.v1"`, containing `settings`, `books`, `members`, `loans`, `visits`, `sessions`, `accessibility`, and an `isSampleData` flag.

4. **How does `index.html` work over `file://` without CORS errors?**  
   We use plain `<script src="...">` tags attached to a shared `window.GPL` object instead of ES modules (`type="module"`), and we do not call `fetch()` on local CSV files.

5. **How does book search work?**  
   `GPL.catalogue.filterBooks()` converts the query to lowercase and checks if it appears in the combined string of `title + author + subject + id`, then applies exact dropdown filters for subject, language, and availability.

6. **How do you prevent issuing a book when no copies are available?**  
   Before creating a loan, `issueBook()` checks `book.available <= 0` and throws a validation error. The dropdown also disables out-of-stock books in the UI.

7. **How is the maximum books per member limit enforced?**  
   `issueBook()` counts loans where `loan.memberId === memberId && loan.returnedOn === null`. If that count is `>= settings.maxBooksPerMember` (default 2), issuing is blocked.

8. **How are due dates and overdue days calculated?**  
   `calculateDueDate(issuedOn, loanDays)` adds `loanDays` (default 14) to the issue date in `YYYY-MM-DD` format. `getDaysLate(dueOn, today)` subtracts `dueOn` from `today` in milliseconds and divides by `86,400,000` (`1000 * 60 * 60 * 24`), returning `0` if not yet past due.

9. **What happens when a book is returned?**  
   `returnBook()` sets `loan.returnedOn` to today's date (never deleting the loan, so borrowing history stays intact) and increments `book.available` by 1 up to `book.copies`.

10. **Why not delete a book that is currently issued?**  
    Deleting an active book would leave orphaned loan records pointing to a missing book ID, so `deleteBook()` blocks deletion while any loan for that book has `returnedOn === null`.

11. **How are the bar charts drawn without Chart.js or any CDN?**  
    `renderBarChart()` in `js/dashboard.js` computes each bar's width as a percentage of the maximum value and draws simple inline `<svg><rect width="X%" .../></svg>` bars inside a CSS grid.

12. **How is "Women's share of visits and loans" computed?**  
    We count walk-in visits where `gender === "Female"` divided by total visits, and loans where the borrower's member record has `gender === "Female"` divided by total loans (plus the combined share across both).

13. **How is "Evening visits share" computed, and why does it matter?**  
    It is `(evening visits / total visits) * 100`. Field surveys show daytime-only library hours exclude workers and women; high evening share gives the Panchayat evidence to keep evening hours open.

14. **Why does the Visits form not ask for a Member ID?**  
    Many villagers walk in only to read newspapers or attend a session without borrowing books. A one-tap anonymous counter (Slot + Group + Gender) makes logging fast and avoids discouraging casual visitors.

15. **How does CSV export handle book titles containing commas or quotes?**  
    `escapeCSV()` wraps fields containing `,`, `"`, or newlines in double quotes and doubles internal quotes (`""`), and `splitCSVLine()` parses quoted fields back cleanly.

16. **What are the main limitations of this prototype?**  
    Data lives only in one browser (clearing browser cache without exporting loses data), there is no multi-user authentication or sync across devices, and all demo figures are fictional sample data.

17. **What privacy precautions did you take?**  
    We do not collect phone numbers, Aadhaar numbers, addresses, or real villager identities in the demo. Everything runs locally on the device with zero analytics, tracking, or external servers.

18. **How would this scale to a real Gram Panchayat library?**  
    For a single Panchayat computer, exporting weekly JSON/CSV backups to a USB drive or Panchayat Google Drive is enough. For a taluk/district network of libraries, the `js/storage.js` functions could be swapped to talk to a lightweight backend API (such as SQLite + REST) without changing the UI modules.

19. **Since we are ECE students, what hardware could integrate with this software?**  
    We can place an IR beam-break or ultrasonic bidirectional visitor counter at the library door connected to an ESP32/Arduino. It can log timestamped Morning/Evening footfall to an SD card as a CSV file and import into Gram Library Manager, or use a barcode scanner on the printed accession labels to speed up Issue/Return.

20. **How did you test the software?**  
    We wrote 16 automated browser unit checks in `tests/tests.html` covering search, lending limits, overdue days, CSV round-trip, and impact indicators, plus a 16-item manual checklist in `TESTING.md`.
