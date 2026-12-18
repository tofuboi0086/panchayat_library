/* js/circulation.js
   Lending workflow: issue books, enforce maxBooksPerMember and available copies,
   calculate due dates, one-click return, and overdue tracking. */

window.GPL = window.GPL || {};

(function (GPL) {
  function calculateDueDate(issuedOn, loanDays) {
    var days = parseInt(loanDays, 10) || 14;
    return GPL.storage.addDaysISO(issuedOn, days);
  }

  function parseISODate(dateStr) {
    var p = dateStr.split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  // Positive integer when todayStr is strictly after dueOn, otherwise 0.
  function getDaysLate(dueOn, todayStr) {
    var today = todayStr || GPL.storage.todayISO();
    var diffMs = parseISODate(today) - parseISODate(dueOn);
    var days = Math.floor(diffMs / 86400000);
    return days > 0 ? days : 0;
  }

  function getOverdueLoans(data, todayStr) {
    var today = todayStr || GPL.storage.todayISO();
    return data.loans.filter(function (l) {
      return l.returnedOn === null && getDaysLate(l.dueOn, today) > 0;
    });
  }

  function nextLoanId(loans) {
    var maxNum = 0;
    loans.forEach(function (l) {
      var match = String(l.id || "").match(/(\d+)$/);
      if (match) {
        var n = parseInt(match[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return "L-" + String(maxNum + 1).padStart(3, "0");
  }

  function issueBook(data, memberId, bookId, todayStr) {
    var today = todayStr || GPL.storage.todayISO();
    var member = data.members.find(function (m) { return m.id === memberId; });
    if (!member) throw new Error("Please select a valid member.");

    var book = data.books.find(function (b) { return b.id === bookId; });
    if (!book) throw new Error("Please select a valid book.");

    if (Number(book.available) <= 0) {
      throw new Error("No copies of \"" + book.title + "\" are currently available.");
    }

    var activeCount = data.loans.filter(function (l) {
      return l.memberId === memberId && l.returnedOn === null;
    }).length;
    var maxAllowed = Number(data.settings.maxBooksPerMember) || 2;
    if (activeCount >= maxAllowed) {
      throw new Error(member.name + " already has " + activeCount + " active loans (limit is " + maxAllowed + ").");
    }

    var loan = {
      id: nextLoanId(data.loans),
      bookId: book.id,
      memberId: member.id,
      issuedOn: today,
      dueOn: calculateDueDate(today, data.settings.loanDays),
      returnedOn: null
    };
    book.available -= 1;
    data.loans.push(loan);
    return loan;
  }

  function returnBook(data, loanId, todayStr) {
    var today = todayStr || GPL.storage.todayISO();
    var loan = data.loans.find(function (l) { return l.id === loanId; });
    if (!loan) throw new Error("Loan record not found.");
    if (loan.returnedOn !== null) throw new Error("This book was already returned.");

    loan.returnedOn = today;
    var book = data.books.find(function (b) { return b.id === loan.bookId; });
    if (book && book.available < book.copies) {
      book.available += 1;
    }
    return loan;
  }

  function renderCirculation(container, data, onSave, notify) {
    var esc = GPL.escapeHTML;
    var today = GPL.storage.todayISO();
    var bookById = {};
    var memberById = {};
    data.books.forEach(function (b) { bookById[b.id] = b; });
    data.members.forEach(function (m) { memberById[m.id] = m; });

    var activeLoans = data.loans.filter(function (l) { return l.returnedOn === null; });
    var overdueLoans = getOverdueLoans(data, today);

    var memberOptions = data.members.map(function (m) {
      return '<option value="' + esc(m.id) + '">' + esc(m.id) + ' - ' + esc(m.name) + '</option>';
    }).join("");

    var bookOptions = data.books.map(function (b) {
      var label = b.id + " - " + b.title + " (" + b.available + " avail)";
      return '<option value="' + esc(b.id) + '"' + (b.available <= 0 ? ' disabled' : '') + '>' + esc(label) + '</option>';
    }).join("");

    var overdueRows = overdueLoans.map(function (l) {
      var b = bookById[l.bookId];
      var m = memberById[l.memberId];
      var daysLate = getDaysLate(l.dueOn, today);
      return '<tr>' +
        '<td>' + esc(m ? m.name : l.memberId) + '</td>' +
        '<td>' + esc(b ? b.title : l.bookId) + ' (' + esc(l.bookId) + ')</td>' +
        '<td>' + esc(l.dueOn) + '</td>' +
        '<td><span class="badge badge-danger">' + daysLate + ' days late</span></td>' +
        '<td><button type="button" class="btn btn-small btn-return" data-id="' + esc(l.id) + '">Return</button></td>' +
      '</tr>';
    }).join("");

    var activeRows = activeLoans.map(function (l) {
      var b = bookById[l.bookId];
      var m = memberById[l.memberId];
      var late = getDaysLate(l.dueOn, today);
      var statusBadge = late > 0
        ? '<span class="badge badge-danger">Overdue (' + late + 'd)</span>'
        : '<span class="badge badge-ok">On time</span>';
      return '<tr>' +
        '<td>' + esc(l.id) + '</td>' +
        '<td>' + esc(m ? m.name : l.memberId) + '</td>' +
        '<td>' + esc(b ? b.title : l.bookId) + '</td>' +
        '<td>' + esc(l.issuedOn) + '</td>' +
        '<td>' + esc(l.dueOn) + '</td>' +
        '<td>' + statusBadge + '</td>' +
        '<td><button type="button" class="btn btn-small btn-return" data-id="' + esc(l.id) + '">Return</button></td>' +
      '</tr>';
    }).join("");

    container.innerHTML =
      '<div class="card">' +
        '<h2>Issue a Book</h2>' +
        '<p class="muted">Loan period: ' + data.settings.loanDays + ' days &bull; Max active books per member: ' + data.settings.maxBooksPerMember + '</p>' +
        (data.members.length === 0 || data.books.length === 0
          ? '<p class="muted">Add at least one member and one book first before issuing loans.</p>'
          : '<form id="issue-form">' +
              '<div class="form-grid">' +
                '<div class="form-row">' +
                  '<label for="issue-member">Select Member</label>' +
                  '<select id="issue-member">' + memberOptions + '</select>' +
                '</div>' +
                '<div class="form-row">' +
                  '<label for="issue-book">Select Book</label>' +
                  '<select id="issue-book">' + bookOptions + '</select>' +
                '</div>' +
              '</div>' +
              '<button type="submit" class="btn">Issue Book</button>' +
            '</form>') +
      '</div>' +

      '<div class="card">' +
        '<h3>Overdue Books (' + overdueLoans.length + ')</h3>' +
        '<div class="table-wrap">' +
          (overdueLoans.length === 0
            ? '<p class="muted">No overdue books right now.</p>'
            : '<table><thead><tr><th>Member</th><th>Book</th><th>Due Date</th><th>Delay</th><th>Action</th></tr></thead><tbody>' + overdueRows + '</tbody></table>') +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h3>All Currently Issued Books (' + activeLoans.length + ')</h3>' +
        '<div class="table-wrap">' +
          (activeLoans.length === 0
            ? '<p class="muted">No books are currently issued.</p>'
            : '<table><thead><tr><th>Loan</th><th>Member</th><th>Book</th><th>Issued</th><th>Due</th><th>Status</th><th>Action</th></tr></thead><tbody>' + activeRows + '</tbody></table>') +
        '</div>' +
      '</div>';

    var issueForm = document.getElementById("issue-form");
    if (issueForm) {
      issueForm.onsubmit = function (e) {
        e.preventDefault();
        var memberId = document.getElementById("issue-member").value;
        var bookId = document.getElementById("issue-book").value;
        try {
          var loan = issueBook(data, memberId, bookId, today);
          notify("Issued " + loan.bookId + " to " + loan.memberId + ". Due on " + loan.dueOn + ".");
          onSave();
        } catch (err) {
          notify(err.message, true);
        }
      };
    }

    container.querySelectorAll(".btn-return").forEach(function (btn) {
      btn.onclick = function () {
        var loanId = btn.getAttribute("data-id");
        try {
          var loan = returnBook(data, loanId, today);
          notify("Returned book " + loan.bookId + " (" + loan.id + ").");
          onSave();
        } catch (err) {
          notify(err.message, true);
        }
      };
    });
  }

  GPL.circulation = {
    calculateDueDate: calculateDueDate,
    getDaysLate: getDaysLate,
    getOverdueLoans: getOverdueLoans,
    issueBook: issueBook,
    returnBook: returnBook,
    renderCirculation: renderCirculation
  };
})(window.GPL);
