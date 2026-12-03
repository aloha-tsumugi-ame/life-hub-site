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
    el.innerHTML = n > 0 ? "あと<b>" + n + "</b>日" : n === 0 ? "<b>今日</b>" : "<b>" + -n + "</b>日経過";
  });

  // 入居後: 生活開始日からの日数（入居日を1日目として数える）
  document.querySelectorAll("[data-since]").forEach(function (el) {
    var start = el.getAttribute("data-since");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return;
    var n = daysBetween(start, today) + 1;
    if (n >= 1) el.textContent = "新居での生活 " + n + "日目";
  });

  // 今日・明日: ごみの収集とシフト（データはノートの表から生成した #today-data）
  var DAYS = "日月火水木金土";
  function mdw(iso) {
    var d = new Date(iso + "T00:00:00Z");
    return (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + "（" + DAYS[d.getUTCDay()] + "）";
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var todayData = document.getElementById("today-data");
  var todayBox = document.querySelector("[data-today-days]");
  if (todayData && todayBox) {
    var data = {};
    try { data = JSON.parse(todayData.textContent); } catch (e) { data = {}; }
    var g = data.garbage || {}, s = data.shift || {};
    var garbageOf = function (iso) {
      var d = new Date(iso + "T00:00:00Z"), mmdd = iso.slice(5);
      if ((g.off || []).some(function (r) { return r.from <= mmdd && mmdd <= r.to; })) return null;
      var wd = d.getUTCDay(), nth = Math.ceil(d.getUTCDate() / 7), list = [];
      if (g.weekly && g.weekly[wd]) list.push(g.weekly[wd]);
      (g.nth || []).forEach(function (x) {
        if (x.wd === wd && x.n.indexOf(nth) >= 0) list.push(x.text);
      });
      return list;
    };
    [["今日", today], ["明日", addDays(today, 1)]].forEach(function (pair) {
      var iso = pair[1], col = el("div", "today-day" + (pair[0] === "今日" ? " is-now" : ""));
      var h = el("h2", "today-h");
      h.appendChild(el("span", "today-k", pair[0]));
      h.appendChild(el("span", "today-d", mdw(iso)));
      col.appendChild(h);
      var dl = el("dl", "today-list");
      var gl = garbageOf(iso), gdd = el("dd");
      if (gl && gl.length) {
        gdd.appendChild(el("span", "today-v", gl.join("、")));
        if (g.until) gdd.appendChild(el("span", "today-sub", g.until));
      } else {
        gdd.appendChild(el("span", "today-v is-none", "収集なし"));
      }
      var ga = el("a", null, "ごみ");
      ga.href = g.href || "#";
      var gdt = el("dt");
      gdt.appendChild(ga);
      dl.appendChild(gdt);
      dl.appendChild(gdd);
      var sv = (s.days || {})[iso], sdd = el("dd");
      sdd.appendChild(el("span", "today-v" + (!sv || sv === "休み" ? " is-none" : ""), sv || "未登録"));
      var sa = el("a", null, "シフト");
      sa.href = s.href || "#";
      var sdt = el("dt");
      sdt.appendChild(sa);
      dl.appendChild(sdt);
      dl.appendChild(sdd);
      col.appendChild(dl);
      todayBox.appendChild(col);
    });
    document.documentElement.classList.add("has-today");
  }

  // 詳細ページの表: 1列目が今日の日付の行に印を付ける（シフト表など）
  document.querySelectorAll(".tbl tbody tr").forEach(function (tr) {
    var c = tr.querySelector("td");
    if (c && c.textContent.trim().indexOf(today) === 0) tr.classList.add("is-today");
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
  // 今日からの日数を日付欄に添え、近いもの・過ぎたものに印を付ける
  items.forEach(function (it) {
    var d = it.getAttribute("data-date");
    var end = it.getAttribute("data-end") || d;
    if (!d) return;
    var exact = it.getAttribute("data-exact") === "1";
    var rel = it.querySelector(".tl-rel");
    var n = daysBetween(today, d);
    if (d <= today && today <= end) {
      it.classList.add("is-today");
      rel.textContent = exact && d === end ? "今日" : "期間中";
    } else if (end < today) {
      it.classList.add("is-past");
      rel.textContent = daysBetween(end, today) + "日経過";
      var flag = it.querySelector(".tl-flag");
      flag.textContent = PAST[it.getAttribute("data-type")] || "時期を過ぎています（状況を確認）";
      flag.hidden = false;
    } else if (exact) {
      rel.textContent = "あと" + n + "日";
      if (n <= 7) it.classList.add("is-soon");
    }
  });

  // 冒頭の「次の日付」: 今日以降で、自分が動く・決める予定のうち最も近い日（同じ日の件数も添える）
  var WEEK = "日月火水木金土";
  var DONE = /^(完了|手配済|申込済み|受取済み|購入済み|対象外)/;
  function short(it) {
    return it.querySelector(".tl-title").textContent.replace(/^\d+[a-z]?\s+/, "").trim();
  }
  function md(iso) {
    var d = new Date(iso + "T00:00:00Z");
    return (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + "（" + WEEK[d.getUTCDay()] + "）";
  }
  function rel(iso) {
    var n = daysBetween(today, iso);
    return n === 0 ? "今日" : "あと" + n + "日";
  }
  var nd = document.querySelector("[data-nextdate]");
  if (nd) {
    var future = items.filter(function (it) {
      var d = it.getAttribute("data-date");
      return d && d >= today && it.getAttribute("data-exact") === "1" &&
        !DONE.test(it.getAttribute("data-status") || "");
    });
    var mine = future.filter(function (it) {
      return /^(正式な締切|管理目標|予約・実施予定)$/.test(it.getAttribute("data-type")) &&
        /^(本人作業|判断)$/.test(it.getAttribute("data-action"));
    });
    if (mine.length) {
      var first = mine[0], fd = first.getAttribute("data-date"), ft = first.getAttribute("data-type");
      var same = mine.filter(function (it) { return it.getAttribute("data-date") === fd; });
      nd.querySelector("[data-nd-label]").textContent =
        ft === "正式な締切" ? "次の締切" : ft === "予約・実施予定" ? "次の予定" : "次の目標日（自分で決めた日）";
      nd.querySelector("[data-nd-date]").textContent = md(fd);
      nd.querySelector("[data-nd-rel]").textContent = rel(fd);
      nd.querySelector("[data-nd-what]").textContent =
        short(first) + (same.length > 1 ? " ほか" + (same.length - 1) + "件" : "");
      var official = future.filter(function (it) { return it.getAttribute("data-type") === "正式な締切"; })[0];
      if (official && official !== first) {
        var o = nd.querySelector("[data-nd-official]");
        o.textContent = "正式な締切 " + md(official.getAttribute("data-date")) + " " + short(official);
        o.hidden = false;
      }
      nd.hidden = false;
    }
  }

  var mode = "near";
  var theme = "all";
  var showPast = false;
  var from = addDays(today, -7);
  var limit = addDays(today, 45);
  var pastsum = tl.querySelector("[data-pastsum]");
  var pastBtn = pastsum && pastsum.querySelector("[data-past-toggle]");

  // 日付を過ぎた「管理目標」は、直近表示では1行にまとめる（自分で決めた目安なので、1件ずつ警告しない）
  function isPastTarget(it) {
    return it.classList.contains("is-past") && it.getAttribute("data-type") === "管理目標";
  }

  function apply() {
    var shown = 0, past = 0;
    items.forEach(function (it) {
      var d = it.getAttribute("data-date");
      var end = it.getAttribute("data-end") || d;
      var ok = theme === "all" || it.getAttribute("data-theme") === theme;
      if (mode === "near") {
        if (ok && isPastTarget(it)) {
          past++;
          ok = showPast;
        } else {
          ok = ok && !!d && d <= limit && end >= from;
        }
      }
      it.hidden = !ok;
      if (ok) shown++;
    });
    groups.forEach(function (g) {
      g.hidden = !g.querySelector(".tl-item:not([hidden])");
    });
    if (pastsum) {
      pastsum.hidden = mode !== "near" || past === 0;
      pastsum.querySelector("[data-past-count]").textContent = past;
      pastBtn.textContent = showPast ? "隠す" : "表示する";
      pastBtn.setAttribute("aria-expanded", showPast ? "true" : "false");
    }
    empty.hidden = shown > 0 || (pastsum && !pastsum.hidden);
  }

  if (pastBtn) pastBtn.addEventListener("click", function () { showPast = !showPast; apply(); });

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
