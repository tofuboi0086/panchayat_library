/* js/i18n.js
   Bilingual English / Kannada labels for main navigation and key buttons.
   IMPORTANT: All Kannada translations below are UNREVIEWED drafts.
   A Kannada-speaking teammate must review and correct them before demo/use. */

window.GPL = window.GPL || {};

(function (GPL) {
  // UNREVIEWED KANNADA TRANSLATIONS - Please review and edit with a native speaker.
  var KANNADA_UNREVIEWED = {
    nav_dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    nav_catalogue: "ಪುಸ್ತಕ ಪಟ್ಟಿ",
    nav_members: "ಸದಸ್ಯರು",
    nav_circulation: "ಪುಸ್ತಕ ನೀಡಿಕೆ / ವಾಪಸು",
    nav_visits: "ಭೇಟಿಗಳು",
    nav_sessions: "ಕಾರ್ಯಕ್ರಮಗಳು",
    nav_accessibility: "ಸೌಲಭ್ಯ ಪರಿಶೀಲನೆ",
    nav_reports: "ವರದಿ / ರಫ್ತು",
    nav_settings: "ಸೆಟ್ಟಿಂಗ್ಸ್ ಮತ್ತು ಮಾಹಿತಿ",
    lang_button: "English / ಕನ್ನಡ"
  };

  var ENGLISH = {
    nav_dashboard: "Dashboard",
    nav_catalogue: "Catalogue",
    nav_members: "Members",
    nav_circulation: "Issue / Return",
    nav_visits: "Visits",
    nav_sessions: "Sessions",
    nav_accessibility: "Accessibility",
    nav_reports: "Reports / Export",
    nav_settings: "Settings & About",
    lang_button: "ಕನ್ನಡ / EN"
  };

  var TRANSLATIONS = {
    en: ENGLISH,
    kn: KANNADA_UNREVIEWED
  };

  function t(key, lang) {
    var table = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return table[key] || TRANSLATIONS.en[key] || key;
  }

  function applyLanguage(lang) {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      el.textContent = t(key, lang);
    });
    var toggleBtn = document.getElementById("lang-toggle");
    if (toggleBtn) {
      toggleBtn.textContent = t("lang_button", lang);
    }
  }

  GPL.i18n = {
    TRANSLATIONS: TRANSLATIONS,
    t: t,
    applyLanguage: applyLanguage
  };
})(window.GPL);
