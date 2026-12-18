/* js/app.js
   Main application controller: tab routing, header updates, Reports/Export, and Settings/About. */

window.GPL = window.GPL || {};

(function (GPL) {
  var data = GPL.storage.loadData();
  var activeTab = "dashboard";
  var currentLang = "en";

  function notify(msg, isError) {
    var box = document.getElementById("status-message");
    box.textContent = msg;
    box.className = isError ? "notice notice-error" : "notice";
    box.hidden = false;
  }

  function clearNotify() {
    var box = document.getElementById("status-message");
    box.hidden = true;
    box.textContent = "";
  }

  function downloadText(filename, content, mime) {
    var blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function saveAndRefresh() {
    GPL.storage.saveData(data);
    updateChrome();
    renderActiveTab();
  }

  function updateChrome() {
    document.getElementById("header-lib-name").textContent = data.settings.libraryName || "Gram Library Manager";
    document.getElementById("header-panchayat-name").textContent = data.settings.panchayatName || "";
    document.getElementById("sample-badge").hidden = !data.isSampleData;
    document.getElementById("sample-banner").hidden = !data.isSampleData;
  }

  function importBooksFromCSVText(csvText) {
    var rows = GPL.storage.parseCSV(csvText);
    if (rows.length === 0) throw new Error("CSV file has no book rows.");
    var added = 0;
    var updated = 0;

    rows.forEach(function (r) {
      if (!r.title || !r.author) return;
      var copies = Math.max(1, parseInt(r.copies, 10) || 1);
      var available = r.available !== "" && r.available !== undefined
        ? Math.min(copies, Math.max(0, parseInt(r.available, 10) || 0))
        : copies;
      var existing = r.id ? data.books.find(function (b) { return b.id === r.id; }) : null;

      if (existing) {
        existing.title = r.title;
        existing.author = r.author;
        existing.subject = r.subject || existing.subject;
        existing.language = r.language || existing.language;
        existing.shelf = r.shelf || existing.shelf;
        existing.copies = copies;
        existing.available = available;
        updated++;
      } else {
        data.books.push({
          id: r.id || GPL.catalogue.nextBookId(data.books),
          title: r.title,
          author: r.author,
          subject: r.subject || GPL.storage.SUBJECTS[0],
          language: r.language || GPL.storage.LANGUAGES[0],
          shelf: r.shelf || "A-1",
          copies: copies,
          available: available
        });
        added++;
      }
    });

    data.isSampleData = false;
    return { added: added, updated: updated };
  }

  function renderReports(container) {
    container.innerHTML =
      '<div class="card">' +
        '<h2>Export Data to Spreadsheet (CSV)</h2>' +
        '<p class="muted">Download library tables as CSV files so they open directly in Excel or LibreOffice Calc.</p>' +
        '<div class="btn-group">' +
          '<button type="button" id="exp-books" class="btn">Export Books CSV</button>' +
          '<button type="button" id="exp-members" class="btn">Export Members CSV</button>' +
          '<button type="button" id="exp-loans" class="btn">Export Loans CSV</button>' +
          '<button type="button" id="exp-visits" class="btn">Export Visits CSV</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h3>Import Books from CSV</h3>' +
        '<p class="muted">Columns expected: <code>id,title,author,subject,language,shelf,copies,available</code> (you can test with <code>data/sample_books.csv</code>).</p>' +
        '<div class="form-row">' +
          '<label for="imp-books-csv">Choose Books CSV File</label>' +
          '<input id="imp-books-csv" type="file" accept=".csv,text/csv">' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h3>Full Backup &amp; Restore (JSON)</h3>' +
        '<p class="muted">Save everything (books, members, loans, visits, sessions, settings) into one JSON file or restore from a saved backup.</p>' +
        '<div class="btn-group" style="margin-bottom:12px;">' +
          '<button type="button" id="exp-json" class="btn">Download Full JSON Backup</button>' +
        '</div>' +
        '<div class="form-row">' +
          '<label for="imp-json">Restore from JSON Backup</label>' +
          '<input id="imp-json" type="file" accept=".json,application/json">' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h3>Demo &amp; Reset Controls</h3>' +
        '<div class="btn-group">' +
          '<button type="button" id="btn-load-sample" class="btn btn-secondary">Load Sample Data</button>' +
          '<button type="button" id="btn-clear-all" class="btn btn-danger">Clear All Data</button>' +
        '</div>' +
      '</div>';

    document.getElementById("exp-books").onclick = function () {
      var csv = GPL.storage.toCSV(data.books, ["id", "title", "author", "subject", "language", "shelf", "copies", "available"]);
      downloadText("books.csv", csv, "text/csv;charset=utf-8");
      notify("Exported " + data.books.length + " books to books.csv.");
    };

    document.getElementById("exp-members").onclick = function () {
      var csv = GPL.storage.toCSV(data.members, ["id", "name", "ageGroup", "gender", "group", "joinedOn"]);
      downloadText("members.csv", csv, "text/csv;charset=utf-8");
      notify("Exported " + data.members.length + " members to members.csv.");
    };

    document.getElementById("exp-loans").onclick = function () {
      var csv = GPL.storage.toCSV(data.loans, ["id", "bookId", "memberId", "issuedOn", "dueOn", "returnedOn"]);
      downloadText("loans.csv", csv, "text/csv;charset=utf-8");
      notify("Exported " + data.loans.length + " loans to loans.csv.");
    };

    document.getElementById("exp-visits").onclick = function () {
      var csv = GPL.storage.toCSV(data.visits, ["id", "date", "slot", "group", "gender"]);
      downloadText("visits.csv", csv, "text/csv;charset=utf-8");
      notify("Exported " + data.visits.length + " visits to visits.csv.");
    };

    document.getElementById("exp-json").onclick = function () {
      downloadText("gram-library-backup.json", GPL.storage.exportJSON(data), "application/json;charset=utf-8");
      notify("Downloaded full JSON backup.");
    };

    document.getElementById("imp-books-csv").onchange = function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var res = importBooksFromCSVText(reader.result);
          notify("Imported books CSV: " + res.added + " added, " + res.updated + " updated.");
          saveAndRefresh();
        } catch (err) {
          notify(err.message, true);
        }
      };
      reader.readAsText(file);
    };

    document.getElementById("imp-json").onchange = function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          data = GPL.storage.importJSON(reader.result);
          notify("Restored library data from JSON backup.");
          saveAndRefresh();
        } catch (err) {
          notify("Invalid JSON backup: " + err.message, true);
        }
      };
      reader.readAsText(file);
    };

    document.getElementById("btn-load-sample").onclick = function () {
      if (!window.confirm("Replace current data with fictional sample data?")) return;
      data = GPL.storage.createSampleData();
      notify("Loaded fictional sample data.");
      saveAndRefresh();
    };

    document.getElementById("btn-clear-all").onclick = function () {
      if (!window.confirm("Clear ALL books, members, loans, visits, and sessions? This cannot be undone unless you have a backup.")) return;
      data = GPL.storage.createEmptyData();
      notify("Cleared all records. Ready for fresh library data.");
      saveAndRefresh();
    };
  }

  function renderSettings(container) {
    var esc = GPL.escapeHTML;
    var s = data.settings;

    container.innerHTML =
      '<div class="card">' +
        '<h2>Library Settings</h2>' +
        '<form id="settings-form">' +
          '<div class="form-grid">' +
            '<div class="form-row">' +
              '<label for="set-libname">Library Name</label>' +
              '<input id="set-libname" required value="' + esc(s.libraryName) + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="set-panchayat">Gram Panchayat Name</label>' +
              '<input id="set-panchayat" required value="' + esc(s.panchayatName) + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="set-hours">Opening Hours Display</label>' +
              '<input id="set-hours" value="' + esc(s.openingHours) + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="set-loandays">Default Loan Period (Days)</label>' +
              '<input id="set-loandays" type="number" min="1" max="90" value="' + Number(s.loanDays) + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="set-maxbooks">Max Active Books Per Member</label>' +
              '<input id="set-maxbooks" type="number" min="1" max="10" value="' + Number(s.maxBooksPerMember) + '">' +
            '</div>' +
          '</div>' +
          '<button type="submit" class="btn">Save Settings</button>' +
        '</form>' +
      '</div>' +

      '<div class="card">' +
        '<h3>About This Prototype</h3>' +
        '<p><strong>Gram Library Manager</strong> is a student working prototype built by second-year Electronics &amp; Communication Engineering (ECE) students at <strong>RNS Institute of Technology, Bengaluru</strong> for the community project: <em>"Creation of a Panchayat Library: A Hybrid (Print + Digital) Library Model with Searchable Catalogue and Usage Tracking for a Gram Panchayat near Bengaluru"</em>.</p>' +
        '<p><strong>Sample Data Notice:</strong> All pre-loaded books, members, loans, visits, and sessions are fictional sample data created only to test and demonstrate the software.</p>' +
        '<p><strong>Privacy Note:</strong> This app runs 100% offline in your browser. All data is saved locally in <code>localStorage</code> under key <code>gpl.v1</code>. No analytics, tracking, external APIs, or servers are used, and no real personal data is collected.</p>' +
      '</div>';

    document.getElementById("settings-form").onsubmit = function (e) {
      e.preventDefault();
      data.settings.libraryName = document.getElementById("set-libname").value.trim() || "Gram Library Manager";
      data.settings.panchayatName = document.getElementById("set-panchayat").value.trim();
      data.settings.openingHours = document.getElementById("set-hours").value.trim();
      data.settings.loanDays = Math.max(1, parseInt(document.getElementById("set-loandays").value, 10) || 14);
      data.settings.maxBooksPerMember = Math.max(1, parseInt(document.getElementById("set-maxbooks").value, 10) || 2);
      notify("Saved library settings.");
      saveAndRefresh();
    };
  }

  function renderActiveTab() {
    var tabs = ["dashboard", "catalogue", "members", "circulation", "visits", "sessions", "accessibility", "reports", "settings"];
    tabs.forEach(function (t) {
      var panel = document.getElementById("tab-" + t);
      panel.hidden = (t !== activeTab);
    });

    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === activeTab);
    });

    var container = document.getElementById("tab-" + activeTab);
    if (activeTab === "dashboard") GPL.dashboard.renderDashboard(container, data);
    else if (activeTab === "catalogue") GPL.catalogue.renderCatalogue(container, data, saveAndRefresh, notify);
    else if (activeTab === "members") GPL.members.renderMembers(container, data, saveAndRefresh, notify);
    else if (activeTab === "circulation") GPL.circulation.renderCirculation(container, data, saveAndRefresh, notify);
    else if (activeTab === "visits") GPL.visits.renderVisits(container, data, saveAndRefresh, notify);
    else if (activeTab === "sessions") GPL.sessions.renderSessions(container, data, saveAndRefresh, notify);
    else if (activeTab === "accessibility") GPL.accessibility.renderAccessibility(container, data, saveAndRefresh);
    else if (activeTab === "reports") renderReports(container);
    else if (activeTab === "settings") renderSettings(container);
  }

  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    btn.onclick = function () {
      activeTab = btn.getAttribute("data-tab");
      clearNotify();
      renderActiveTab();
    };
  });

  document.getElementById("lang-toggle").onclick = function () {
    currentLang = currentLang === "en" ? "kn" : "en";
    GPL.i18n.applyLanguage(currentLang);
  };

  GPL.app = {
    importBooksFromCSVText: importBooksFromCSVText
  };

  updateChrome();
  GPL.i18n.applyLanguage(currentLang);
  renderActiveTab();
})(window.GPL);
