/* js/sessions.js
   Community participation events: reading clubs, story hours, awareness talks, exam guidance. */

window.GPL = window.GPL || {};

(function (GPL) {
  function addSession(data, input) {
    var title = (input.title || "").trim();
    if (!title) throw new Error("Session title is required.");

    var session = {
      id: "S-" + String(data.sessions.length + 1).padStart(3, "0"),
      date: input.date || GPL.storage.todayISO(),
      title: title,
      type: input.type || GPL.storage.SESSION_TYPES[0],
      women: Math.max(0, parseInt(input.women, 10) || 0),
      children: Math.max(0, parseInt(input.children, 10) || 0),
      farmers: Math.max(0, parseInt(input.farmers, 10) || 0),
      others: Math.max(0, parseInt(input.others, 10) || 0)
    };
    data.sessions.push(session);
    return session;
  }

  function renderSessions(container, data, onSave, notify) {
    var esc = GPL.escapeHTML;
    var today = GPL.storage.todayISO();

    var typeOptions = GPL.storage.SESSION_TYPES.map(function (t) {
      return '<option value="' + esc(t) + '">' + esc(t) + '</option>';
    }).join("");

    var sorted = data.sessions.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });

    var rowsHtml = sorted.map(function (s) {
      var total = Number(s.women) + Number(s.children) + Number(s.farmers) + Number(s.others);
      return '<tr>' +
        '<td>' + esc(s.date) + '</td>' +
        '<td><strong>' + esc(s.title) + '</strong><div class="muted">' + esc(s.type) + '</div></td>' +
        '<td>' + s.women + '</td>' +
        '<td>' + s.children + '</td>' +
        '<td>' + s.farmers + '</td>' +
        '<td>' + s.others + '</td>' +
        '<td><strong>' + total + '</strong></td>' +
      '</tr>';
    }).join("");

    container.innerHTML =
      '<div class="card">' +
        '<h2>Log Participation Session</h2>' +
        '<form id="session-form">' +
          '<div class="form-grid">' +
            '<div class="form-row">' +
              '<label for="ses-date">Date</label>' +
              '<input id="ses-date" type="date" value="' + esc(today) + '" required>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="ses-title">Session Title *</label>' +
              '<input id="ses-title" required placeholder="e.g., Sunday Story Hour">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="ses-type">Session Type</label>' +
              '<select id="ses-type">' + typeOptions + '</select>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="ses-women">Women Count</label>' +
              '<input id="ses-women" type="number" min="0" value="0">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="ses-children">Children Count</label>' +
              '<input id="ses-children" type="number" min="0" value="0">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="ses-farmers">Farmers Count</label>' +
              '<input id="ses-farmers" type="number" min="0" value="0">' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="ses-others">Others Count</label>' +
              '<input id="ses-others" type="number" min="0" value="0">' +
            '</div>' +
          '</div>' +
          '<button type="submit" class="btn">Save Session</button>' +
        '</form>' +
      '</div>' +

      '<div class="card">' +
        '<h3>Logged Sessions (' + sorted.length + ')</h3>' +
        '<div class="table-wrap">' +
          (sorted.length === 0
            ? '<p class="muted">No sessions logged yet.</p>'
            : '<table><thead><tr><th>Date</th><th>Title &amp; Type</th><th>Women</th><th>Children</th><th>Farmers</th><th>Others</th><th>Total</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>') +
        '</div>' +
      '</div>';

    document.getElementById("session-form").onsubmit = function (e) {
      e.preventDefault();
      try {
        var created = addSession(data, {
          date: document.getElementById("ses-date").value,
          title: document.getElementById("ses-title").value,
          type: document.getElementById("ses-type").value,
          women: document.getElementById("ses-women").value,
          children: document.getElementById("ses-children").value,
          farmers: document.getElementById("ses-farmers").value,
          others: document.getElementById("ses-others").value
        });
        notify("Saved session: " + created.title);
        onSave();
      } catch (err) {
        notify(err.message, true);
      }
    };
  }

  GPL.sessions = {
    addSession: addSession,
    renderSessions: renderSessions
  };
})(window.GPL);
