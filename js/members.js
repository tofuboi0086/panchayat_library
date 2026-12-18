/* js/members.js
   Member register: add, edit, search members, and inspect current & past loans. */

window.GPL = window.GPL || {};

(function (GPL) {
  function nextMemberId(members) {
    var maxNum = 0;
    members.forEach(function (m) {
      var match = String(m.id || "").match(/(\d+)$/);
      if (match) {
        var n = parseInt(match[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return "M-" + String(maxNum + 1).padStart(3, "0");
  }

  function filterMembers(members, query) {
    var q = (query || "").trim().toLowerCase();
    if (!q) return members.slice();
    return members.filter(function (m) {
      var text = (m.id + " " + m.name + " " + m.group + " " + m.gender).toLowerCase();
      return text.indexOf(q) !== -1;
    });
  }

  function addMember(data, input) {
    var name = (input.name || "").trim();
    if (!name) throw new Error("Member name is required.");

    var id = (input.id || "").trim() || nextMemberId(data.members);
    if (data.members.some(function (m) { return m.id === id; })) {
      throw new Error("Member ID " + id + " already exists.");
    }

    var member = {
      id: id,
      name: name,
      ageGroup: input.ageGroup || GPL.storage.AGE_GROUPS[1],
      gender: input.gender || GPL.storage.GENDERS[0],
      group: input.group || GPL.storage.MEMBER_GROUPS[0],
      joinedOn: input.joinedOn || GPL.storage.todayISO()
    };
    data.members.push(member);
    return member;
  }

  function updateMember(data, id, input) {
    var member = data.members.find(function (m) { return m.id === id; });
    if (!member) throw new Error("Member not found.");
    var name = (input.name || "").trim();
    if (!name) throw new Error("Member name is required.");

    member.name = name;
    member.ageGroup = input.ageGroup || member.ageGroup;
    member.gender = input.gender || member.gender;
    member.group = input.group || member.group;
    return member;
  }

  function getMemberLoans(data, memberId) {
    var all = data.loans.filter(function (l) { return l.memberId === memberId; });
    return {
      active: all.filter(function (l) { return l.returnedOn === null; }),
      history: all.filter(function (l) { return l.returnedOn !== null; })
    };
  }

  var state = {
    query: "",
    editingId: null,
    selectedId: null
  };

  function makeOptions(list, selected) {
    var esc = GPL.escapeHTML;
    return list.map(function (item) {
      return '<option value="' + esc(item) + '"' + (selected === item ? " selected" : "") + '>' + esc(item) + '</option>';
    }).join("");
  }

  function renderMembers(container, data, onSave, notify) {
    var esc = GPL.escapeHTML;
    var filtered = filterMembers(data.members, state.query);
    var editMember = state.editingId
      ? data.members.find(function (m) { return m.id === state.editingId; })
      : null;
    var viewMember = state.selectedId
      ? data.members.find(function (m) { return m.id === state.selectedId; })
      : null;

    var bookById = {};
    data.books.forEach(function (b) { bookById[b.id] = b; });

    var historyCard = "";
    if (viewMember) {
      var loans = getMemberLoans(data, viewMember.id);
      var activeList = loans.active.map(function (l) {
        var b = bookById[l.bookId];
        return '<li><strong>' + esc(l.bookId) + '</strong> ' + esc(b ? b.title : "") +
          ' (Due: ' + esc(l.dueOn) + ')</li>';
      }).join("");
      var pastList = loans.history.map(function (l) {
        var b = bookById[l.bookId];
        return '<li>' + esc(l.bookId) + ' ' + esc(b ? b.title : "") +
          ' (Issued ' + esc(l.issuedOn) + ', Returned ' + esc(l.returnedOn) + ')</li>';
      }).join("");

      historyCard =
        '<div class="card">' +
          '<div class="section-header">' +
            '<h3>Loans for ' + esc(viewMember.name) + ' (' + esc(viewMember.id) + ')</h3>' +
            '<button type="button" id="btn-close-history" class="btn btn-secondary btn-small">Close</button>' +
          '</div>' +
          '<div class="two-col">' +
            '<div><h4>Current Loans (' + loans.active.length + ')</h4>' +
              (activeList ? '<ul>' + activeList + '</ul>' : '<p class="muted">No books currently issued.</p>') +
            '</div>' +
            '<div><h4>Past Borrowing History (' + loans.history.length + ')</h4>' +
              (pastList ? '<ul>' + pastList + '</ul>' : '<p class="muted">No past loans yet.</p>') +
            '</div>' +
          '</div>' +
        '</div>';
    }

    var rowsHtml = filtered.map(function (m) {
      var loans = getMemberLoans(data, m.id);
      return '<tr>' +
        '<td><strong>' + esc(m.id) + '</strong></td>' +
        '<td>' + esc(m.name) + '</td>' +
        '<td>' + esc(m.ageGroup) + '</td>' +
        '<td>' + esc(m.gender) + '</td>' +
        '<td>' + esc(m.group) + '</td>' +
        '<td>' + loans.active.length + ' active / ' + loans.history.length + ' past</td>' +
        '<td class="btn-group">' +
          '<button type="button" class="btn btn-secondary btn-small btn-view-loans" data-id="' + esc(m.id) + '">Loans</button>' +
          '<button type="button" class="btn btn-secondary btn-small btn-edit-member" data-id="' + esc(m.id) + '">Edit</button>' +
        '</td>' +
      '</tr>';
    }).join("");

    container.innerHTML =
      historyCard +
      '<div class="card">' +
        '<div class="section-header">' +
          '<h2>Member Register (' + filtered.length + ' of ' + data.members.length + ')</h2>' +
        '</div>' +
        '<div class="form-row">' +
          '<label for="mem-search">Search Members (Name, ID, Group)</label>' +
          '<input id="mem-search" type="search" value="' + esc(state.query) + '" placeholder="Type name, ID or group...">' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<h3>' + (editMember ? 'Edit Member (' + esc(editMember.id) + ')' : 'Register New Member') + '</h3>' +
        '<form id="member-form">' +
          '<div class="form-grid">' +
            '<div class="form-row">' +
              '<label for="mem-name">Full Name *</label>' +
              '<input id="mem-name" required value="' + esc(editMember ? editMember.name : "") + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="mem-age">Age Group</label>' +
              '<select id="mem-age">' + makeOptions(GPL.storage.AGE_GROUPS, editMember ? editMember.ageGroup : "15-30") + '</select>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="mem-gender">Gender</label>' +
              '<select id="mem-gender">' + makeOptions(GPL.storage.GENDERS, editMember ? editMember.gender : "Female") + '</select>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="mem-group">Community Group</label>' +
              '<select id="mem-group">' + makeOptions(GPL.storage.MEMBER_GROUPS, editMember ? editMember.group : "Student") + '</select>' +
            '</div>' +
          '</div>' +
          '<div class="btn-group">' +
            '<button type="submit" class="btn">' + (editMember ? 'Save Member' : 'Add Member') + '</button>' +
            (editMember ? '<button type="button" id="btn-cancel-member" class="btn btn-secondary">Cancel</button>' : '') +
          '</div>' +
        '</form>' +
      '</div>' +

      '<div class="card">' +
        '<div class="table-wrap">' +
          (filtered.length === 0
            ? '<p class="muted">No members match your search.</p>'
            : '<table><thead><tr><th>ID</th><th>Name</th><th>Age</th><th>Gender</th><th>Group</th><th>Loans</th><th>Actions</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>') +
        '</div>' +
      '</div>';

    document.getElementById("mem-search").oninput = function (e) {
      var pos = e.target.selectionStart;
      state.query = e.target.value;
      renderMembers(container, data, onSave, notify);
      var refocused = document.getElementById("mem-search");
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(pos, pos);
      }
    };

    var closeBtn = document.getElementById("btn-close-history");
    if (closeBtn) {
      closeBtn.onclick = function () {
        state.selectedId = null;
        renderMembers(container, data, onSave, notify);
      };
    }

    var cancelBtn = document.getElementById("btn-cancel-member");
    if (cancelBtn) {
      cancelBtn.onclick = function () {
        state.editingId = null;
        renderMembers(container, data, onSave, notify);
      };
    }

    document.getElementById("member-form").onsubmit = function (e) {
      e.preventDefault();
      var payload = {
        name: document.getElementById("mem-name").value,
        ageGroup: document.getElementById("mem-age").value,
        gender: document.getElementById("mem-gender").value,
        group: document.getElementById("mem-group").value
      };
      try {
        if (state.editingId) {
          updateMember(data, state.editingId, payload);
          notify("Updated member " + state.editingId + ".");
          state.editingId = null;
        } else {
          var created = addMember(data, payload);
          notify("Registered member " + created.id + ": " + created.name);
        }
        onSave();
      } catch (err) {
        notify(err.message, true);
      }
    };

    container.querySelectorAll(".btn-edit-member").forEach(function (btn) {
      btn.onclick = function () {
        state.editingId = btn.getAttribute("data-id");
        renderMembers(container, data, onSave, notify);
      };
    });

    container.querySelectorAll(".btn-view-loans").forEach(function (btn) {
      btn.onclick = function () {
        state.selectedId = btn.getAttribute("data-id");
        renderMembers(container, data, onSave, notify);
      };
    });
  }

  GPL.members = {
    nextMemberId: nextMemberId,
    filterMembers: filterMembers,
    addMember: addMember,
    updateMember: updateMember,
    getMemberLoans: getMemberLoans,
    renderMembers: renderMembers
  };
})(window.GPL);
