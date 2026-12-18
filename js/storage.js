/* js/storage.js
   Handles localStorage persistence ("gpl.v1"), CSV/JSON import-export,
   and offline sample data generation so the app works without a backend. */

window.GPL = window.GPL || {};

(function (GPL) {
  var STORAGE_KEY = "gpl.v1";

  var SUBJECTS = [
    "Children",
    "Exam Preparation",
    "Agriculture",
    "Dairy and Animal Husbandry",
    "Health",
    "Stories and Novels",
    "General Knowledge",
    "Newspapers and Magazines",
    "Skills and Vocational"
  ];

  var LANGUAGES = ["Kannada", "English", "Hindi"];
  var AGE_GROUPS = ["under 15", "15-30", "31-60", "above 60"];
  var GENDERS = ["Female", "Male", "Other", "Prefer not to say"];
  var MEMBER_GROUPS = ["Student", "Farmer", "Homemaker", "Worker", "Senior citizen", "Other"];
  var VISIT_SLOTS = ["Morning", "Evening"];
  var SESSION_TYPES = ["Reading club", "Children story hour", "Awareness talk", "Exam guidance"];

  var ACCESSIBILITY_ITEMS = [
    { id: "ramp", label: "Ramp / barrier-free entry" },
    { id: "seating", label: "Adequate reading tables and chairs" },
    { id: "lighting", label: "Bright lighting (daylight + LED)" },
    { id: "water", label: "Safe drinking water available" },
    { id: "women_seating", label: "Women-friendly seating area" },
    { id: "children_corner", label: "Dedicated children's reading corner" },
    { id: "power_backup", label: "Power backup / inverter" },
    { id: "internet", label: "Internet connectivity for digital corner" },
    { id: "hours_board", label: "Opening hours clearly displayed outside" },
    { id: "evening_timings", label: "Evening timings open for workers and women" }
  ];

  // Format Date object as YYYY-MM-DD in local time.
  function formatDate(dateObj) {
    var y = dateObj.getFullYear();
    var m = String(dateObj.getMonth() + 1).padStart(2, "0");
    var d = String(dateObj.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function todayISO() {
    return formatDate(new Date());
  }

  function addDaysISO(dateStr, days) {
    var parts = dateStr.split("-");
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    d.setDate(d.getDate() + days);
    return formatDate(d);
  }

  function createEmptyData() {
    var checks = {};
    ACCESSIBILITY_ITEMS.forEach(function (item) {
      checks[item.id] = false;
    });

    return {
      version: 1,
      isSampleData: false,
      settings: {
        libraryName: "Gram Library Manager",
        panchayatName: "Demo Gram Panchayat (Near Bengaluru)",
        openingHours: "Morning 9:00 AM - 12:30 PM | Evening 4:00 PM - 7:30 PM",
        loanDays: 14,
        maxBooksPerMember: 2
      },
      books: [],
      members: [],
      loans: [],
      visits: [],
      sessions: [],
      accessibility: checks
    };
  }

  // Embedded sample books matching data/sample_books.csv so file:// needs no fetch().
  function getSampleBooks() {
    var raw = [
      ["GPL-0001", "Malegalalli Madumagalu", "Kuvempu", "Stories and Novels", "Kannada", "A-1", 2],
      ["GPL-0002", "Chomana Dudi", "K. Shivaram Karanth", "Stories and Novels", "Kannada", "A-1", 2],
      ["GPL-0003", "Karvalo", "Poornachandra Tejaswi", "Stories and Novels", "Kannada", "A-1", 2],
      ["GPL-0004", "Samskara", "U. R. Ananthamurthy", "Stories and Novels", "Kannada", "A-2", 1],
      ["GPL-0005", "Malgudi Days", "R. K. Narayan", "Stories and Novels", "English", "A-2", 2],
      ["GPL-0006", "Godaan", "Premchand", "Stories and Novels", "Hindi", "A-2", 1],
      ["GPL-0007", "Gitanjali", "Rabindranath Tagore", "Stories and Novels", "English", "A-3", 1],
      ["GPL-0008", "Panchatantra Stories (Kannada)", "Traditional Collection", "Children", "Kannada", "B-1", 3],
      ["GPL-0009", "Panchatantra Stories (English)", "Traditional Collection", "Children", "English", "B-1", 2],
      ["GPL-0010", "Hitopadesha Tales", "Traditional Collection", "Children", "Hindi", "B-1", 2],
      ["GPL-0011", "Illustrated Science Tales for Kids", "Children's Reading Series", "Children", "English", "B-2", 2],
      ["GPL-0012", "Kannada Bala Kathegalu", "Children's Reading Series", "Children", "Kannada", "B-2", 3],
      ["GPL-0013", "Aesop's Fables (Bilingual)", "Traditional Collection", "Children", "English", "B-2", 2],
      ["GPL-0014", "KPSC FDA & SDA Exam Practice Book", "State Exam Study Guide", "Exam Preparation", "Kannada", "C-1", 3],
      ["GPL-0015", "SSLC Mathematics & Science Revision", "School Study Series", "Exam Preparation", "Kannada", "C-1", 3],
      ["GPL-0016", "II PUC Physics & Chemistry Question Bank", "School Study Series", "Exam Preparation", "English", "C-1", 2],
      ["GPL-0017", "SSC & Banking Quantitative Aptitude", "Competitive Exam Guide", "Exam Preparation", "English", "C-2", 2],
      ["GPL-0018", "Navodaya & Morarji Entrance Guide", "School Study Series", "Exam Preparation", "Kannada", "C-2", 2],
      ["GPL-0019", "General Hindi Grammar for Exams", "School Study Series", "Exam Preparation", "Hindi", "C-2", 1],
      ["GPL-0020", "Ragi & Millet Cultivation Handbook", "Agricultural Extension Series", "Agriculture", "Kannada", "D-1", 2],
      ["GPL-0021", "Drip Irrigation & Water Saving Guide", "Agricultural Extension Series", "Agriculture", "Kannada", "D-1", 2],
      ["GPL-0022", "Organic Farming & Composting Manual", "Agricultural Extension Series", "Agriculture", "English", "D-1", 2],
      ["GPL-0023", "Kitchen Garden & Vegetable Growing", "Agricultural Extension Series", "Agriculture", "Kannada", "D-2", 2],
      ["GPL-0024", "Soil Health & Crop Protection Basics", "Agricultural Extension Series", "Agriculture", "Hindi", "D-2", 1],
      ["GPL-0025", "Dairy Cow Care & Clean Milk Production", "Rural Extension Series", "Dairy and Animal Husbandry", "Kannada", "D-3", 2],
      ["GPL-0026", "Fodder Management & Silage Guide", "Rural Extension Series", "Dairy and Animal Husbandry", "Kannada", "D-3", 2],
      ["GPL-0027", "Poultry & Goat Rearing Handbook", "Rural Extension Series", "Dairy and Animal Husbandry", "English", "D-3", 2],
      ["GPL-0028", "Maternal & Child Nutrition Guide", "Community Health Series", "Health", "Kannada", "E-1", 2],
      ["GPL-0029", "First Aid & Home Safety Manual", "Community Health Series", "Health", "English", "E-1", 2],
      ["GPL-0030", "Clean Drinking Water & Hygiene", "Community Health Series", "Health", "Kannada", "E-1", 2],
      ["GPL-0031", "Yoga & Everyday Fitness Guide", "Community Health Series", "Health", "Hindi", "E-2", 1],
      ["GPL-0032", "Wings of Fire", "A. P. J. Abdul Kalam", "General Knowledge", "English", "F-1", 2],
      ["GPL-0033", "The Discovery of India", "Jawaharlal Nehru", "General Knowledge", "English", "F-1", 1],
      ["GPL-0034", "Karnataka Atlas & District Facts", "Reference Series", "General Knowledge", "Kannada", "F-1", 2],
      ["GPL-0035", "Indian Constitution Simple Reader", "Reference Series", "General Knowledge", "Kannada", "F-2", 2],
      ["GPL-0036", "Basic Tailoring & Sewing Manual", "Vocational Skills Series", "Skills and Vocational", "Kannada", "G-1", 2],
      ["GPL-0037", "Household Electrical Repair Basics", "Vocational Skills Series", "Skills and Vocational", "English", "G-1", 2],
      ["GPL-0038", "Mobile & Digital Literacy Workbook", "Vocational Skills Series", "Skills and Vocational", "Kannada", "G-1", 2],
      ["GPL-0039", "Prajavani (Library Reading Copy)", "Newspaper Periodical", "Newspapers and Magazines", "Kannada", "RACK-1", 1],
      ["GPL-0040", "Sudha Weekly Magazine", "Magazine Periodical", "Newspapers and Magazines", "Kannada", "RACK-1", 1]
    ];

    return raw.map(function (b) {
      return {
        id: b[0],
        title: b[1],
        author: b[2],
        subject: b[3],
        language: b[4],
        shelf: b[5],
        copies: b[6],
        available: b[6]
      };
    });
  }

  function getSampleMembers(baseDate) {
    var raw = [
      ["M-001", "Asha Devi (Sample)", "31-60", "Female", "Homemaker", -180],
      ["M-002", "Ramesh Gowda (Sample)", "31-60", "Male", "Farmer", -175],
      ["M-003", "Kavya S (Sample)", "15-30", "Female", "Student", -160],
      ["M-004", "Mahesh Babu (Sample)", "15-30", "Male", "Student", -155],
      ["M-005", "Lakshmi Bai (Sample)", "above 60", "Female", "Senior citizen", -140],
      ["M-006", "Prakash Rao (Sample)", "31-60", "Male", "Worker", -130],
      ["M-007", "Ananya R (Sample)", "under 15", "Female", "Student", -120],
      ["M-008", "Kiran Kumar (Sample)", "under 15", "Male", "Student", -115],
      ["M-009", "Savitha M (Sample)", "31-60", "Female", "Farmer", -100],
      ["M-010", "Nagaraj P (Sample)", "above 60", "Male", "Senior citizen", -90],
      ["M-011", "Divya K (Sample)", "15-30", "Female", "Student", -75],
      ["M-012", "Suresh N (Sample)", "31-60", "Male", "Worker", -65],
      ["M-013", "Meena Kumari (Sample)", "31-60", "Female", "Homemaker", -50],
      ["M-014", "Darshan V (Sample)", "15-30", "Male", "Farmer", -40],
      ["M-015", "Rekha T (Sample)", "15-30", "Female", "Other", -25]
    ];

    return raw.map(function (m) {
      return {
        id: m[0],
        name: m[1],
        ageGroup: m[2],
        gender: m[3],
        group: m[4],
        joinedOn: addDaysISO(baseDate, m[5])
      };
    });
  }

  // Generate 30 sample loans, 60 sample visits, and 4 sample sessions relative to today
  // so charts and overdue indicators always look realistic during a demo.
  function createSampleData(baseDate) {
    var today = baseDate || todayISO();
    var data = createEmptyData();
    data.isSampleData = true;
    data.books = getSampleBooks();
    data.members = getSampleMembers(today);

    // 30 loans: 22 returned over the past ~4 months, 5 active on-time, 3 overdue.
    var loanSpecs = [
      ["GPL-0001", "M-001", -110, 10], ["GPL-0014", "M-003", -105, 12],
      ["GPL-0020", "M-002", -98, 9],   ["GPL-0008", "M-007", -92, 7],
      ["GPL-0025", "M-009", -88, 11],  ["GPL-0036", "M-013", -82, 13],
      ["GPL-0015", "M-004", -75, 10],  ["GPL-0028", "M-001", -70, 8],
      ["GPL-0017", "M-011", -64, 14],  ["GPL-0021", "M-014", -58, 9],
      ["GPL-0003", "M-005", -52, 12],  ["GPL-0012", "M-008", -46, 6],
      ["GPL-0032", "M-003", -42, 11],  ["GPL-0022", "M-002", -38, 10],
      ["GPL-0016", "M-004", -34, 8],   ["GPL-0034", "M-010", -30, 12],
      ["GPL-0026", "M-009", -27, 9],   ["GPL-0037", "M-006", -24, 10],
      ["GPL-0029", "M-013", -21, 7],   ["GPL-0009", "M-007", -18, 8],
      ["GPL-0038", "M-015", -16, 6],   ["GPL-0018", "M-011", -15, 5],
      // Active overdue loans (issued > 14 days ago, returnedOn = null)
      ["GPL-0002", "M-006", -22, null],
      ["GPL-0014", "M-004", -19, null],
      ["GPL-0020", "M-002", -17, null],
      // Active on-time loans (issued within last 10 days, returnedOn = null)
      ["GPL-0005", "M-003", -8, null],
      ["GPL-0025", "M-009", -6, null],
      ["GPL-0036", "M-013", -5, null],
      ["GPL-0011", "M-007", -3, null],
      ["GPL-0035", "M-011", -2, null]
    ];

    var bookById = {};
    data.books.forEach(function (b) { bookById[b.id] = b; });

    data.loans = loanSpecs.map(function (spec, idx) {
      var issuedOn = addDaysISO(today, spec[2]);
      var dueOn = addDaysISO(issuedOn, data.settings.loanDays);
      var returnedOn = spec[3] === null ? null : addDaysISO(issuedOn, spec[3]);
      if (returnedOn === null && bookById[spec[0]] && bookById[spec[0]].available > 0) {
        bookById[spec[0]].available -= 1;
      }
      return {
        id: "L-" + String(idx + 1).padStart(3, "0"),
        bookId: spec[0],
        memberId: spec[1],
        issuedOn: issuedOn,
        dueOn: dueOn,
        returnedOn: returnedOn
      };
    });

    // 60 sample visits spread across the last 8 weeks (56 days).
    var groups = ["Student", "Farmer", "Homemaker", "Worker", "Senior citizen", "Student", "Farmer"];
    var genders = ["Female", "Male", "Female", "Female", "Male"];
    for (var i = 0; i < 60; i++) {
      var daysBack = Math.floor((i * 55) / 60);
      var slot = i % 3 === 0 ? "Morning" : "Evening";
      data.visits.push({
        id: "V-" + String(i + 1).padStart(3, "0"),
        date: addDaysISO(today, -daysBack),
        slot: slot,
        group: groups[i % groups.length],
        gender: genders[i % genders.length]
      });
    }

    // 4 sample participation sessions
    data.sessions = [
      {
        id: "S-001",
        date: addDaysISO(today, -28),
        title: "Saturday Children's Story Hour (Sample)",
        type: "Children story hour",
        women: 6,
        children: 18,
        farmers: 1,
        others: 2
      },
      {
        id: "S-002",
        date: addDaysISO(today, -20),
        title: "Millet & Drip Irrigation Talk (Sample)",
        type: "Awareness talk",
        women: 9,
        children: 0,
        farmers: 16,
        others: 3
      },
      {
        id: "S-003",
        date: addDaysISO(today, -12),
        title: "SSLC & KPSC Exam Guidance Session (Sample)",
        type: "Exam guidance",
        women: 10,
        children: 14,
        farmers: 0,
        others: 4
      },
      {
        id: "S-004",
        date: addDaysISO(today, -5),
        title: "Evening Women's Reading Club (Sample)",
        type: "Reading club",
        women: 15,
        children: 4,
        farmers: 2,
        others: 1
      }
    ];

    // Pre-tick 7 of 10 accessibility items so score & missing summary are shown clearly.
    data.accessibility = {
      ramp: false,
      seating: true,
      lighting: true,
      water: true,
      women_seating: true,
      children_corner: true,
      power_backup: false,
      internet: false,
      hours_board: true,
      evening_timings: true
    };

    return data;
  }

  function loadData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var sample = createSampleData();
        saveData(sample);
        return sample;
      }
      var parsed = JSON.parse(raw);
      return normalizeData(parsed);
    } catch (err) {
      return createSampleData();
    }
  }

  function normalizeData(parsed) {
    var base = createEmptyData();
    if (!parsed || typeof parsed !== "object") return base;
    base.isSampleData = Boolean(parsed.isSampleData);
    base.settings = Object.assign({}, base.settings, parsed.settings || {});
    base.books = Array.isArray(parsed.books) ? parsed.books : [];
    base.members = Array.isArray(parsed.members) ? parsed.members : [];
    base.loans = Array.isArray(parsed.loans) ? parsed.loans : [];
    base.visits = Array.isArray(parsed.visits) ? parsed.visits : [];
    base.sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
    base.accessibility = Object.assign({}, base.accessibility, parsed.accessibility || {});
    return base;
  }

  function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function exportJSON(data) {
    return JSON.stringify(data, null, 2);
  }

  function importJSON(jsonText) {
    var parsed = JSON.parse(jsonText);
    if (!parsed || !Array.isArray(parsed.books) || !Array.isArray(parsed.members)) {
      throw new Error("Invalid backup file: missing books or members list.");
    }
    return normalizeData(parsed);
  }

  // RFC-4180 style CSV escaping so commas and quotes in titles survive round-trip.
  function escapeCSV(val) {
    var str = val === null || val === undefined ? "" : String(val);
    if (str.indexOf(",") !== -1 || str.indexOf('"') !== -1 || str.indexOf("\n") !== -1) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function toCSV(rows, columns) {
    var header = columns.map(escapeCSV).join(",");
    var lines = rows.map(function (row) {
      return columns.map(function (col) {
        return escapeCSV(row[col]);
      }).join(",");
    });
    return [header].concat(lines).join("\n");
  }

  function splitCSVLine(line) {
    var fields = [];
    var current = "";
    var inQuotes = false;

    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          current += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          current += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          fields.push(current);
          current = "";
        } else {
          current += ch;
        }
      }
    }
    fields.push(current);
    return fields;
  }

  function parseCSV(csvText) {
    var lines = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n")
      .filter(function (line) {
        var trimmed = line.trim();
        return trimmed.length > 0 && trimmed[0] !== "#";
      });

    if (lines.length === 0) return [];
    var headers = splitCSVLine(lines[0]).map(function (h) { return h.trim(); });
    var rows = [];

    for (var i = 1; i < lines.length; i++) {
      var vals = splitCSVLine(lines[i]);
      var obj = {};
      headers.forEach(function (h, idx) {
        obj[h] = vals[idx] !== undefined ? vals[idx].trim() : "";
      });
      rows.push(obj);
    }
    return rows;
  }

  function escapeHTML(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  GPL.escapeHTML = escapeHTML;

  GPL.storage = {
    STORAGE_KEY: STORAGE_KEY,
    SUBJECTS: SUBJECTS,
    LANGUAGES: LANGUAGES,
    AGE_GROUPS: AGE_GROUPS,
    GENDERS: GENDERS,
    MEMBER_GROUPS: MEMBER_GROUPS,
    VISIT_SLOTS: VISIT_SLOTS,
    SESSION_TYPES: SESSION_TYPES,
    ACCESSIBILITY_ITEMS: ACCESSIBILITY_ITEMS,
    todayISO: todayISO,
    addDaysISO: addDaysISO,
    createEmptyData: createEmptyData,
    createSampleData: createSampleData,
    loadData: loadData,
    saveData: saveData,
    exportJSON: exportJSON,
    importJSON: importJSON,
    toCSV: toCSV,
    parseCSV: parseCSV
  };
})(window.GPL);
