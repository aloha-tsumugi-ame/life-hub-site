// Life Hub — 表示の切り替えだけを行う（進捗の変更や保存はしない）
(function () {
  "use strict";

  // 日本時間の今日（YYYY-MM-DD）
  var jst = new Date(Date.now() + 9 * 3600 * 1000);
  var today = jst.toISOString().slice(0, 10);

  function addDays(iso, n) {
    var d = new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function daysBetween(a, b) {
    return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
  }

  document.querySelectorAll("[data-today]").forEach(function (el) {
    var p = today.split("-");
    el.textContent = p[0] + "-" + p[1] + "-" + p[2];
  });

  document.querySelectorAll("[data-countdown]").forEach(function (el) {
    var target = el.getAttribute("data-countdown");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) return;
    var n = daysBetween(today, target);
    el.textContent = n > 0 ? "あと " + n + " 日" : n === 0 ? "今日" : n * -1 + " 日経過";
  });

  var tl = document.querySelector("[data-timeline]");
  if (!tl) return;
  var items = Array.prototype.slice.call(tl.querySelectorAll(".tl-item"));
  var groups = Array.prototype.slice.call(tl.querySelectorAll(".tl-group"));
  var empty = tl.querySelector(".tl-empty");

  // 日付を過ぎたものに注記（仮目標は「期限超過」扱いにしない）
  var PAST = {
    "管理目標": "目標日を過ぎています（完了状況を確認）",
    "予約・実施予定": "予定日を過ぎています（結果を記録）",
    "正式な締切": "締切日を過ぎています（状況を確認）"
  };
  items.forEach(function (it) {
    var d = it.getAttribute("data-date");
    var end = it.getAttribute("data-end") || d;
    if (!d) return;
    if (d <= today && today <= end) it.classList.add("is-today");
    if (end < today) {
      var flag = it.querySelector(".tl-flag");
      flag.textContent = PAST[it.getAttribute("data-type")] || "時期を過ぎています（状況を確認）";
      flag.hidden = false;
    }
  });

  var mode = "near";
  var theme = "all";
  var limit = addDays(today, 45);

  function apply() {
    var shown = 0;
    items.forEach(function (it) {
      var d = it.getAttribute("data-date");
      var ok = theme === "all" || it.getAttribute("data-theme") === theme;
      if (mode === "near") ok = ok && !!d && d <= limit;
      it.hidden = !ok;
      if (ok) shown++;
    });
    groups.forEach(function (g) {
      g.hidden = !g.querySelector(".tl-item:not([hidden])");
    });
    empty.hidden = shown > 0;
  }

  tl.parentNode.querySelectorAll(".seg-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.getAttribute("data-mode");
      tl.parentNode.querySelectorAll(".seg-btn").forEach(function (x) {
        x.classList.toggle("is-on", x === b);
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      apply();
    });
  });
  var sel = tl.parentNode.querySelector("[data-theme-filter]");
  if (sel) sel.addEventListener("change", function () { theme = sel.value; apply(); });
  apply();
})();
