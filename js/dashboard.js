/* js/dashboard.js
   Usage tracking dashboard: KPIs, plain-SVG/CSS bar charts, and research impact indicators. */

window.GPL = window.GPL || {};

(function (GPL) {
  function countBy(items, keyFn) {
    var counts = {};
    items.forEach(function (item) {
      var k = keyFn(item);
      counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }

  function pct(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 100);
  }

  function computeDashboardStats(data, todayStr) {
    var today = todayStr || GPL.storage.todayISO();
    var currentMonth = today.slice(0, 7);
    var weekStart = GPL.storage.addDaysISO(today, -6);

    var issuedThisMonth = data.loans.filter(function (l) {
      return String(l.issuedOn || "").indexOf(currentMonth) === 0;
    }).length;

    var overdueCount = GPL.circulation.getOverdueLoans(data, today).length;
    var visitsThisWeek = data.visits.filter(function (v) {
      return v.date >= weekStart && v.date <= today;
    }).length;

    // 1. Visits per week (last 8 weeks, W-7 ... This Wk)
    var visitsPerWeek = [];
    for (var w = 7; w >= 0; w--) {
      var end = GPL.storage.addDaysISO(today, -w * 7);
      var start = GPL.storage.addDaysISO(today, -(w * 7 + 6));
      var count = data.visits.filter(function (v) {
        return v.date >= start && v.date <= end;
      }).length;
      visitsPerWeek.push({
        label: w === 0 ? "This wk" : "-" + w + " wk",
        value: count
      });
    }

    // 2. Books issued per month (last 6 months found or up to 6 recent months)
    var monthCounts = countBy(data.loans, function (l) {
      return String(l.issuedOn || "").slice(0, 7) || "Unknown";
    });
    var booksIssuedPerMonth = Object.keys(monthCounts).sort().slice(-6).map(function (m) {
      return { label: m, value: monthCounts[m] };
    });

    // 3. Top subjects issued
    var bookById = {};
    data.books.forEach(function (b) { bookById[b.id] = b; });
    var subjectCounts = {};
    data.loans.forEach(function (l) {
      var b = bookById[l.bookId];
      var subj = b ? b.subject : "Other";
      subjectCounts[subj] = (subjectCounts[subj] || 0) + 1;
    });
    var topSubjectsIssued = Object.keys(subjectCounts)
      .map(function (s) { return { label: s, value: subjectCounts[s] }; })
      .sort(function (a, b) { return b.value - a.value; })
      .slice(0, 6);

    // 4. Members by group
    var groupCounts = countBy(data.members, function (m) { return m.group || "Other"; });
    var membersByGroup = GPL.storage.MEMBER_GROUPS.map(function (g) {
      return { label: g, value: groupCounts[g] || 0 };
    }).filter(function (item) { return item.value > 0; });

    // 5. Morning vs Evening visits
    var morningCount = data.visits.filter(function (v) { return v.slot === "Morning"; }).length;
    var eveningCount = data.visits.filter(function (v) { return v.slot === "Evening"; }).length;
    var morningVsEvening = [
      { label: "Morning", value: morningCount },
      { label: "Evening", value: eveningCount }
    ];

    // Impact indicators
    var memberById = {};
    data.members.forEach(function (m) { memberById[m.id] = m; });

    var womenVisits = data.visits.filter(function (v) { return v.gender === "Female"; }).length;
    var womenLoans = data.loans.filter(function (l) {
      var m = memberById[l.memberId];
      return m && m.gender === "Female";
    }).length;

    var totalVisits = data.visits.length;
    var totalLoans = data.loans.length;

    return {
      totalTitles: data.books.length,
      activeMembers: data.members.length,
      issuedThisMonth: issuedThisMonth,
      overdueCount: overdueCount,
      visitsThisWeek: visitsThisWeek,
      visitsPerWeek: visitsPerWeek,
      booksIssuedPerMonth: booksIssuedPerMonth,
      topSubjectsIssued: topSubjectsIssued,
      membersByGroup: membersByGroup,
      morningVsEvening: morningVsEvening,
      womenVisitSharePct: pct(womenVisits, totalVisits),
      womenLoanSharePct: pct(womenLoans, totalLoans),
      womenCombinedSharePct: pct(womenVisits + womenLoans, totalVisits + totalLoans),
      eveningVisitSharePct: pct(eveningCount, totalVisits)
    };
  }

  // Simple SVG/CSS horizontal bar chart helper using zero external libraries.
  function renderBarChart(title, items, useGreen) {
    var esc = GPL.escapeHTML;
    if (!items || items.length === 0) {
      return '<div class="card"><h3>' + esc(title) + '</h3><p class="muted">No data recorded yet.</p></div>';
    }
    var maxVal = items.reduce(function (mx, it) { return Math.max(mx, it.value); }, 1);
    var rows = items.map(function (it) {
      var widthPct = Math.round((it.value / maxVal) * 100);
      return '<div class="bar-row">' +
        '<span class="bar-label" title="' + esc(it.label) + '">' + esc(it.label) + '</span>' +
        '<div class="bar-track">' +
          '<svg width="100%" height="18" aria-label="' + esc(it.label) + ': ' + it.value + '">' +
            '<rect x="0" y="0" width="' + widthPct + '%" height="18" fill="' + (useGreen ? '#1b6b4b' : '#1d5d8a') + '"></rect>' +
          '</svg>' +
        '</div>' +
        '<span class="bar-num">' + it.value + '</span>' +
      '</div>';
    }).join("");

    return '<div class="card"><h3>' + esc(title) + '</h3><div class="bar-chart">' + rows + '</div></div>';
  }

  function renderDashboard(container, data) {
    var s = computeDashboardStats(data);
    var acc = GPL.accessibility.computeAccessibilitySummary(data.accessibility);

    container.innerHTML =
      '<div class="kpi-grid">' +
        '<div class="kpi-box"><div class="kpi-label">Total Book Titles</div><div class="kpi-value">' + s.totalTitles + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Active Members</div><div class="kpi-value">' + s.activeMembers + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Issued This Month</div><div class="kpi-value">' + s.issuedThisMonth + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Overdue Loans</div><div class="kpi-value">' + s.overdueCount + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">Visits This Week</div><div class="kpi-value">' + s.visitsThisWeek + '</div></div>' +
      '</div>' +

      '<div class="impact-grid">' +
        '<div class="impact-box">' +
          '<h3>Women\'s Share of Visits &amp; Loans</h3>' +
          '<div class="impact-value">' + s.womenCombinedSharePct + '% combined</div>' +
          '<div class="muted">Visits: ' + s.womenVisitSharePct + '% &bull; Loans: ' + s.womenLoanSharePct + '%</div>' +
        '</div>' +
        '<div class="impact-box">' +
          '<h3>Evening Visits Share</h3>' +
          '<div class="impact-value">' + s.eveningVisitSharePct + '%</div>' +
          '<div class="muted">Accessibility score: ' + acc.score + ' / ' + acc.total + ' &bull; Sessions held: ' + data.sessions.length + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="two-col">' +
        renderBarChart("Visits Per Week (Last 8 Weeks)", s.visitsPerWeek, true) +
        renderBarChart("Books Issued Per Month", s.booksIssuedPerMonth, false) +
        renderBarChart("Top Subjects Issued", s.topSubjectsIssued, true) +
        renderBarChart("Members by Community Group", s.membersByGroup, false) +
      '</div>' +

      renderBarChart("Morning vs Evening Visits", s.morningVsEvening, true) +

      '<div class="card">' +
        '<h3>What These Indicators Mean (Plain Words)</h3>' +
        '<ul>' +
          '<li><strong>Women\'s share of visits &amp; loans:</strong> Shows what percentage of walk-in visits and borrowed books involve women, helping the Panchayat check if women feel welcome.</li>' +
          '<li><strong>Evening visits share:</strong> Shows what percentage of visits happen during evening hours, proving whether keeping the library open after work and school hours increases use.</li>' +
          '<li><strong>Accessibility &amp; participation:</strong> The checklist score (' + acc.score + '/' + acc.total + ') tracks physical readiness, while sessions (' + data.sessions.length + ') track community events.</li>' +
        '</ul>' +
      '</div>';
  }

  GPL.dashboard = {
    computeDashboardStats: computeDashboardStats,
    renderBarChart: renderBarChart,
    renderDashboard: renderDashboard
  };
})(window.GPL);
