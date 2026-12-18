/* js/visits.js
   Quick walk-in visit counter: one-tap form (slot, group, gender) with no member lookup. */

window.GPL = window.GPL || {};

(function (GPL) {
  function nextVisitId(visits) {
    return "V-" + String(visits.length + 1).padStart(3, "0");
  }

  function logVisit(data, input) {
    var visit = {
      id: nextVisitId(data.visits),
      date: input.date || GPL.storage.todayISO(),
      slot: input.slot || "Evening",
      group: input.group || "Student",
      gender: input.gender || "Female"
    };
    data.visits.push(visit);
    return visit;
  }

  function renderVisits(container, data, onSave, notify) {
    var esc = GPL.escapeHTML;
    var today = GPL.storage.todayISO();

    function optionsFor(arr, def) {
      return arr.map(function (val) {
        return '<option value="' + esc(val) + '"' + (val === def ? " selected" : "") + '>' + esc(val) + '</option>';
      }).join("");
    }

    var recent = data.visits.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date);
    }).slice(0, 40);

    var rowsHtml = recent.map(function (v) {
      return '<tr>' +
        '<td>' + esc(v.id) + '</td>' +
        '<td>' + esc(v.date) + '</td>' +
        '<td>' + esc(v.slot) + '</td>' +
        '<td>' + esc(v.group) + '</td>' +
        '<td>' + esc(v.gender) + '</td>' +
      '</tr>';
    }).join("");

    container.innerHTML =
      '<div class="card">' +
        '<h2>Quick Log Visit</h2>' +
        '<p class="muted">No member card or lookup needed. Just pick slot, group, and gender to track walk-in usage.</p>' +
        '<form id="visit-form">' +
          '<div class="form-grid">' +
            '<div class="form-row">' +
              '<label for="visit-date">Date</label>' +
              '<input id="visit-date" type="date" value="' + esc(today) + '" required>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="visit-slot">Time Slot</label>' +
              '<select id="visit-slot">' + optionsFor(GPL.storage.VISIT_SLOTS, "Evening") + '</select>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="visit-group">Visitor Group</label>' +
              '<select id="visit-group">' + optionsFor(GPL.storage.MEMBER_GROUPS, "Student") + '</select>' +
            '</div>' +
            '<div class="form-row">' +
              '<label for="visit-gender">Gender</label>' +
              '<select id="visit-gender">' + optionsFor(GPL.storage.GENDERS, "Female") + '</select>' +
            '</div>' +
          '</div>' +
          '<button type="submit" class="btn">Log Visit</button>' +
        '</form>' +
      '</div>' +

      '<div class="card">' +
        '<h3>Recent Visits (Showing latest ' + recent.length + ' of ' + data.visits.length + ')</h3>' +
        '<div class="table-wrap">' +
          (recent.length === 0
            ? '<p class="muted">No visits logged yet.</p>'
            : '<table><thead><tr><th>ID</th><th>Date</th><th>Slot</th><th>Group</th><th>Gender</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>') +
        '</div>' +
      '</div>';

    document.getElementById("visit-form").onsubmit = function (e) {
      e.preventDefault();
      var visit = logVisit(data, {
        date: document.getElementById("visit-date").value,
        slot: document.getElementById("visit-slot").value,
        group: document.getElementById("visit-group").value,
        gender: document.getElementById("visit-gender").value
      });
      notify("Logged " + visit.slot.toLowerCase() + " visit (" + visit.group + ", " + visit.gender + ").");
      onSave();
    };
  }

  GPL.visits = {
    logVisit: logVisit,
    renderVisits: renderVisits
  };
})(window.GPL);
