/* js/catalogue.js
   Book catalogue: fast combined search (title, author, subject), filters,
   add/edit/delete books, and printable accession labels. */

window.GPL = window.GPL || {};

(function (GPL) {
  function nextBookId(books) {
    var maxNum = 0;
    books.forEach(function (b) {
      var m = String(b.id || "").match(/(\d+)$/);
      if (m) {
        var n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return "GPL-" + String(maxNum + 1).padStart(4, "0");
  }

  // Search title, author and subject together, plus subject, language and availability filters.
  function filterBooks(books, filters) {
    var q = (filters && filters.query ? filters.query : "").trim().toLowerCase();
    var subject = filters && filters.subject ? filters.subject : "";
    var language = filters && filters.language ? filters.language : "";
    var availability = filters && filters.availability ? filters.availability : "";

    return books.filter(function (book) {
      if (q) {
        var text = (book.title + " " + book.author + " " + book.subject + " " + book.id).toLowerCase();
        if (text.indexOf(q) === -1) return false;
      }
      if (subject && book.subject !== subject) return false;
      if (language && book.language !== language) return false;
      if (availability === "available" && Number(book.available) <= 0) return false;
      if (availability === "issued" && Number(book.available) > 0) return false;
      return true;
    });
  }

  function addBook(data, input) {
    var title = (input.title || "").trim();
    var author = (input.author || "").trim();
    if (!title) throw new Error("Book title is required.");
    if (!author) throw new Error("Author or source name is required.");

    var copies = Math.max(1, parseInt(input.copies, 10) || 1);
    var id = (input.id || "").trim() || nextBookId(data.books);
    var duplicate = data.books.some(function (b) { return b.id === id; });
    if (duplicate) throw new Error("Accession number " + id + " already exists.");

    var book = {
      id: id,
      title: title,
      author: author,
      subject: input.subject || GPL.storage.SUBJECTS[0],
      language: input.language || GPL.storage.LANGUAGES[0],
      shelf: (input.shelf || "A-1").trim(),
      copies: copies,
      available: copies
    };
    data.books.push(book);
    return book;
  }

  function updateBook(data, id, input) {
    var book = data.books.find(function (b) { return b.id === id; });
    if (!book) throw new Error("Book not found.");
    var title = (input.title || "").trim();
    var author = (input.author || "").trim();
    if (!title || !author) throw new Error("Title and author are required.");

    var activeIssued = book.copies - book.available;
    var newCopies = Math.max(1, parseInt(input.copies, 10) || 1);
    if (newCopies < activeIssued) {
      throw new Error("Copies cannot be less than currently issued copies (" + activeIssued + ").");
    }

    book.title = title;
    book.author = author;
    book.subject = input.subject || book.subject;
    book.language = input.language || book.language;
    book.shelf = (input.shelf || book.shelf).trim();
    book.copies = newCopies;
    book.available = newCopies - activeIssued;
    return book;
  }

  function deleteBook(data, id) {
    var activeLoan = data.loans.some(function (l) {
      return l.bookId === id && l.returnedOn === null;
    });
    if (activeLoan) {
      throw new Error("Cannot delete book while a copy is currently issued.");
    }
    var idx = data.books.findIndex(function (b) { return b.id === id; });
    if (idx === -1) throw new Error("Book not found.");
    data.books.splice(idx, 1);
  }

  // Track UI filter and print-sheet state between re-renders.
  var state = {
    query: "",
    subject: "",
    language: "",
    availability: "",
    editingId: null,
    showPrintSheet: false
  };

  function renderPrintSheet(container, books, onBack) {
    var esc = GPL.escapeHTML;
    var labelsHtml = books.map(function (b) {
      return '<div class="book-label">' +
        '<strong>' + esc(b.id) + '</strong>' +
        '<div>' + esc(b.title) + '</div>' +
        '<div class="muted">' + esc(b.subject) + ' &bull; Shelf ' + esc(b.shelf) + '</div>' +
      '</div>';
    }).join("");

    container.innerHTML =
      '<div class="card">' +
        '<div class="section-header no-print">' +
          '<h2>Print Accession Labels (' + books.length + ' books)</h2>' +
          '<div class="btn-group">' +
            '<button type="button" id="btn-do-print" class="btn">Print Sheet</button>' +
            '<button type="button" id="btn-back-cat" class="btn btn-secondary">Back to Catalogue</button>' +
          '</div>' +
        '</div>' +
        '<div class="label-sheet">' + (labelsHtml || '<p class="muted">No books to print.</p>') + '</div>' +
      '</div>';

    document.getElementById("btn-do-print").onclick = function () { window.print(); };
    document.getElementById("btn-back-cat").onclick = onBack;
  }

  function renderCatalogue(container, data, onSave, notify) {
    var esc = GPL.escapeHTML;
    var filtered = filterBooks(data.books, state);

    if (state.showPrintSheet) {
      renderPrintSheet(container, filtered, function () {
        state.showPrintSheet = false;
        renderCatalogue(container, data, onSave, notify);
      });
      return;
    }

    var editBook = state.editingId
      ? data.books.find(function (b) { return b.id === state.editingId; })
      : null;

    var subjectOptions = ['<option value="">All Subjects</option>'].concat(
      GPL.storage.SUBJECTS.map(function (s) {
        return '<option value="' + esc(s) + '"' + (state.subject === s ? ' selected' : '') + '>' + esc(s) + '</option>';
      })
    ).join("");

    var langOptions = ['<option value="">All Languages</option>'].concat(
      GPL.storage.LANGUAGES.map(function (l) {
        return '<option value="' + esc(l) + '"' + (state.language === l ? ' selected' : '') + '>' + esc(l) + '</option>';
      })
    ).join("");

    var formSubjectOpts = GPL.storage.SUBJECTS.map(function (s) {
      var sel = editBook && editBook.subject === s ? " selected" : "";
      return '<option value="' + esc(s) + '"' + sel + '>' + esc(s) + '</option>';
    }).join("");

    var formLangOpts = GPL.storage.LANGUAGES.map(function (l) {
      var sel = editBook && editBook.language === l ? " selected" : "";
      return '<option value="' + esc(l) + '"' + sel + '>' + esc(l) + '</option>';
    }).join("");

    var rowsHtml = filtered.map(function (b) {
      var availBadge = b.available > 0
        ? '<span class="badge badge-ok">Available (' + b.available + '/' + b.copies + ')</span>'
        : '<span class="badge badge-danger">All Issued (0/' + b.copies + ')</span>';
      return '<tr>' +
        '<td><strong>' + esc(b.id) + '</strong></td>' +
        '<td>' + esc(b.title) + '<div class="muted">' + esc(b.author) + '</div></td>' +
        '<td>' + esc(b.subject) + '</td>' +
        '<td>' + esc(b.language) + '</td>' +
        '<td>' + esc(b.shelf) + '</td>' +
        '<td>' + availBadge + '</td>' +
        '<td class="btn-group">' +
          '<button type="button" class="btn btn-secondary btn-small btn-edit-book" data-id="' + esc(b.id) + '">Edit</button>' +
          '<button type="button" class="btn btn-danger btn-small btn-del-book" data-id="' + esc(b.id) + '">Delete</button>' +
        '</td>' +
      '</tr>';
    }).join("");

    container.innerHTML =
      '<div class="card">' +
        '<div class="section-header">' +
          '<h2>Book Catalogue (' + filtered.length + ' of ' + data.books.length + ')</h2>' +
          '<button type="button" id="btn-print-labels" class="btn btn-secondary">Print Accession Labels</button>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-row">' +
            '<label for="cat-search">Search (Title, Author, Subject, ID)</label>' +
            '<input id="cat-search" type="search" value="' + esc(state.query) + '" placeholder="Type to search...">' +
          '</div>' +
          '<div class="form-row">' +
            '<label for="cat-subject">Subject</label>' +
            '<select id="cat-subject">' + subjectOptions + '</select>' +
          '</div>' +
          '<div class="form-row">' +
            '<label for="cat-lang">Language</label>' +
            '<select id="cat-lang">' + langOptions + '</select>' +
          '</div>' +
          '<div class="form-row">' +
            '<label for="cat-avail">Availability</label>' +
            '<select id="cat-avail">' +
              '<option value="">All</option>' +
              '<option value="available"' + (state.availability === "available" ? " selected" : "") + '>Available now</option>' +
              '<option value="issued"' + (state.availability === "issued" ? " selected" : "") + '>All copies issued</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h3>' + (editBook ? 'Edit Book (' + esc(editBook.id) + ')' : 'Add New Book') + '</h3>' +
        '<form id="book-form">' +
          '<div class="form-grid">' +
            '<div class="form-row">' +
              '<label for="book-title">Title *</label>' +
              '<input id="book-title" required value="' + esc(editBook ? editBook.title : "") + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="book-author">Author / Source *</label>' +
              '<input id="book-author" required value="' + esc(editBook ? editBook.author : "") + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="book-subject">Subject</label>' +
              '<select id="book-subject">' + formSubjectOpts + '</select>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="book-lang">Language</label>' +
              '<select id="book-lang">' + formLangOpts + '</select>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="book-shelf">Shelf</label>' +
              '<input id="book-shelf" value="' + esc(editBook ? editBook.shelf : "A-1") + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="book-copies">Copies</label>' +
              '<input id="book-copies" type="number" min="1" value="' + (editBook ? editBook.copies : 1) + '">' +
            '</div>' +
          '</div>' +
          '<div class="btn-group">' +
            '<button type="submit" class="btn">' + (editBook ? 'Save Changes' : 'Add Book') + '</button>' +
            (editBook ? '<button type="button" id="btn-cancel-book" class="btn btn-secondary">Cancel</button>' : '') +
          '</div>' +
        '</form>' +
      '</div>' +

      '<div class="card">' +
        '<div class="table-wrap">' +
          (filtered.length === 0
            ? '<p class="muted">No matching books found. Try clearing filters or adding a book above.</p>'
            : '<table><thead><tr><th>Acc. No</th><th>Title &amp; Author</th><th>Subject</th><th>Language</th><th>Shelf</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>') +
        '</div>' +
      '</div>';

    // Keep cursor in search box cleanly by updating only when typing stops or re-rendering carefully
    var searchEl = document.getElementById("cat-search");
    searchEl.oninput = function (e) {
      var pos = e.target.selectionStart;
      state.query = e.target.value;
      renderCatalogue(container, data, onSave, notify);
      var refocused = document.getElementById("cat-search");
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(pos, pos);
      }
    };

    document.getElementById("cat-subject").onchange = function (e) {
      state.subject = e.target.value;
      renderCatalogue(container, data, onSave, notify);
    };
    document.getElementById("cat-lang").onchange = function (e) {
      state.language = e.target.value;
      renderCatalogue(container, data, onSave, notify);
    };
    document.getElementById("cat-avail").onchange = function (e) {
      state.availability = e.target.value;
      renderCatalogue(container, data, onSave, notify);
    };
    document.getElementById("btn-print-labels").onclick = function () {
      state.showPrintSheet = true;
      renderCatalogue(container, data, onSave, notify);
    };

    var cancelBtn = document.getElementById("btn-cancel-book");
    if (cancelBtn) {
      cancelBtn.onclick = function () {
        state.editingId = null;
        renderCatalogue(container, data, onSave, notify);
      };
    }

    document.getElementById("book-form").onsubmit = function (e) {
      e.preventDefault();
      var payload = {
        title: document.getElementById("book-title").value,
        author: document.getElementById("book-author").value,
        subject: document.getElementById("book-subject").value,
        language: document.getElementById("book-lang").value,
        shelf: document.getElementById("book-shelf").value,
        copies: document.getElementById("book-copies").value
      };
      try {
        if (state.editingId) {
          updateBook(data, state.editingId, payload);
          notify("Updated book " + state.editingId + ".");
          state.editingId = null;
        } else {
          var created = addBook(data, payload);
          notify("Added book " + created.id + ": " + created.title);
        }
        onSave();
      } catch (err) {
        notify(err.message, true);
      }
    };

    container.querySelectorAll(".btn-edit-book").forEach(function (btn) {
      btn.onclick = function () {
        state.editingId = btn.getAttribute("data-id");
        renderCatalogue(container, data, onSave, notify);
      };
    });

    container.querySelectorAll(".btn-del-book").forEach(function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute("data-id");
        if (!window.confirm("Delete book " + id + "?")) return;
        try {
          deleteBook(data, id);
          notify("Deleted book " + id + ".");
          onSave();
        } catch (err) {
          notify(err.message, true);
        }
      };
    });
  }

  GPL.catalogue = {
    nextBookId: nextBookId,
    filterBooks: filterBooks,
    addBook: addBook,
    updateBook: updateBook,
    deleteBook: deleteBook,
    renderCatalogue: renderCatalogue
  };
})(window.GPL);
