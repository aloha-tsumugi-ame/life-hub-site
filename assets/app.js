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

  // 今日の欄（朝に見る）: 日付・天気・シフト・ごみ。データはノートの表から生成した #today-data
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
  function cell(title, href) {
    var c = el("section", "mo-cell"), h = el("h2", "mo-h");
    if (href) {
      var a = el("a", null, title);
      a.href = href;
      h.appendChild(a);
    } else {
      h.textContent = title;
    }
    c.appendChild(h);
    return c;
  }
  function nextLine(label, text, none) {
    var p = el("p", "mo-next");
    p.appendChild(el("span", "mo-nk", label));
    p.appendChild(el("span", none ? "is-none" : null, text));
    return p;
  }
  // 天気コード（WMO）→ 日本語
  function wmo(c) {
    if (c === 0) return "快晴";
    if (c === 1) return "晴れ";
    if (c === 2) return "晴れ時々くもり";
    if (c === 3) return "くもり";
    if (c === 45 || c === 48) return "霧";
    if (c >= 51 && c <= 57) return "霧雨";
    if (c === 61 || c === 80) return "小雨";
    if (c === 63 || c === 81) return "雨";
    if (c === 65 || c === 82) return "強い雨";
    if (c === 66 || c === 67) return "みぞれ";
    if (c === 71 || c === 85) return "小雪";
    if (c === 73 || c === 75 || c === 77 || c === 86) return "雪";
    if (c >= 95) return "雷雨";
    return "—";
  }
  var todayData = document.getElementById("today-data");
  var mo = document.querySelector("[data-morning]");
  if (todayData && mo) {
    var data = {};
    try { data = JSON.parse(todayData.textContent); } catch (e) { data = {}; }
    var g = data.garbage || {}, s = data.shift || {}, w = data.weather || {};
    var tomorrow = addDays(today, 1);
    var garbageOf = function (iso) {
      var d = new Date(iso + "T00:00:00Z"), mmdd = iso.slice(5);
      if ((g.off || []).some(function (r) { return r.from <= mmdd && mmdd <= r.to; })) return [];
      var wd = d.getUTCDay(), nth = Math.ceil(d.getUTCDate() / 7), list = [];
      if (g.weekly && g.weekly[wd]) list.push(g.weekly[wd]);
      (g.nth || []).forEach(function (x) {
        if (x.wd === wd && x.n.indexOf(nth) >= 0) list.push(x.text);
      });
      return list;
    };

    // 見出し: 大きな日付
    var head = el("div", "mo-head"), td = new Date(today + "T00:00:00Z");
    head.appendChild(el("p", "mo-k", "今日"));
    var date = el("p", "mo-date", (td.getUTCMonth() + 1) + "月" + td.getUTCDate() + "日");
    date.appendChild(el("span", "mo-wd", "（" + DAYS[td.getUTCDay()] + "）"));
    head.appendChild(date);
    var now = el("p", "mo-now");
    head.appendChild(now);
    mo.appendChild(head);
    var grid = el("div", "mo-grid");

    // 天気（取得は閲覧時。失敗しても他の欄は表示する）
    var wc = cell("天気");
    var wMain = el("p", "mo-main is-none", "取得中…"), wSub = el("p", "mo-sub"), wNext = el("p", "mo-next");
    wc.appendChild(wMain);
    wc.appendChild(wSub);
    wc.appendChild(wNext);
    var credit = el("p", "mo-credit");
    var ca = el("a", null, "Open-Meteo");
    ca.href = "https://open-meteo.com/";
    ca.rel = "noopener";
    ca.target = "_blank";
    credit.appendChild(document.createTextNode((w.place || "") + " ・ 天気データ: "));
    credit.appendChild(ca);
    wc.appendChild(credit);
    grid.appendChild(wc);

    // シフト
    var sc = cell(data.shiftLabel || "シフト", s.href);
    var sv = (s.days || {})[today], sn = (s.days || {})[tomorrow];
    sc.appendChild(el("p", "mo-main" + (!sv || sv === "休み" ? " is-off" : ""), sv || "未登録"));
    sc.appendChild(nextLine("明日", sn || "未登録", !sn || sn === "休み"));
    grid.appendChild(sc);

    // ごみ: 今日と次回（次に収集がある日）
    var gc = cell("ごみ", g.href), gl = garbageOf(today);
    gc.appendChild(el("p", "mo-main" + (gl.length ? "" : " is-off"), gl.length ? gl.join("、") : "収集なし"));
    if (gl.length && g.until) gc.appendChild(el("p", "mo-sub", g.until + "に出す"));
    for (var i = 1; i <= 14; i++) {
      var nd = addDays(today, i), nl = garbageOf(nd);
      if (nl.length) {
        gc.appendChild(nextLine("次回", (i === 1 ? "明日 " : mdw(nd) + " ") + nl.join("、")));
        break;
      }
    }
    grid.appendChild(gc);
    mo.appendChild(grid);
    document.documentElement.classList.add("has-today");

    if (w.lat != null && window.fetch) {
      var url = "https://api.open-meteo.com/v1/forecast?latitude=" + w.lat + "&longitude=" + w.lon +
        "&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
        "&timezone=Asia%2FTokyo&forecast_days=2";
      var deg = function (v) { return v == null ? "—" : Math.round(v) + "°"; };
      var pct = function (v) { return v == null ? "—" : v + "%"; };
      fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
        var d = j.daily || {}, k = (d.time || []).indexOf(today);
        if (k < 0) throw new Error("no data");
        wMain.className = "mo-main";
        wMain.textContent = wmo(d.weather_code[k]);
        wSub.textContent = "最高 " + deg(d.temperature_2m_max[k]) + " / 最低 " + deg(d.temperature_2m_min[k]) +
          " ・ 降水確率 " + pct(d.precipitation_probability_max[k]);
        if (d.time[k + 1]) {
          wNext.appendChild(el("span", "mo-nk", "明日"));
          wNext.appendChild(el("span", null, wmo(d.weather_code[k + 1]) + " " + deg(d.temperature_2m_max[k + 1]) + "/" +
            deg(d.temperature_2m_min[k + 1]) + " ・ 降水 " + pct(d.precipitation_probability_max[k + 1])));
        }
        if (j.current) now.textContent = "いまの気温 " + deg(j.current.temperature_2m);
      }).catch(function () {
        wMain.textContent = "天気を取得できませんでした";
      });
    }
  }

  // 詳細ページの表: 1列目が今日の日付の行に印を付ける（シフト表など）
  document.querySelectorAll(".tbl tbody tr").forEach(function (tr) {
    var c = tr.querySelector("td");
    if (c && c.textContent.trim().indexOf(today) === 0) tr.classList.add("is-today");
  });

  // シフトのカレンダー: 今日の日に印を付ける
  document.querySelectorAll('.cal td[data-date="' + today + '"]').forEach(function (td) {
    td.classList.add("is-today");
    td.setAttribute("aria-current", "date");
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
