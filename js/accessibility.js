/* js/accessibility.js
   Library accessibility & readiness checklist: score and plain-words missing summary. */

window.GPL = window.GPL || {};

(function (GPL) {
  function computeAccessibilitySummary(checks) {
    var items = GPL.storage.ACCESSIBILITY_ITEMS;
    var score = 0;
    var missing = [];

    items.forEach(function (item) {
      if (checks && checks[item.id]) {
        score += 1;
      } else {
        missing.push(item.label);
      }
    });

    var summaryText = missing.length === 0
      ? "All " + items.length + " accessibility and basic facility items are in place."
      : "Missing (" + missing.length + "): " + missing.join("; ") + ".";

    return {
      score: score,
      total: items.length,
      missingItems: missing,
      summaryText: summaryText
    };
  }

  function renderAccessibility(container, data, onSave) {
    var esc = GPL.escapeHTML;
    var summary = computeAccessibilitySummary(data.accessibility);

    var listHtml = GPL.storage.ACCESSIBILITY_ITEMS.map(function (item) {
      var checked = data.accessibility[item.id] ? " checked" : "";
      return '<label class="check-item">' +
        '<input type="checkbox" class="acc-box" data-id="' + esc(item.id) + '"' + checked + '>' +
        '<span>' + esc(item.label) + '</span>' +
      '</label>';
    }).join("");

    container.innerHTML =
      '<div class="card">' +
        '<div class="section-header">' +
          '<h2>Accessibility &amp; Readiness Checklist</h2>' +
          '<span class="badge ' + (summary.score === summary.total ? 'badge-ok' : 'badge-warn') + '">Score: ' + summary.score + ' / ' + summary.total + '</span>' +
        '</div>' +
        '<div class="notice">' + esc(summary.summaryText) + '</div>' +
        '<div>' + listHtml + '</div>' +
      '</div>';

    container.querySelectorAll(".acc-box").forEach(function (box) {
      box.onchange = function () {
        var id = box.getAttribute("data-id");
        data.accessibility[id] = box.checked;
        onSave();
      };
    });
  }

  GPL.accessibility = {
    computeAccessibilitySummary: computeAccessibilitySummary,
    renderAccessibility: renderAccessibility
  };
})(window.GPL);
