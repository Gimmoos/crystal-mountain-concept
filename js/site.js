/* Crystal Mountain · Small Beginner Groups
   Plain JavaScript. Keeps the group's trip choices in localStorage so every page shows the same date and prices. */
(function () {
  "use strict";

  var KEY = "cm-small-groups-trip";
  var DEFAULTS = { dates: ["2027-01-16"], month: "2027-01", size: 5, rental: "ski", lesson: "2h", sizes: { boot: "", height: "", helmet: "" } };
  var MIN_SIZE = 2, MAX_SIZE = 8;

  var RENTALS = {
    ski:  { price: 42, label: "Ski package",       summary: "Ski package rental" },
    snow: { price: 48, label: "Snowboard package", summary: "Snowboard package rental" },
    none: { price: 0,  label: "Bring my own gear", summary: "Own gear (no rental)" }
  };
  var LESSONS = {
    "2h":   { price: 69,  label: "2-hour beginner group lesson", summary: "2-hour group lesson" },
    full:   { price: 119, label: "Full-day beginner lesson",     summary: "Full-day beginner lesson" },
    none:   { price: 0,   label: "No lesson",                    summary: "No lesson" }
  };
  /* Season runs Dec 12, 2026 to Mar 14, 2027 */
  var SEASON_OPEN = "2026-12-12", SEASON_CLOSE = "2027-03-14";
  var SOLD_OUT = ["2027-01-23", "2027-01-30"];
  var HOLIDAYS = ["2027-01-01", "2027-02-15", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"];
  var MONTHS = ["2026-12", "2027-01", "2027-02", "2027-03"];
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MEMBERS = [
    { name: "Maya",   rental: "Ready",      lesson: "Beginner",   paid: true },
    { name: "Ava",    rental: "Ready",      lesson: "Beginner",   paid: true },
    { name: "Jordan", rental: "Ready",      lesson: "Beginner",   paid: false },
    { name: "Sam",    rental: "Not picked", lesson: "No lesson",  paid: true },
    { name: "Lily",   rental: "Not picked", lesson: "Not picked", paid: false },
    { name: "Noah",   rental: "Not picked", lesson: "Not picked", paid: false },
    { name: "Priya",  rental: "Not picked", lesson: "Not picked", paid: false },
    { name: "Ethan",  rental: "Not picked", lesson: "Not picked", paid: false }
  ];

  /* ---------- state ---------- */
  function load() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { s = {}; }
    var out = {};
    for (var k in DEFAULTS) out[k] = (s[k] !== undefined) ? s[k] : JSON.parse(JSON.stringify(DEFAULTS[k]));
    if (s.dates === undefined && typeof s.day === "number") out.dates = ["2027-01-" + (s.day < 10 ? "0" : "") + s.day]; /* older saved trips */
    if (!Array.isArray(out.dates)) out.dates = DEFAULTS.dates.slice();
    out.dates = out.dates.filter(isOpen).sort();
    if (MONTHS.indexOf(out.month) === -1) out.month = DEFAULTS.month;
    if (!RENTALS[out.rental]) out.rental = DEFAULTS.rental;
    if (!LESSONS[out.lesson]) out.lesson = DEFAULTS.lesson;
    if (!out.sizes || typeof out.sizes !== "object") out.sizes = { boot: "", height: "", helmet: "" };
    out.size = clampSize(out.size);
    return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage off: still works for this page */ } }
  function clampSize(n) { n = parseInt(n, 10); if (isNaN(n)) n = DEFAULTS.size; return Math.min(MAX_SIZE, Math.max(MIN_SIZE, n)); }
  var state = load();

  /* ---------- prices ---------- */
  function parse(iso) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function isOpen(iso) { return typeof iso === "string" && iso >= SEASON_OPEN && iso <= SEASON_CLOSE && SOLD_OUT.indexOf(iso) === -1; }
  function ticketPrice(iso) { var d = parse(iso).getDay(); if (HOLIDAYS.indexOf(iso) !== -1 || d === 0 || d === 6) return 89; if (d === 5) return 79; return 69; }
  function dateLabel(iso) { var d = parse(iso); return DOW[d.getDay()] + ", " + MON[d.getMonth()] + " " + d.getDate(); }
  function money(n) { return "$" + n.toLocaleString("en-US"); }
  function trip() {
    var t = state.dates.reduce(function (sum, iso) { return sum + ticketPrice(iso); }, 0);
    var r = RENTALS[state.rental].price, l = LESSONS[state.lesson].price;
    var pp = t + r + l;
    var members = MEMBERS.slice(0, state.size);
    var paidCount = members.filter(function (m) { return m.paid; }).length;
    var n = state.dates.length;
    var label = n === 0 ? "No dates picked" : n === 1 ? dateLabel(state.dates[0]) : n + " days";
    return { ticket: t, rental: r, lesson: l, pp: pp, total: pp * state.size, paidCount: paidCount, paid: pp * paidCount, members: members, label: label, days: n };
  }
  function joinNames(names) {
    if (names.length <= 1) return names.join("");
    return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }

  /* ---------- text bindings ---------- */
  function texts() {
    var t = trip();
    var unpaid = t.members.filter(function (m) { return !m.paid; }).map(function (m) { return m.name; });
    var pct = Math.round(t.paidCount / state.size * 100);
    return {
      "full-trip": t.days === 0 ? "Pick at least one date to see your full trip price." : t.label + " full trip: " + (t.days === 1 ? "ticket " : "tickets ") + money(t.ticket) + " + rental " + money(t.rental) + " + lesson " + money(t.lesson) + " = " + money(t.pp) + " per person",
      "use-label": t.days === 0 ? "Pick a date" : "Use " + t.label,
      "ticket-option": t.days > 1 ? "Day lift tickets, " + t.label + "  ·  Selected" : "Day lift ticket, " + t.label + "  ·  Selected",
      "ticket-option-price": money(t.ticket) + " / person",
      "ticket-name": t.days > 1 ? "Lift tickets (" + t.days + " days)" : "Day lift ticket",
      "trip-details": t.label + "  ·  " + state.size + " people" + (t.days === 1 ? "  ·  1 day" : ""),
      "ticket-price": money(t.ticket),
      "rental-name": RENTALS[state.rental].summary,
      "rental-amt": money(t.rental),
      "lesson-name": LESSONS[state.lesson].summary,
      "lesson-amt": money(t.lesson),
      "per-person": money(t.pp),
      "group-label": "Group total (" + state.size + " people)",
      "group-total": money(t.total),
      "share-summary": t.label + "  ·  " + state.size + " people  ·  " + money(t.pp) + " per person",
      "share-step3": "Each friend pays their own " + money(t.pp) + " share. You can see who is done on My Reservation.",
      "res-summary": t.label + "  ·  " + state.size + " people  ·  " + money(t.paid) + " of " + money(t.total) + " paid",
      "progress-label": "Your Group is " + pct + "% ready to shred! · " + t.paidCount + " of " + state.size + " paid",
      "reminder-title": unpaid.length === 1 ? "1 friend still needs to pay" : unpaid.length + " friends still need to pay",
      "reminder-detail": joinNames(unpaid) + (unpaid.length === 1 ? " hasn’t" : " haven’t") + " paid their " + money(t.pp) + " share yet. We’ll send them the reservation link with a friendly reminder, so you don’t have to ask in the group chat.",
      "reminder-names": joinNames(unpaid),
      "acct-dates": t.label,
      "acct-rental": RENTALS[state.rental].label,
      "acct-lesson": state.lesson === "none" ? "No lesson booked" : LESSONS[state.lesson].label,
      "acct-lesson-detail": state.lesson === "none" ? "Add a beginner lesson on Rentals & Lessons." : (state.lesson === "full" ? "9:30 am to 3:30 pm" : "9:30 to 11:30 am") + "  ·  Meet at the Ski School sign",
      "acct-boot": state.sizes.boot ? "US " + state.sizes.boot : "Not added yet",
      "acct-height": state.sizes.height ? state.sizes.height + " in" : "Not added yet",
      "acct-helmet": ({ S: "Small", M: "Medium", L: "Large", XL: "X-Large", "not-sure": "Not sure" })[state.sizes.helmet] || "Not added yet",
      "_pct": pct
    };
  }
  function render() {
    var v = texts();
    document.querySelectorAll("[data-bind]").forEach(function (el) {
      var k = el.getAttribute("data-bind");
      if (v[k] !== undefined) el.textContent = v[k];
    });
    var fill = document.querySelector(".progress-fill");
    if (fill) fill.style.width = v._pct + "%";
    renderCalendar(); renderOptions(); renderSizes(); renderMembers(); renderSize();
  }

  /* ---------- calendar ---------- */
  function renderCalendar() {
    document.querySelectorAll(".day[data-date]").forEach(function (btn) {
      var on = state.dates.indexOf(btn.getAttribute("data-date")) !== -1;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll(".month[data-month]").forEach(function (m) {
      m.hidden = m.getAttribute("data-month") !== state.month;
    });
    var use = document.getElementById("use-dates");
    if (use) {
      var none = state.dates.length === 0;
      use.classList.toggle("is-disabled", none);
      use.setAttribute("aria-disabled", none ? "true" : "false");
    }
  }
  function initCalendar() {
    document.querySelectorAll(".day[data-date]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var iso = btn.getAttribute("data-date"), i = state.dates.indexOf(iso);
        if (i === -1) state.dates.push(iso); else state.dates.splice(i, 1);
        state.dates.sort(); save(); render();
      });
    });
    document.querySelectorAll(".month-nav[data-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        var go = b.getAttribute("data-go");
        if (MONTHS.indexOf(go) === -1) return;
        state.month = go; save(); render();
        var target = document.querySelector('.month[data-month="' + go + '"] .month-nav');
        var same = document.querySelector('.month[data-month="' + go + '"] .month-nav.' + (b.classList.contains("next") ? "next" : "prev"));
        (same && same.tagName === "BUTTON" ? same : target || b).focus();
      });
    });
    var use = document.getElementById("use-dates");
    if (use) use.addEventListener("click", function (e) { if (state.dates.length === 0) { e.preventDefault(); toast("Pick at least one date first."); } });
  }

  /* ---------- rentals & lessons ---------- */
  function renderOptions() {
    [["rental", RENTALS], ["lesson", LESSONS]].forEach(function (pair) {
      var group = pair[0], data = pair[1];
      document.querySelectorAll('input[name="' + group + '"]').forEach(function (input) {
        var on = input.value === state[group];
        input.checked = on;
        var row = input.closest(".option");
        row.classList.toggle("is-checked", on);
        var name = row.querySelector(".option-name");
        if (name) name.textContent = data[input.value].label + (on ? "  ·  Selected" : "");
      });
    });
  }
  function initOptions() {
    ["rental", "lesson"].forEach(function (group) {
      document.querySelectorAll('input[name="' + group + '"]').forEach(function (input) {
        input.addEventListener("change", function () { state[group] = input.value; save(); render(); });
      });
    });
  }

  /* ---------- rental sizes ---------- */
  function renderSizes() {
    document.querySelectorAll("[data-size]").forEach(function (el) {
      if (document.activeElement === el) return;
      el.value = state.sizes[el.getAttribute("data-size")] || "";
    });
  }
  function initSizes() {
    document.querySelectorAll("[data-size]").forEach(function (el) {
      var key = el.getAttribute("data-size");
      var field = el.closest(".field");
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
        if (key === "height") {
          var v = el.value.trim(), n = Number(v), bad = v !== "" && (!/^\d+$/.test(v) || n < 36 || n > 90);
          field.classList.toggle("is-error", bad);
          var help = field.querySelector(".helper");
          help.textContent = bad ? "Enter your height in whole inches, from 36 to 90." : help.getAttribute("data-help");
          if (bad) return;
        }
        state.sizes[key] = el.value; save(); renderSizes();
      });
    });
  }

  /* ---------- group size ---------- */
  function renderSize() {
    var input = document.getElementById("group-size");
    if (input && document.activeElement !== input) input.value = state.size;
    var minus = document.getElementById("remove-friend"), plus = document.getElementById("add-friend");
    if (minus) minus.disabled = state.size <= MIN_SIZE;
    if (plus) plus.disabled = state.size >= MAX_SIZE;
  }
  function initSize() {
    var input = document.getElementById("group-size");
    if (!input) return;
    var field = input.closest(".field"), helper = field.querySelector(".helper");
    var helpText = helper.textContent;
    function setError(on) {
      field.classList.toggle("is-error", on);
      helper.textContent = on ? "Enter a group size from " + MIN_SIZE + " to " + MAX_SIZE + " people." : helpText;
      field.querySelector(".error-icon").hidden = !on;
    }
    input.addEventListener("input", function () {
      var n = parseInt(input.value, 10);
      if (isNaN(n) || n < MIN_SIZE || n > MAX_SIZE) { setError(true); return; }
      setError(false); state.size = n; save(); render();
    });
    input.addEventListener("blur", function () { setError(false); input.value = state.size; });
    document.getElementById("remove-friend").addEventListener("click", function () { state.size = clampSize(state.size - 1); setError(false); save(); render(); });
    document.getElementById("add-friend").addEventListener("click", function () { state.size = clampSize(state.size + 1); setError(false); save(); render(); });
  }

  /* ---------- reservation members ---------- */
  function renderMembers() {
    var list = document.getElementById("member-list");
    if (!list) return;
    var t = trip();
    list.innerHTML = "";
    t.members.forEach(function (m) {
      var row = document.createElement("div");
      row.className = "member-row";
      row.tabIndex = 0;
      row.innerHTML =
        '<div class="avatar t-fig-sub">' + m.name.charAt(0) + '</div>' +
        '<div class="member-name t-jost-body">' + m.name + '</div>' +
        '<div class="member-col"><span class="t-fig-head">Rentals</span><span class="t-fig-sub">' + m.rental + '</span></div>' +
        '<div class="member-col"><span class="t-fig-head">Lesson</span><span class="t-fig-sub">' + m.lesson + '</span></div>' +
        '<span class="badge t-fig-sub ' + (m.paid ? "paid" : "not-paid") + '">' + (m.paid ? "Paid" : "Not paid") + '</span>';
      list.appendChild(row);
    });
  }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.querySelector(".toast-msg").textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-visible"); }, 2500);
  }

  /* ---------- share & reminder ---------- */
  function initShare() {
    var btn = document.getElementById("copy-link");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var input = document.getElementById("reservation-link");
      var text = input.value;
      function done() { toast("Link copied. Paste it in your group chat."); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { input.select(); try { document.execCommand("copy"); } catch (e) {} done(); });
      } else { input.select(); try { document.execCommand("copy"); } catch (e) {} done(); }
    });
  }
  function initReminder() {
    var btn = document.getElementById("send-reminder");
    if (!btn) return;
    btn.addEventListener("click", function () {
      toast("Reminder sent to " + texts()["reminder-names"] + ".");
      btn.disabled = true;
      btn.textContent = "Reminder sent";
    });
  }

  /* ---------- account (demo only: nothing is saved or sent) ---------- */
  function initAccount() {
    document.querySelectorAll(".switch[role=switch]").forEach(function (sw) {
      sw.addEventListener("click", function () {
        var on = sw.getAttribute("aria-checked") !== "true";
        sw.setAttribute("aria-checked", on ? "true" : "false");
        toast(sw.getAttribute("data-name") + (on ? " on" : " off") + ". Demo only, nothing is saved.");
      });
    });
    var out = document.getElementById("sign-out");
    if (out) out.addEventListener("click", function () { window.location.href = "index.html#signed-out"; });
    if (window.location.hash === "#signed-out") {
      toast("Signed out. This is a demo.");
      if (history.replaceState) history.replaceState(null, "", window.location.pathname);
    }
  }

  /* ---------- FAQ accordion ---------- */
  function initFaq() {
    document.querySelectorAll(".faq-item").forEach(function (item) {
      var btn = item.querySelector(".chevron-btn");
      btn.addEventListener("click", function () {
        var open = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.setAttribute("aria-label", (open ? "Hide answer: " : "Show answer: ") + item.querySelector(".faq-q span").textContent);
      });
    });
  }


  /* ---------- mobile menu ---------- */
  function initMenu() {
    var btn = document.querySelector(".menu-btn"), menu = document.getElementById("mobile-menu");
    if (!btn || !menu) return;
    function set(open) { btn.setAttribute("aria-expanded", open ? "true" : "false"); menu.hidden = !open; }
    btn.addEventListener("click", function () { set(menu.hidden); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { set(false); btn.focus(); } });
    document.addEventListener("click", function (e) { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) set(false); });
  }
  document.addEventListener("DOMContentLoaded", function () {
    initMenu(); initCalendar(); initOptions(); initSizes(); initSize(); initShare(); initReminder(); initFaq(); initAccount();
    render();
  });
})();
