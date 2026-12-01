/* 桃園市政監督：前台（hash 路由，無框架） */
(function () {
  "use strict";
  var CFG = window.TW_CONFIG || {}, D = null;
  var $main = document.getElementById("main");

  // ---------- 小工具 ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }
  function link(href, text) { return '<a href="' + href + '">' + esc(text) + "</a>"; }
  function src(u, label) {
    var s = safeUrl(u);
    return s ? '<a class="src" href="' + esc(s) + '" target="_blank" rel="noopener">' + esc(label || "出處") + " ↗</a>" : "";
  }
  var STATUS = ["未啟動", "規劃中", "進行中", "已完成", "部分完成／調整"];
  function statusPill(s) {
    var i = STATUS.indexOf(s);
    return '<span class="pill st' + (i < 0 ? "x" : i) + '">' + esc(s || "未填") + "</span>";
  }
  function srcType(t) {
    return t ? '<span class="tag ' + (t === "選舉公報" ? "gz" : t === "競選期間說法" ? "cm" : "nw") + '">' + esc(t) + "</span>" : "";
  }
  function agencyName(id) { var a = D.agency[id]; return a ? a["名稱"] : id; }
  function agencyLink(id) { return D.agency[id] ? link("#/agency/" + id, agencyName(id)) : esc(id); }
  function personLink(id) { var p = D.person[id]; return p ? link("#/person/" + id, p["姓名"]) : esc(id); }
  function policyLink(id) { var p = D.policy[id]; return p ? link("#/policy/" + id, p["政策名稱"]) : esc(id); }
  function cllrLink(id) { var c = D.councillor[id]; return c ? link("#/councillor/" + id, c["姓名"]) : esc(id); }
  function empty(msg) { return '<p class="empty">' + esc(msg) + "</p>"; }
  function videoLink(q) {
    var u = safeUrl(q["影片網址"]); if (!u) return q["開始時間"] ? '<span class="muted">' + esc(q["開始時間"]) + "</span>" : "";
    var t = q["開始時間"] || "", sec = t.split(":").reduce(function (a, b) { return a * 60 + (+b || 0); }, 0);
    if (sec && /youtu\.?be/.test(u)) u += (u.indexOf("?") < 0 ? "?" : "&") + "t=" + sec;
    return '<a class="src" href="' + esc(u) + '" target="_blank" rel="noopener">▶ 影片' + (t ? " " + esc(t) : "") + "</a>";
  }

  // 質詢卡片（各頁共用）
  function qCard(q, hide) {
    hide = hide || {};
    var role = D.roleAt(q["答詢人物ID"], q["日期"]);
    var who = [];
    if (!hide.cllr) who.push('<b>' + cllrLink(q["議員ID"]) + "</b> 質詢");
    if (!hide.person && q["答詢人物ID"]) who.push("答詢：" + personLink(q["答詢人物ID"]) + (role ? "（" + esc(agencyName(role["局處ID"]) + role["職稱"]) + "）" : ""));
    else if (!hide.agency && q["答詢局處ID"]) who.push("答詢：" + agencyLink(q["答詢局處ID"]));
    var pol = q._policies.length ? '<div class="rel">相關政策：' + q._policies.map(policyLink).join("、") + "</div>" : "";
    return '<li class="q"><div class="qh"><time>' + esc(q["日期"]) + "</time> " + esc(q["會議"] || "") +
      (q["主題"] ? ' · <b>' + esc(q["主題"]) + "</b>" : "") + "</div>" +
      '<div class="who">' + who.join("　") + "</div>" +
      (q["摘要"] ? "<p>" + esc(q["摘要"]) + "</p>" : "") + pol +
      '<div class="meta">' + q._tags.map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("") + videoLink(q) + "</div></li>";
  }
  function qList(arr, hide) { return arr.length ? '<ul class="qs">' + arr.map(function (q) { return qCard(q, hide); }).join("") + "</ul>" : empty("目前沒有相關質詢紀錄。"); }

  // 進度時間軸
  function steps(arr, showPolicy) {
    if (!arr.length) return empty("還沒有公開進度紀錄。");
    return '<ol class="tl">' + arr.map(function (s) {
      return "<li><time>" + esc(s["日期"]) + '</time><div><span class="tag step">' + esc(s["環節"] || "其他") + "</span>" +
        (showPolicy ? " " + policyLink(s["政策ID"]) : "") +
        (s["局處ID"] ? ' <span class="muted">主管機關：</span>' + agencyLink(s["局處ID"]) : "") +
        (s["狀態變更為"] ? " → " + statusPill(s["狀態變更為"]) : "") +
        (s["說明"] ? "<p>" + esc(s["說明"]) + "</p>" : "") + src(s["出處網址"]) + "</div></li>";
    }).join("") + "</ol>";
  }

  // ---------- 頁面 ----------
  var R = {};

  R.home = function () {
    var P = D.T["政策"], cnt = {};
    STATUS.forEach(function (s) { cnt[s] = 0; });
    P.forEach(function (p) { if (cnt[p["目前狀態"]] != null) cnt[p["目前狀態"]]++; });
    var total = P.length || 1;
    var bar = STATUS.map(function (s, i) {
      return cnt[s] ? '<span class="seg st' + i + '" style="flex:' + cnt[s] + '" title="' + s + " " + cnt[s] + '"></span>' : "";
    }).join("");
    var legend = STATUS.map(function (s, i) {
      return '<a class="lg" href="#/policies?st=' + encodeURIComponent(s) + '"><span class="dot st' + i + '"></span>' + s + " <b>" + cnt[s] + "</b></a>";
    }).join("");
    var gz = P.filter(function (p) { return p["來源類型"] === "選舉公報"; }).length;
    return '<section class="hero"><h1>' + esc(CFG.siteName || "桃園市政監督") + "</h1>" +
      "<p>追蹤" + (CFG.mayor ? "桃園市長 <b>" + esc(CFG.mayor) + "</b>" : "桃園市長") + "的政見執行進度，以及市議員在議會的質詢表現。所有內容都附公開出處。</p>" +
      '<p class="stance">對所有政黨、所有首長與議員，用同一套標準檢驗。' + link("#/about", "編輯原則") + "</p></section>" +
      '<section class="card"><h2>政見進度 <small>' + P.length + " 項（選舉公報 " + gz + " 項）</small></h2>" +
      '<div class="bar">' + bar + '</div><div class="legend">' + legend + "</div>" +
      '<a class="more" href="#/policies">看全部政見 →</a></section>' +
      '<div class="grid2"><section class="card"><h2>最新進度</h2>' + steps(D.T["進度"].slice(0, 5), true) + '<a class="more" href="#/policies">更多 →</a></section>' +
      '<section class="card"><h2>最新質詢</h2>' + qList(D.T["質詢"].slice(0, 5)) + '<a class="more" href="#/questions">更多 →</a></section></div>' +
      '<div class="grid3">' +
      '<a class="tile" href="#/agencies"><b>' + D.T["局處"].length + "</b><span>局處與職掌</span></a>" +
      '<a class="tile" href="#/councillors"><b>' + D.T["議員"].length + "</b><span>市議員</span></a>" +
      '<a class="tile" href="#/questions"><b>' + D.T["質詢"].length + "</b><span>質詢紀錄</span></a></div>";
  };

  R.policies = function (q) {
    var st = q.st || "", ty = q.ty || "", cat = q.cat || "";
    var cats = []; D.T["政策"].forEach(function (p) { if ((p["領域"] || p["類別"]) && cats.indexOf((p["領域"] || p["類別"])) < 0) cats.push((p["領域"] || p["類別"])); });
    var list = D.T["政策"].filter(function (p) {
      return (!st || p["目前狀態"] === st) && (!ty || p["來源類型"] === ty) && (!cat || (p["領域"] || p["類別"]) === cat);
    });
    function chips(key, vals, cur) {
      return ['<a class="chip' + (cur ? "" : " on") + '" href="' + qs(q, key, "") + '">全部</a>'].concat(vals.map(function (v) {
        return '<a class="chip' + (cur === v ? " on" : "") + '" href="' + qs(q, key, v) + '">' + esc(v) + "</a>";
      })).join("");
    }
    return "<h1>政見追蹤</h1>" + subtabs(PO_TABS, "#/policies") +
      '<div class="filters"><div><span>來源</span>' + chips("ty", ["選舉公報", "競選期間說法", "就職後新增"], ty) + "</div>" +
      "<div><span>狀態</span>" + chips("st", STATUS, st) + "</div>" +
      (cats.length ? "<div><span>領域</span>" + chips("cat", cats, cat) + "</div>" : "") + "</div>" +
      '<p class="muted">' + list.length + " 項</p>" +
      (list.length ? statusSummary(list) + groupByDom(list).map(function (g) {
        return (g.dom ? '<h2 class="pdom">' + esc(g.dom) + " <small>" + g.items.length + " 項</small></h2>" : "") +
          '<ul class="prows">' + g.items.map(prow).join("") + "</ul>";
      }).join("") : empty("沒有符合條件的政見。"));
  };

  // ---------- 政見長條 ----------
  var STAGES = ["未啟動", "規劃中", "進行中", "已完成"];
  function stageBar(status) {
    var adj = status === "部分完成／調整", i = adj ? 3 : STAGES.indexOf(status), col = STC[STATUS.indexOf(status)] || "#bbb";
    var cells = STAGES.map(function (s, k) {
      var on = i >= 0 && k <= i;
      return '<span class="sg' + (on ? " on" : "") + (k === i ? " cur" : "") + '"' + (on ? ' style="background:' + col + '"' : "") + "></span>";
    }).join("");
    var labels = STAGES.map(function (s, k) { return '<span class="' + (k === i && !adj ? "cur" : "") + '">' + s + "</span>"; }).join("");
    return '<div class="sbar2' + (i < 0 ? " none" : "") + '" role="img" aria-label="狀態：' + esc(status || "未填") + '">' +
      '<div class="sgs">' + cells + '</div><div class="sgl">' + labels + "</div></div>";
  }
  function prow(p) {
    var last = p._steps[0], lead = p._agencies.filter(function (r) { return r["角色"] === "主責"; })[0];
    return '<li><a class="prow" href="#/policy/' + esc(p["政策ID"]) + '">' +
      '<div class="pmain"><div class="top">' + statusPill(p["目前狀態"]) + srcType(p["來源類型"]) +
      (p["需中央配合"] === "是" ? '<span class="tag cen">需中央配合</span>' : "") + "</div>" +
      "<h3>" + esc(p["政策名稱"]) + "</h3>" +
      '<div class="muted">' + (lead ? "主責：" + esc(agencyName(lead["局處ID"])) : "尚未標註主責局處") + "</div></div>" +
      '<div class="pstat">' + stageBar(p["目前狀態"]) +
      '<div class="plast">' + (last ? "最新：" + esc(last["環節"]) + "・" + esc(last["日期"]) : '<span class="muted">尚無公開進度紀錄</span>') + "</div></div></a></li>";
  }
  function groupByDom(list) {
    var out = [], idx = {};
    list.forEach(function (p) {
      var d = p["領域"] || p["類別"] || "未分類";
      if (!(d in idx)) { idx[d] = out.length; out.push({ dom: d, items: [] }); }
      out[idx[d]].items.push(p);
    });
    // 完成度由高到低；同完成度看最新進度日期（新的在前）
    var RANK = { "已完成": 5, "部分完成／調整": 4, "進行中": 3, "規劃中": 2, "未啟動": 1 };
    var rk = function (p) { return RANK[p["目前狀態"]] || 0; };
    var ld = function (p) { return p._steps[0] ? p._steps[0]["日期"] : ""; };
    var cmp = function (a, b) { return rk(b) - rk(a) || (ld(b) > ld(a) ? 1 : ld(b) < ld(a) ? -1 : 0); };
    var avg = function (g) { return g.items.reduce(function (s, p) { return s + rk(p); }, 0) / g.items.length; };
    out.forEach(function (g) { g.items.sort(cmp); });
    out.sort(function (a, b) { return avg(b) - avg(a); });
    return out.length > 1 ? out : [{ dom: "", items: list.slice().sort(cmp) }];
  }
  function statusSummary(list) {
    var c = STATUS.map(function (s) { return list.filter(function (p) { return p["目前狀態"] === s; }).length; });
    var none = list.length - c.reduce(function (a, b) { return a + b; }, 0);
    var seg = c.map(function (n, i) { return n ? '<span style="flex:' + n + ";background:" + STC[i] + '" title="' + STATUS[i] + " " + n + ' 項"></span>' : ""; }).join("") +
      (none ? '<span class="nf" style="flex:' + none + '" title="未填 ' + none + ' 項"></span>' : "");
    var lg = c.map(function (n, i) { return n ? '<span class="lgr"><span class="dot" style="background:' + STC[i] + '"></span>' + STATUS[i] + " <b>" + n + "</b></span>" : ""; }).join("") +
      (none ? '<span class="lgr"><span class="dot nf"></span>未填 <b>' + none + "</b></span>" : "");
    return '<div class="psum"><div class="psumbar">' + seg + '</div><div class="legend">' + lg + "</div></div>";
  }

  R.policy = function (id) {
    var p = D.policy[id]; if (!p) return notFound();
    var last = p._steps[0];
    var roles = ["主責", "協辦", "需中央配合"];
    var ag = roles.map(function (r) {
      var rows = p._agencies.filter(function (x) { return x["角色"] === r; });
      return rows.length ? "<li><b>" + r + "</b>　" + rows.map(function (x) {
        var h = D.head(x["局處ID"]);
        return agencyLink(x["局處ID"]) + (h ? '<span class="muted">（' + esc(h["職稱"]) + " " + personLink(h["人物ID"]) + "）</span>" : "") +
          (x["依據說明"] ? '<div class="why">' + esc(x["依據說明"]) + " " + src(x["出處網址"]) + "</div>" : "");
      }).join("") + "</li>" : "";
    }).join("");
    return '<nav class="crumb">' + link("#/policies", "政見追蹤") + " / " + esc(p["政策ID"]) + "</nav>" +
      "<h1>" + esc(p["政策名稱"]) + "</h1>" +
      '<div class="top">' + statusPill(p["目前狀態"]) + srcType(p["來源類型"]) + ((p["領域"] || p["類別"]) ? '<span class="tag">' + esc((p["領域"] || p["類別"])) + "</span>" : "") +
      (p["需中央配合"] === "是" ? '<span class="tag cen">需中央配合</span>' : "") +
      (p["狀態更新日"] ? '<span class="muted">狀態更新：' + esc(p["狀態更新日"]) + "</span>" : "") + "</div>" +
      (p["原文"] ? '<blockquote class="' + (p["來源類型"] === "選舉公報" ? "gz" : "cm") + '">' + esc(p["原文"]) +
        "<footer>" + esc(p["市長"] || "") + "・" + esc(p["來源類型"] || "") + " " + src(p["出處網址"]) + "</footer></blockquote>" : "") +
      '<section class="card"><h2>目前停在哪裡</h2>' + (last ?
        '<p class="now"><span class="tag step">' + esc(last["環節"]) + "</span>" + (last["局處ID"] ? " 主管機關：" + agencyLink(last["局處ID"]) : "") +
        '　<span class="muted">最後一筆公開紀錄：' + esc(last["日期"]) + "</span></p>" +
        '<p class="fine">依公開資料標示最新的環節與主管機關；停在某環節不等於該局處有責任，原因以有出處的說明為準。</p>'
        : empty("還沒有公開進度紀錄。")) + "</section>" +
      '<section class="card"><h2>參與的局處</h2>' + (ag ? '<ul class="roles">' + ag + "</ul>" : empty("尚未標註負責局處。")) + "</section>" +
      '<section class="card"><h2>進度紀錄</h2>' + steps(p._steps) + "</section>" +
      '<section class="card"><h2>議會質詢</h2>' + qList(p._qs) + "</section>" +
      (p["備註"] ? '<p class="fine">備註：' + esc(p["備註"]) + "</p>" : "");
  };

  R.agencies = function () {
    var ROOT = "D000", root = D.agency[ROOT];
    var L = [["一級機關", "一級機關"], ["區公所", "區公所"], ["其他", "事業機構與行政法人"], ["中央機關", "中央機關"]];
    // 二級機關收在上級卡片裡；其餘依層級分組
    var list = D.T["局處"].filter(function (a) { return a["局處ID"] !== ROOT && a["層級"] !== "二級機關"; });
    function card(a) {
      var h = D.head(a["局處ID"]);
      var kids = a._children.filter(function (c) { return c["層級"] === "二級機關"; });
      return '<li><a href="#/agency/' + esc(a["局處ID"]) + '"><b>' + esc(a["名稱"]) + "</b>" +
        '<span class="muted">' + (h ? esc(h["職稱"]) + " " + esc((D.person[h["人物ID"]] || {})["姓名"] || "") : "") + "</span>" +
        "<p>" + esc(a["職掌摘要"]) + "</p>" +
        (kids.length ? '<div class="sub">下屬：' + kids.map(function (c) { return esc(c["名稱"]); }).join("、") + "</div>" : "") +
        "</a></li>";
    }
    var top = "";
    if (root) {
      var h = D.head(ROOT);
      top = '<a class="rootcard" href="#/agency/' + ROOT + '"><b>' + esc(root["名稱"]) + "</b>" +
        (h ? '<span class="muted">' + esc(h["職稱"]) + " " + esc((D.person[h["人物ID"]] || {})["姓名"] || "") + "</span>" : "") +
        "<p>" + esc(root["職掌摘要"]) + "</p></a>";
    }
    return "<h1>局處與職掌</h1>" + subtabs(AG_TABS, "#/agencies") + "<p class=\"muted\">點進局處可看職掌、歷任首長、負責的政見與被質詢紀錄。</p>" + top +
      L.map(function (g) {
        var arr = list.filter(function (a) { return (a["層級"] || "其他") === g[0]; });
        return arr.length ? "<h2>" + g[1] + ' <small>' + arr.length + '</small></h2><ul class="ags">' + arr.map(card).join("") + "</ul>" : "";
      }).join("");
  };


  // ---------- 編制員額（背景資訊，不做任何換算） ----------
  var STAFF_SRC = "https://opendata.tycg.gov.tw/datalist/f542c86c-1221-4505-a748-fc4d33680cbc";
  function spark(series) {
    var pts = series.filter(function (p) { return p[1] != null; });
    if (pts.length < 3) return "";
    var W = 260, H = 70, px = 14, py = 18, n = series.length;
    var vs = pts.map(function (p) { return p[1]; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    if (hi === lo) { hi += 1; lo -= 1; }
    var X = function (i) { return px + i * (W - 2 * px) / (n - 1); }, Y = function (v) { return H - py - (v - lo) / (hi - lo) * (H - 2 * py); };
    var d = "", pen = false;
    series.forEach(function (p, i) { if (p[1] == null) { pen = false; return; } d += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(p[1]).toFixed(1); pen = true; });
    var dots = series.map(function (p, i) {
      return p[1] == null ? "" : '<g class="sp"><circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="9" fill="transparent"/><circle class="m" cx="' + X(i).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="3"/><title>' + p[0] + " 年：" + p[1] + " 人</title></g>";
    }).join("");
    return '<svg class="spark" viewBox="0 0 ' + W + " " + (H + 14) + '" role="img" aria-label="編制員額歷年變化">' +
      '<path d="' + d + '" fill="none" stroke="#00897b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' + dots +
      (function () { var f = series.findIndex(function (p) { return p[1] != null; }), l = series.length - 1; while (series[l][1] == null) l--;
        return '<text x="' + X(f).toFixed(1) + '" y="' + (Y(series[f][1]) - 6).toFixed(1) + '" class="vl">' + series[f][1] + '</text><text x="' + X(l).toFixed(1) + '" y="' + (Y(series[l][1]) - 6).toFixed(1) + '" class="vl" text-anchor="end">' + series[l][1] + "</text>"; })() +
      '<text x="' + px + '" y="' + (H + 12) + '" class="ax">' + series[0][0] + '</text><text x="' + (W - px) + '" y="' + (H + 12) + '" class="ax" text-anchor="end">' + series[n - 1][0] + "</text></svg>";
  }
  function staffSection(a) {
    var L = D.staffLatest(a);
    var kids = a._children.map(function (c) { return D.staffLatest(c); }).filter(function (x) { return x && L && x.y === L.y; });
    var kidSum = kids.reduce(function (s, x) { return s + x.v; }, 0);
    if (!L) return "";
    var first = a._staff.series.find(function (p) { return p[1] != null; });
    var tbl = '<details class="ldet"><summary>看歷年數字</summary><table class="tbl"><tr><th>年度</th><th>編制員額</th></tr>' +
      a._staff.series.map(function (p) { return "<tr><td>" + p[0] + ' 年</td><td class="num">' + (p[1] == null ? '<span class="muted">—</span>' : p[1]) + "</td></tr>"; }).join("") + "</table></details>";
    return '<section class="card"><h2>編制員額 <small>背景資訊</small></h2>' +
      '<div class="staff"><div><div class="big">' + L.v.toLocaleString() + ' <small>人</small></div><div class="muted">' + L.y + " 年編制" +
      (first && first[0] !== L.y ? "（" + first[0] + " 年 " + first[1] + " 人）" : "") + "</div>" +
      (kids.length ? '<div class="muted">所屬二級機關另有 ' + kidSum.toLocaleString() + " 人（" + kids.length + " 個機關合計）</div>" : "") + "</div>" + spark(a._staff.series) + "</div>" +
      (a._staff.note ? '<p class="fine">' + esc(a._staff.note) + "</p>" : "") + tbl +
      '<p class="fine">編制員額是法規允許的人數上限，不是實際在職人數，也不代表工作量，所以本站不拿它計算任何效率指標。' + src(STAFF_SRC, "資料來源：桃園市政府人事處") + "</p></section>";
  }

  // 首長卡：現任＋學經歷，歷任表收進折疊
  function headCard(h, hist) {
    var p = h ? D.person[h["人物ID"]] : null;
    var bio = p ? [["學歷", p["學歷"]], ["經歷", p["經歷"]]].filter(function (x) { return x[1]; }).map(function (x) {
      return "<dt>" + x[0] + "</dt><dd>" + esc(x[1]).replace(/；/g, "<br>") + "</dd>";
    }).join("") : "";
    return '<section class="card headcard"><h2>首長</h2>' +
      (h ? '<p class="now"><b class="hname">' + personLink(h["人物ID"]) + "</b> " + esc(h["職稱"]) +
        (h["到任日"] ? '<span class="muted">（' + esc(h["到任日"]) + " 到任）</span>" : '<span class="muted">（到任日待補）</span>') + "</p>" +
        (bio ? '<dl class="bio">' + bio + "</dl>" + (p["學經歷出處"] ? '<p class="fine">' + src(p["學經歷出處"], "學經歷出處") + "</p>" : "") : '<p class="fine">學經歷尚未整理。</p>')
        : empty("目前沒有首長資料。")) +
      '<details class="ldet"><summary>歷任首長</summary>' + hist + "</details></section>";
  }

  R.agency = function (id) {
    var a = D.agency[id]; if (!a) return notFound();
    var up = D.agency[a["上級局處ID"]], h = D.head(id);
    var hist = a._tenures.length ? '<table class="tbl"><tr><th>姓名</th><th>職稱</th><th>任期</th><th></th></tr>' + a._tenures.map(function (t) {
      return "<tr" + (t._current ? ' class="cur"' : "") + "><td>" + personLink(t["人物ID"]) + "</td><td>" + esc(t["職稱"]) + "</td><td>" + esc(t["到任日"]) + " – " + (t._current ? "在任" : esc(t["卸任日"])) + "</td><td>" + src(t["出處網址"]) + "</td></tr>";
    }).join("") + "</table>" : empty("還沒有任職紀錄。");
    var pol = a._policies.length ? '<ul class="plain">' + a._policies.map(function (r) {
      var p = D.policy[r["政策ID"]];
      return "<li>" + '<span class="tag">' + esc(r["角色"]) + "</span> " + policyLink(r["政策ID"]) + (p ? " " + statusPill(p["目前狀態"]) : "") + "</li>";
    }).join("") + "</ul>" : empty("目前沒有標註負責的政見。");
    return '<nav class="crumb">' + link("#/agencies", "局處與職掌") + (up ? " / " + link("#/agency/" + up["局處ID"], up["名稱"]) : "") + "</nav>" +
      "<h1>" + esc(a["名稱"]) + "</h1>" +
      '<div class="top"><span class="tag">' + esc(a["層級"] || "") + "</span>" + src(a["官網"], "官網") + src(a["出處網址"], "職掌出處") + "</div>" +
      headCard(h, hist) +
      '<section class="card"><h2>職掌</h2><p>' + esc(a["職掌摘要"] || "未填") + "</p>" +
      (up ? '<p class="muted">上級：' + agencyLink(up["局處ID"]) + "</p>" : "") +
      (a._children.length ? '<p class="muted">下屬機關（' + a._children.length + "）：" + a._children.map(function (c) { return agencyLink(c["局處ID"]); }).join("、") + "</p>" : "") +
      (a["備註"] ? '<p class="fine">' + esc(a["備註"]) + "</p>" : "") + "</section>" + staffSection(a) +
      '<section class="card"><h2>負責的政見</h2>' + pol + "</section>" +
      '<section class="card"><h2>擔任主管機關的進度</h2>' + steps(a._steps, true) + "</section>" +
      '<section class="card"><h2>被質詢紀錄</h2>' + qList(a._qs, { agency: 1 }) + "</section>";
  };

  R.person = function (id) {
    var p = D.person[id]; if (!p) return notFound();
    return '<nav class="crumb">' + link("#/agencies", "局處與職掌") + " / 官員</nav><h1>" + esc(p["姓名"]) + "</h1>" +
      (p["備註"] ? "<p>" + esc(p["備註"]) + "</p>" : "") +
      ((p["學歷"] || p["經歷"]) ? '<section class="card"><h2>學經歷</h2><dl class="bio">' + [["學歷", p["學歷"]], ["經歷", p["經歷"]]].filter(function (x) { return x[1]; }).map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + esc(x[1]).replace(/；/g, "<br>") + "</dd>"; }).join("") + "</dl>" + (p["學經歷出處"] ? '<p class="fine">' + src(p["學經歷出處"], "學經歷出處") + "</p>" : "") + "</section>" : "") +
      '<section class="card"><h2>任職紀錄</h2>' + (p._tenures.length ? '<ul class="plain">' + p._tenures.map(function (t) {
        return "<li>" + agencyLink(t["局處ID"]) + " " + esc(t["職稱"]) + '　<span class="muted">' + esc(t["到任日"]) + " – " + (t._current ? "在任" : esc(t["卸任日"])) + "</span> " + src(t["出處網址"]) + "</li>";
      }).join("") + "</ul>" : empty("還沒有任職紀錄。")) + "</section>" +
      '<section class="card"><h2>議會答詢</h2>' + qList(p._qs, { person: 1 }) + "</section>";
  };

  var DISTRICTS = { 1: "桃園區", 2: "龜山區", 3: "八德區", 4: "蘆竹區", 5: "大園區", 6: "大溪區、復興區", 7: "中壢區", 8: "平鎮區", 9: "楊梅區", 10: "龍潭區", 11: "新屋區", 12: "觀音區", 13: "平地原住民", 14: "山地原住民" };
  function distName(k) { return "第 " + esc(k) + " 選區" + (DISTRICTS[k] ? "（" + DISTRICTS[k] + "）" : ""); }
  R.councillors = function (q) {
    var party = q.party || "";
    var parties = []; D.T["議員"].forEach(function (c) { if (c["政黨"] && parties.indexOf(c["政黨"]) < 0) parties.push(c["政黨"]); });
    var list = D.T["議員"].filter(function (c) { return !party || c["政黨"] === party; });
    var dist = {}; list.forEach(function (c) { (dist[c["選區"] || "?"] = dist[c["選區"] || "?"] || []).push(c); });
    var keys = Object.keys(dist).sort(function (a, b) { return (+a || 99) - (+b || 99); });
    return "<h1>市議員</h1>" + subtabs(CL_TABS, "#/councillors") + '<p class="muted">第 4 屆（2026–2030），共 ' + D.T["議員"].length + " 席。名單依 2026-11-28 開票結果，正式結果以中央選舉委員會公告為準。</p>" +
      '<div class="filters"><div><span>政黨</span><a class="chip' + (party ? "" : " on") + '" href="' + qs(q, "party", "") + '">全部</a>' +
      parties.map(function (p) { return '<a class="chip' + (party === p ? " on" : "") + '" href="' + qs(q, "party", p) + '">' + esc(p) + "</a>"; }).join("") + "</div></div>" +
      (keys.length ? keys.map(function (k) {
        return "<h2>" + distName(k) + ' <small>' + dist[k].length + ' 席</small></h2><ul class="ags">' + dist[k].map(function (c) {
          return '<li><a href="#/councillor/' + esc(c["議員ID"]) + '"><b>' + esc(c["姓名"]) + '</b><span class="muted">' + esc(c["政黨"]) + (c["連任"] === "是" ? "・連任" : c["連任"] && c["連任"] !== "否" ? "・" + esc(c["連任"]) : "") + "</span>" +
            "<p>質詢 " + c._qs.length + " 次</p></a></li>";
        }).join("") + "</ul>";
      }).join("") : empty("還沒有議員資料。"));
  };

  R.councillor = function (id) {
    var c = D.councillor[id]; if (!c) return notFound();
    var tc = {}; c._qs.forEach(function (q) { q._tags.forEach(function (t) { tc[t] = (tc[t] || 0) + 1; }); });
    var tags = Object.keys(tc).sort(function (a, b) { return tc[b] - tc[a]; });
    return '<nav class="crumb">' + link("#/councillors", "市議員") + "</nav><h1>" + esc(c["姓名"]) + "</h1>" +
      '<div class="top"><span class="tag">' + esc(c["政黨"]) + '</span><span class="tag">' + distName(c["選區"]) + "</span>" +
      (c["屆別"] ? '<span class="tag">第 ' + esc(c["屆別"]) + " 屆</span>" : "") + (c["連任"] === "是" ? '<span class="tag">連任</span>' : "") + "</div>" +
      '<div class="grid2"><section class="card"><h2>選舉公報上說要關注的議題</h2><p>' + esc(c["公報政見摘要"] || "未填") + "</p>" + src(c["出處網址"]) + "</section>" +
      '<section class="card"><h2>實際質詢的主題</h2>' + (tags.length ? '<ul class="plain">' + tags.map(function (t) { return '<li><span class="tag">' + esc(t) + "</span> " + tc[t] + " 次</li>"; }).join("") + "</ul>" : empty("還沒有質詢紀錄。")) +
      '<p class="fine">兩欄對照：公報說要關注的議題，與實際質詢的主題是否一致。</p></section></div>' +
      '<section class="card"><h2>質詢紀錄 <small>' + c._qs.length + " 筆</small></h2>" + qList(c._qs, { cllr: 1 }) + "</section>";
  };

  R.questions = function (q) {
    var tag = q.tag || "";
    var all = {}; D.T["質詢"].forEach(function (x) { x._tags.forEach(function (t) { all[t] = 1; }); });
    var list = D.T["質詢"].filter(function (x) { return !tag || x._tags.indexOf(tag) >= 0; });
    return "<h1>質詢紀錄</h1>" +
      '<div class="filters"><div><span>標籤</span><a class="chip' + (tag ? "" : " on") + '" href="' + qs(q, "tag", "") + '">全部</a>' +
      Object.keys(all).map(function (t) { return '<a class="chip' + (tag === t ? " on" : "") + '" href="' + qs(q, "tag", t) + '">' + esc(t) + "</a>"; }).join("") + "</div></div>" +
      qList(list);
  };

  R.about = function () {
    return "<h1>編輯原則</h1>" +
      '<p class="draft">草稿：請站長確認後再正式公開。</p>' +
      '<section class="card"><h2>瀏覽與分享次數</h2><p>本站用 GoatCounter 計算瀏覽與字卡分享次數：不使用 cookie、不記錄個人資料，只統計次數。用「我的位置」找議員時，位置只在你的瀏覽器裡計算，不會傳出去。</p></section>' +
      '<section class="card"><h2>同一套標準</h2><p>不論政黨，所有首長與議員都用同一套標準檢驗；做到的、沒做到的、不恰當的言行，都依公開資料記錄。</p></section>' +
      '<section class="card"><h2>政見的基準</h2><ul class="plain">' +
      '<li><span class="tag gz">選舉公報</span>候選人登記在選舉公報上的政見，是正式承諾，也是主要追蹤基準。</li>' +
      '<li><span class="tag cm">競選期間說法</span>報導、政見會、文宣中的承諾，一樣追蹤，但標明出處，並和公報分開計算。</li>' +
      '<li><span class="tag cen">需中央配合</span>需要中央修法、核定或補助才能完成的政見會另外標示，避免把中央的進度算在市府頭上。</li></ul></section>' +
      '<section class="card"><h2>政見狀態的判定標準</h2><table class="tbl">' +
      [["未啟動", "沒有預算、沒有公開計畫"], ["規劃中", "有公開的計畫、研究案或說明"], ["進行中", "已編列預算或已發包"], ["已完成", "有可驗收的成果"], ["部分完成／調整", "範圍縮小或做法改變，並說明改了什麼"]]
        .map(function (r) { return "<tr><td>" + statusPill(r[0]) + "</td><td>" + r[1] + "</td></tr>"; }).join("") +
      "</table><p class=\"fine\">每次狀態改變都附上公開證據。判定標準公開後不任意更改；若有調整，會記錄調整日期與原因。</p></section>" +
      '<section class="card"><h2>「卡在哪裡」怎麼寫</h2><p>只標示公開資料看得到的最新環節與主管機關。停在某個環節，不等於該局處有責任；「為什麼卡住」只有在議會答詢、審計報告或報導有明確說明時才寫，並附出處。</p></section>' +
      '<section class="card"><h2>議員怎麼看</h2><p>議員沒有執行權，因此不用「達成率」評分，而是看議會表現：質詢了什麼、答詢官員怎麼回、與選舉公報上說要關注的議題是否一致。</p></section>' +
      '<section class="card"><h2>更正與合作揭露</h2><p>發現錯誤歡迎指正，確認後會修正並保留修正紀錄。若資料由議員辦公室或其他單位提供，會在該筆資料標明來源；本平台不收取政黨或候選人的任何費用。</p></section>';
  };

  // ---------- 視覺化共用 ----------
  var ROLE = { "主責": { c: "#00897b", dash: "7 4", w: 2.2 }, "協辦": { c: "#6b6fd6", dash: "3 4", w: 1.6 }, "需中央配合": { c: "#cf6a26", dash: "1.5 4", w: 1.8 } };
  var STC = ["#9aa3a3", "#3b7dd8", "#d99a1b", "#2e9a5b", "#8a63c9"];
  function subtabs(items, cur) {
    return '<nav class="subtabs">' + items.map(function (x) { return '<a href="' + x[0] + '"' + (x[0] === cur ? ' class="on"' : "") + ">" + x[1] + "</a>"; }).join("") + "</nav>";
  }
  var AG_TABS = [["#/agencies", "局處列表"], ["#/org", "組織圖"], ["#/load", "負擔與進度"]];
  var PO_TABS = [["#/policies", "政見列表"], ["#/map", "政策與局處關聯圖"]];
  function kindOf(a) { var n = a["備註"] || ""; return n.indexOf("輔助機關") === 0 ? "輔助機關" : n.indexOf("業務機關") === 0 ? "業務機關" : a["層級"]; }
  function headName(id) { var h = D.head(id); return h ? esc(h["職稱"]) + " " + esc((D.person[h["人物ID"]] || {})["姓名"] || "") : ""; }

  // ---------- 組織圖 ----------
  R.org = function () {
    var root = D.agency["D000"], L1 = D.T["局處"].filter(function (a) { return a["層級"] === "一級機關"; });
    function node(a) {
      var kids = a._children.filter(function (c) { return c["層級"] === "二級機關"; });
      return '<div class="on1"><a class="onode" href="#/agency/' + esc(a["局處ID"]) + '"><b>' + esc(a["名稱"]) + "</b><span>" + headName(a["局處ID"]) + "</span></a>" +
        (kids.length ? '<details><summary>' + kids.length + " 個下屬機關</summary><ul>" + kids.map(function (k) { return '<li><a href="#/agency/' + esc(k["局處ID"]) + '">' + esc(k["名稱"]) + "</a></li>"; }).join("") + "</ul></details>" : "") + "</div>";
    }
    function branch(title, arr, note) {
      return arr.length ? '<section class="obranch"><h2>' + title + " <small>" + arr.length + "</small></h2>" + (note ? '<p class="fine">' + note + "</p>" : "") + '<div class="ogrid">' + arr.map(node).join("") + "</div></section>" : "";
    }
    var biz = L1.filter(function (a) { return kindOf(a) !== "輔助機關"; }), sup = L1.filter(function (a) { return kindOf(a) === "輔助機關"; });
    var dist = D.T["局處"].filter(function (a) { return a["層級"] === "區公所"; }), ent = D.T["局處"].filter(function (a) { return a["層級"] === "其他" && a["局處ID"] !== "D000"; });
    var vice = D.T["任職"].filter(function (t) { return t["局處ID"] === "D000" && t._current && t["職稱"] !== "市長"; });
    return "<h1>局處與職掌</h1>" + subtabs(AG_TABS, "#/org") +
      '<div class="otop">' + (root ? '<a class="onode root" href="#/agency/D000"><b>' + esc(root["名稱"]) + "</b><span>" + headName("D000") + "</span></a>" : "") +
      (vice.length ? '<div class="ovice">' + vice.map(function (t) { return esc(t["職稱"]) + " " + personLink(t["人物ID"]); }).join("　") + "</div>" : "") + "</div>" +
      '<div class="otrunk"></div>' +
      branch("業務機關", biz, "負責對市民的各項業務") + branch("輔助機關", sup, "負責市府內部的人事、預算、法制、管考等支援工作") +
      branch("區公所", dist, "派出機關，由市長指揮命令，受民政局指導與監督；復興區為山地原住民自治區") +
      branch("事業機構與行政法人", ent, "市府出資或監督") +
      '<p class="fine">依桃園市政府組織架構圖（113 年）與組織自治條例整理；點任一機關可看職掌、首長與負責的政見。</p>';
  };

  // ---------- 政策與局處關聯圖 ----------
  var MAPFOLD = null;   // 收起的領域（只存在這次瀏覽）
  R.map = function () {
    var P = D.T["政策"].slice(), rows = D.T["政策局處"].filter(function (r) { return D.policy[r["政策ID"]] && D.agency[r["局處ID"]]; });
    if (!P.length) return "<h1>政見追蹤</h1>" + subtabs(PO_TABS, "#/map") + empty("還沒有政見資料。");
    var dom = function (p) { return p["領域"] || p["類別"] || "未分類"; };
    P.sort(function (a, b) { return dom(a).localeCompare(dom(b)) || a["政策ID"].localeCompare(b["政策ID"]); });
    var doms = []; P.forEach(function (p) { if (doms.indexOf(dom(p)) < 0) doms.push(dom(p)); });
    if (!MAPFOLD) MAPFOLD = {};
    var RANK = { "主責": 3, "需中央配合": 2, "協辦": 1 };
    // 版面：左欄依領域排列；收起的領域只佔一列，線依局處合併
    var RH = 34, top = 30, W = 900, PX = 290, AX = 610, h, y = top;
    var nodes = [], links = [], heads = "";
    doms.forEach(function (d) {
      var ps = P.filter(function (p) { return dom(p) === d; }), fold = !!MAPFOLD[d];
      heads += '<g class="mdomh" data-dom="' + esc(d) + '" tabindex="0" role="button" aria-expanded="' + !fold + '"><rect x="4" y="' + y + '" width="' + (PX - 4) + '" height="' + (RH * 0.8) + '" fill="transparent"/>' +
        '<text class="mdom" x="8" y="' + (y + 16) + '">' + (fold ? "▸ " : "▾ ") + esc(d) + "　" + ps.length + "</text></g>";
      y += RH * 0.8;
      if (fold) {
        var gid = "G:" + d, agg = {};
        ps.forEach(function (p) { rows.forEach(function (r) {
          if (r["政策ID"] !== p["政策ID"]) return;
          var k = r["局處ID"], g = agg[k] || (agg[k] = { role: r["角色"], n: 0 });
          g.n++; if ((RANK[r["角色"]] || 0) > (RANK[g.role] || 0)) g.role = r["角色"];
        }); });
        nodes.push({ id: gid, y: y + RH / 2, fold: d, n: ps.length, st: STATUS.map(function (x) { return ps.filter(function (p) { return p["目前狀態"] === x; }).length; }) });
        Object.keys(agg).forEach(function (k) { links.push({ p: gid, a: k, role: agg[k].role, n: agg[k].n, t: d + "（" + agg[k].n + " 項）→ " + agencyName(k) }); });
        y += RH;
      } else ps.forEach(function (p) {
        nodes.push({ id: p["政策ID"], y: y + RH / 2, p: p });
        rows.forEach(function (r) { if (r["政策ID"] === p["政策ID"]) links.push({ p: p["政策ID"], a: r["局處ID"], role: r["角色"], n: 1, t: p["政策名稱"] + " → " + agencyName(r["局處ID"]) + "（" + r["角色"] + "）" }); });
        y += RH;
      });
    });
    // 右欄：局處依連到的政見平均高度排序（減少交叉），平均分布在整個高度
    var ny = {}; nodes.forEach(function (n) { ny[n.id] = n.y; });
    var bc = {}; links.forEach(function (l) { var w = l.role === "主責" ? 3 : 1, o = bc[l.a] || (bc[l.a] = [0, 0]); o[0] += ny[l.p] * w; o[1] += w; });
    var A = Object.keys(bc).sort(function (a, b) { return bc[a][0] / bc[a][1] - bc[b][0] / bc[b][1]; });
    var step = Math.max(RH, A.length > 1 ? (y - top - RH) / (A.length - 1) : RH), ay = {};
    A.forEach(function (id, i) { ay[id] = top + RH / 2 + (A.length > 1 ? i * step : (y - top) / 2); });
    h = Math.max(y, top + (A.length - 1) * step + RH) + 12;
    var lines = links.map(function (l) {
      var s = ROLE[l.role] || ROLE["協辦"], y1 = ny[l.p], y2 = ay[l.a], mx = (PX + AX) / 2, w = l.n > 1 ? s.w + Math.min(3, (l.n - 1) * 0.8) : s.w;
      return '<path class="mlink" data-p="' + esc(l.p) + '" data-a="' + esc(l.a) + '" d="M' + PX + " " + y1 + " C" + mx + " " + y1 + " " + mx + " " + y2 + " " + AX + " " + y2 +
        '" stroke="' + s.c + '" stroke-width="' + w.toFixed(1) + '" stroke-dasharray="' + s.dash + '"><title>' + esc(l.t) + "</title></path>";
    }).join("");
    var pn = nodes.map(function (n) {
      var y0 = n.y;
      if (n.fold) {
        var tot = n.n, x = 30, seg = n.st.map(function (c, i) { if (!c) return ""; var w = c / tot * 90, r = '<rect x="' + x.toFixed(1) + '" y="' + (y0 - 3) + '" width="' + Math.max(w - 1, 1).toFixed(1) + '" height="6" rx="2" fill="' + STC[i] + '"><title>' + STATUS[i] + " " + c + "</title></rect>"; x += w; return r; }).join("");
        return '<g class="mnode mfold" data-p="' + esc(n.id) + '" data-dom="' + esc(n.fold) + '" tabindex="0" role="button"><rect x="18" y="' + (y0 - 13) + '" width="' + (PX - 18) + '" height="26" rx="6"/>' + seg +
          '<text x="132" y="' + (y0 + 5) + '">' + tot + " 項政見（點一下展開）</text><title>" + esc(n.fold) + "：已收起 " + tot + " 項政見</title></g>";
      }
      var p = n.p, i = STATUS.indexOf(p["目前狀態"]);
      return '<a href="#/policy/' + esc(p["政策ID"]) + '"><g class="mnode" data-p="' + esc(p["政策ID"]) + '"><rect x="18" y="' + (y0 - 13) + '" width="' + (PX - 18) + '" height="26" rx="6"/>' +
        '<circle cx="32" cy="' + y0 + '" r="5" fill="' + (STC[i] || "#bbb") + '"/><text x="44" y="' + (y0 + 5) + '">' + esc(trunc(p["政策名稱"], 16)) + "</text>" +
        '<title>' + esc(p["政策名稱"] + "｜" + (p["目前狀態"] || "未填") + "｜" + (p["來源類型"] || "")) + "</title></g></a>";
    }).join("");
    var an = A.map(function (id) {
      var y0 = ay[id];
      return '<a href="#/agency/' + esc(id) + '"><g class="mnode" data-a="' + esc(id) + '"><rect x="' + AX + '" y="' + (y0 - 13) + '" width="' + (W - AX - 8) + '" height="26" rx="6"/>' +
        '<text x="' + (AX + 12) + '" y="' + (y0 + 5) + '">' + esc(trunc(agencyName(id), 13)) + "</text><title>" + esc(agencyName(id)) + "</title></g></a>";
    }).join("");
    var legend = Object.keys(ROLE).map(function (k) {
      return '<span class="lgr"><svg width="34" height="10"><line x1="0" y1="5" x2="34" y2="5" stroke="' + ROLE[k].c + '" stroke-width="' + ROLE[k].w + '" stroke-dasharray="' + ROLE[k].dash + '"/></svg>' + k + "</span>";
    }).join("") + STATUS.map(function (s, i) { return '<span class="lgr"><span class="dot" style="background:' + STC[i] + '"></span>' + s + "</span>"; }).join("");
    var table = '<details class="tview"><summary>以表格檢視</summary><table class="tbl"><tr><th>政見</th><th>局處</th><th>角色</th><th>狀態</th></tr>' +
      rows.map(function (r) { var p = D.policy[r["政策ID"]]; return "<tr><td>" + policyLink(r["政策ID"]) + "</td><td>" + agencyLink(r["局處ID"]) + "</td><td>" + esc(r["角色"]) + "</td><td>" + statusPill(p["目前狀態"]) + "</td></tr>"; }).join("") + "</table></details>";
    var nf = doms.filter(function (d) { return MAPFOLD[d]; }).length;
    var tools = doms.length > 1 ? '<div class="maptools"><button type="button" data-fold="all"' + (nf === doms.length ? " disabled" : "") + '>全部收起</button><button type="button" data-fold="none"' + (nf ? "" : " disabled") + ">全部展開</button>" +
      '<span class="muted">點領域名稱可單獨收起或展開；收起後同一局處的線會合併，線越粗代表涉及的政見越多。</span></div>' : "";
    return "<h1>政見追蹤</h1>" + subtabs(PO_TABS, "#/map") +
      '<p class="muted">左邊是政見（圓點顏色代表狀態，依領域分組），右邊是負責的局處，虛線代表兩者的關係。滑鼠移到任一項目上，會只顯示和它有關的線；點一下可進入該頁。</p>' +
      '<div class="legend">' + legend + "</div>" + tools +
      '<div class="mapwrap"><svg id="pmap" viewBox="0 0 ' + W + " " + h + '" width="' + W + '" height="' + h + '" role="img" aria-label="政策與局處關聯圖">' +
      '<text class="mhead" x="18" y="18">政見</text><text class="mhead" x="' + AX + '" y="18">局處</text>' + lines + heads + pn + an + "</svg></div>" + table;
  };
  function trunc(s, n) { s = s || ""; return s.length > n ? s.slice(0, n) + "…" : s; }
  function rerenderMap() { var y = window.scrollY; render(true); window.scrollTo(0, y); }
  function bindMap() {
    var svg = document.getElementById("pmap"); if (!svg) return;
    var toggle = function (d) { MAPFOLD[d] = !MAPFOLD[d]; rerenderMap(); };
    svg.querySelectorAll("[data-dom]").forEach(function (g) {
      var d = g.getAttribute("data-dom");
      g.addEventListener("click", function () { toggle(d); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(d); } });
    });
    $main.querySelectorAll("[data-fold]").forEach(function (b) {
      b.addEventListener("click", function () {
        var all = b.getAttribute("data-fold") === "all";
        svg.querySelectorAll(".mdomh").forEach(function (g) { MAPFOLD[g.getAttribute("data-dom")] = all; });
        rerenderMap();
      });
    });
    var links = svg.querySelectorAll(".mlink");
    function on(key, val) {
      svg.classList.add("focus");
      links.forEach(function (l) { l.classList.toggle("hi", l.getAttribute(key) === val); });
      svg.querySelectorAll(".mnode").forEach(function (n) {
        var rel = n.getAttribute(key) === val || [].some.call(links, function (l) { return l.getAttribute(key) === val && (l.getAttribute("data-p") === n.getAttribute("data-p") || l.getAttribute("data-a") === n.getAttribute("data-a")) && (n.getAttribute("data-p") || n.getAttribute("data-a")); });
        n.classList.toggle("hi", !!rel);
      });
    }
    function off() { svg.classList.remove("focus"); svg.querySelectorAll(".hi").forEach(function (x) { x.classList.remove("hi"); }); }
    svg.querySelectorAll(".mnode").forEach(function (n) {
      var k = n.getAttribute("data-p") ? "data-p" : "data-a", v = n.getAttribute(k);
      n.addEventListener("mouseenter", function () { on(k, v); }); n.addEventListener("mouseleave", off);
      n.addEventListener("focusin", function () { on(k, v); }); n.addEventListener("focusout", off);
    });
  }

  // ---------- 局處負擔與進度 ----------
  R.load = function () {
    var today = new Date().toISOString().slice(0, 10);
    var A = D.T["局處"].filter(function (a) { return a._policies.length || a._qs.length; }).map(function (a) {
      var lead = a._policies.filter(function (r) { return r["角色"] === "主責"; }), co = a._policies.length - lead.length;
      var st = STATUS.map(function (s) { return lead.filter(function (r) { var p = D.policy[r["政策ID"]]; return p && p["目前狀態"] === s; }).length; });
      var last = null; lead.forEach(function (r) { var p = D.policy[r["政策ID"]]; if (p && p._steps[0] && (!last || p._steps[0]["日期"] > last)) last = p._steps[0]["日期"]; });
      var days = last ? Math.round((Date.parse(today) - Date.parse(last)) / 864e5) : null;
      return { a: a, lead: lead.length, co: co, st: st, days: days, last: last, qs: a._qs.length };
    }).sort(function (x, y) { return (y.lead * 2 + y.co) - (x.lead * 2 + x.co) || y.qs - x.qs; });
    if (!A.length) return "<h1>局處與職掌</h1>" + subtabs(AG_TABS, "#/load") + empty("還沒有政見或質詢資料，填入後這裡會自動計算。");
    var maxN = Math.max.apply(null, A.map(function (x) { return x.lead + x.co; })) || 1, maxQ = Math.max.apply(null, A.map(function (x) { return x.qs; })) || 1;
    var rowsH = A.map(function (x) {
      var id = x.a["局處ID"], bw = function (n) { return (n / maxN * 100).toFixed(1) + "%"; };
      var stbar = x.lead ? x.st.map(function (n, i) { return n ? '<span class="seg" style="flex:' + n + ";background:" + STC[i] + '" title="' + STATUS[i] + " " + n + '"></span>' : ""; }).join("") : "";
      var plist = x.a._policies.map(function (r) { var p = D.policy[r["政策ID"]]; return p ? '<li><span class="tag">' + esc(r["角色"]) + "</span>" + policyLink(r["政策ID"]) + " " + statusPill(p["目前狀態"]) + (p._steps[0] ? ' <span class="muted">最新：' + esc(p._steps[0]["環節"]) + "（" + esc(p._steps[0]["日期"]) + "）</span>" : "") + "</li>" : ""; }).join("");
      var qlist = x.a._qs.slice(0, 5).map(function (q) { return "<li>" + esc(q["日期"]) + " " + cllrLink(q["議員ID"]) + "：" + esc(q["主題"] || "") + "</li>"; }).join("");
      var detail = (plist || qlist) ? '<details class="ldet"><summary>看政見' + (qlist ? "與質詢" : "") + "</summary>" + (plist ? '<ul class="plain">' + plist + "</ul>" : "") + (qlist ? '<div class="muted" style="margin-top:6px">近期質詢</div><ul class="plain">' + qlist + "</ul>" : "") + "</details>" : "";
      return '<tr><th scope="row">' + agencyLink(id) + detail + "</th>" +
        '<td><div class="lbar" title="主責 ' + x.lead + "、協辦 " + x.co + '"><span class="lb lead" style="width:' + bw(x.lead) + '"></span><span class="lb co" style="width:' + bw(x.co) + '"></span></div><span class="num">' + x.lead + " / " + x.co + "</span></td>" +
        '<td>' + (stbar ? '<div class="sbar">' + stbar + "</div>" : '<span class="muted">—</span>') + "</td>" +
        '<td class="num">' + (x.days == null ? '<span class="muted">—</span>' : esc(x.last) + (x.days >= 0 ? '<br><span class="muted">' + x.days + " 天前</span>" : "")) + "</td>" +
        '<td class="num">' + (function () { var L = D.staffLatest(x.a); return L ? L.v.toLocaleString() : '<span class="muted">—</span>'; })() + "</td>" +
        '<td><div class="qbar"><span style="width:' + (x.qs / maxQ * 100).toFixed(1) + '%"></span></div><span class="num">' + x.qs + "</span></td></tr>";
    }).join("");
    return "<h1>局處與職掌</h1>" + subtabs(AG_TABS, "#/load") +
      '<div class="note-card"><b>這一頁不打「效率分數」。</b>公開資料只看得到結果、看不到原因：同樣停滯，可能是局處延宕，也可能在等中央核定或議會預算。所以這裡只列出可以查證的數字，請搭配各政見的進度紀錄一起判讀。</div>' +
      '<div class="legend"><span class="lgr"><span class="sw lead"></span>主責政見</span><span class="lgr"><span class="sw co"></span>協辦政見</span>' +
      STATUS.map(function (s, i) { return '<span class="lgr"><span class="dot" style="background:' + STC[i] + '"></span>' + s + "</span>"; }).join("") + "</div>" +
      '<div class="tscroll"><table class="tbl load"><tr><th>局處</th><th>負責政見（主責 / 協辦）</th><th>主責政見的狀態</th><th>距最近公開進度</th><th>編制員額' + (D.staffYears.length ? "<br><small>" + D.staffYears[D.staffYears.length - 1] + " 年</small>" : "") + '</th><th>被質詢次數</th></tr>' + rowsH + "</table></div>" +
      '<p class="fine">排序依負擔（主責算 2、協辦算 1）。「距最近公開進度」取該局處主責政見中最新一筆進度紀錄的日期；天數長不一定代表延宕，請點進政見看原因。「編制員額」是人事處公布的法定人數上限，只當背景參考，不拿來和政見數相除。</p>';
  };

  function notFound() { return "<h1>找不到這一頁</h1><p>" + link("#/", "回首頁") + "</p>"; }

  // ---------- 路由 ----------
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, ""), qi = h.indexOf("?"), q = {};
    if (qi >= 0) { h.slice(qi + 1).split("&").forEach(function (kv) { var p = kv.split("="); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ""); }); h = h.slice(0, qi); }
    var parts = h.split("/").filter(Boolean).map(decodeURIComponent);
    return { page: parts[0] || "home", id: parts[1], q: q };
  }
  function qs(q, k, v) {
    var o = {}; Object.keys(q).forEach(function (x) { o[x] = q[x]; }); if (v) o[k] = v; else delete o[k];
    var r = parseHash(), s = Object.keys(o).map(function (x) { return encodeURIComponent(x) + "=" + encodeURIComponent(o[x]); }).join("&");
    return "#/" + r.page + (s ? "?" + s : "");
  }

  // ================= 議員地圖檢索 =================
  var CL_TABS = [["#/councillors", "議員列表"], ["#/cmap", "地圖檢索"]];
  var TOWN2D = { "桃園區": 1, "龜山區": 2, "八德區": 3, "蘆竹區": 4, "大園區": 5, "大溪區": 6, "復興區": 6, "中壢區": 7, "平鎮區": 8, "楊梅區": 9, "龍潭區": 10, "新屋區": 11, "觀音區": 12 };
  function clCard(c) {
    return '<li><a href="#/councillor/' + esc(c["議員ID"]) + '"><b>' + esc(c["姓名"]) + '</b><span class="muted">' + esc(c["政黨"]) +
      (c["連任"] && c["連任"] !== "否" ? "・" + esc(c["連任"] === "是" ? "連任" : c["連任"]) : "") + "</span><p>質詢 " + c._qs.length + " 次</p></a></li>";
  }
  R.cmap = function (q) {
    var M = window.TY_MAP;
    if (!M) return "<h1>市議員</h1>" + subtabs(CL_TABS, "#/cmap") + empty("地圖資料讀取失敗。");
    var town = q.t && TOWN2D[q.t] ? q.t : "", d = town ? TOWN2D[town] : 0;
    var byD = {}; D.T["議員"].forEach(function (c) { (byD[c["選區"]] = byD[c["選區"]] || []).push(c); });
    var paths = Object.keys(M.d).map(function (t) {
      var on = t === town || (d && TOWN2D[t] === d);
      return '<a href="' + qs(q, "t", t) + '" aria-label="' + t + '"><path class="tw' + (on ? " on" : "") + '" data-t="' + t + '" d="' + M.d[t].path + '"><title>' + t + "（第 " + TOWN2D[t] + " 選區，" + ((byD[TOWN2D[t]] || []).length) + " 席）</title></path></a>";
    }).join("");
    var labels = Object.keys(M.d).map(function (t) {
      var c = M.d[t].c; return '<text class="twl" x="' + c[0] + '" y="' + c[1] + '">' + t.replace("區", "") + "</text>";
    }).join("");
    var panel;
    if (d) {
      var cs = byD[d] || [];
      panel = "<h2>" + esc(town) + ' <small>第 ' + d + " 選區" + (d === 6 ? "（大溪區、復興區合併）" : "") + "・" + cs.length + " 席</small></h2>" +
        (cs.length ? '<ul class="ags">' + cs.map(clCard).join("") + "</ul>" : empty("這個選區還沒有議員資料。"));
    } else {
      panel = '<h2>點地圖上的行政區</h2><p class="muted">會列出該區的區域議員。也可以按「用我的位置找」，自動找出你所在的行政區（位置只在你的瀏覽器裡計算，不會傳出去）。</p>';
    }
    var abo = [13, 14].map(function (k) {
      var cs = byD[k] || []; if (!cs.length) return "";
      return "<h3>" + (k === 13 ? "平地原住民" : "山地原住民") + ' 選區 <small class="muted">全市・' + cs.length + ' 席</small></h3><ul class="ags">' + cs.map(clCard).join("") + "</ul>";
    }).join("");
    return "<h1>市議員</h1>" + subtabs(CL_TABS, "#/cmap") +
      '<div class="cmapwrap"><div class="cmapbox"><div class="cmaptools"><button type="button" id="geoBtn">用我的位置找</button><span id="geoMsg" class="muted"></span></div>' +
      '<svg id="tymap" viewBox="0 0 ' + M.W + " " + M.H + '" role="img" aria-label="桃園市行政區地圖">' + paths + labels + "</svg></div>" +
      '<div class="cmappanel">' + panel + "</div></div>" +
      (abo ? '<section class="card"><h2>原住民選區</h2><p class="muted">具原住民身分的選民不投區域議員，而是投全市的平地或山地原住民選區。</p>' + abo + "</section>" : "") +
      '<p class="fine">地圖：內政部國土測繪中心鄉鎮市區界線（taiwan-atlas 簡化版）。選區對應依桃園市議會第 4 屆議員選舉區。</p>';
  };
  function bindCmap() {
    var b = document.getElementById("geoBtn"), svg = document.getElementById("tymap"), msg = document.getElementById("geoMsg");
    if (!b || !svg) return;
    b.onclick = function () {
      if (!navigator.geolocation) { msg.textContent = "這個瀏覽器不支援定位。"; return; }
      msg.textContent = "定位中…";
      navigator.geolocation.getCurrentPosition(function (pos) {
        var P = window.TY_MAP.proj, lon = pos.coords.longitude, lat = pos.coords.latitude;
        var x = (lon - P.minX) * P.k * P.s, y = (P.maxY - lat) * P.s, pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
        var hit = null; svg.querySelectorAll("path.tw").forEach(function (p) { if (!hit && p.isPointInFill && p.isPointInFill(pt)) hit = p.dataset.t; });
        if (hit) location.hash = "#/cmap?t=" + encodeURIComponent(hit);
        else msg.textContent = "你目前的位置不在桃園市範圍內。";
      }, function () { msg.textContent = "無法取得位置（可能未允許定位）。"; }, { timeout: 10000 });
    };
  }

  // ================= 瀏覽與分享次數（GoatCounter，不用 cookie） =================
  var GC = (CFG.goatcounter || "").trim();
  function gcPath() { return "/" + (location.hash.replace(/^#\/?/, "") || ""); }
  function gcCount(path, title, ev) {
    if (!GC || D.demo) return;
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path, title: title || path, event: !!ev }); } catch (e) {}
  }
  function gcShow(path, el, fmt) {
    if (!GC || !el) return;
    fetch("https://" + GC + ".goatcounter.com/counter/" + encodeURIComponent(path) + ".json").then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && el.isConnected) el.textContent = fmt.replace("{n}", j.count); }).catch(function () {});
  }
  if (GC) {
    window.goatcounter = { no_onload: true, allow_local: false };
    var gs = document.createElement("script"); gs.async = true; gs.src = "//gc.zgo.at/count.js"; gs.dataset.goatcounter = "https://" + GC + ".goatcounter.com/count";
    gs.onload = function () { if (D) gcCount(gcPath(), document.title); };
    document.head.appendChild(gs);
  }
  function viewStats() {
    if (!GC) return;
    var el = document.getElementById("pv");
    gcShow(gcPath(), el, "本頁瀏覽 {n} 次");
    gcShow("TOTAL", document.getElementById("pvAll"), "全站瀏覽 {n} 次");
  }

  // ================= 字卡分享 =================
  var SITE_URL = "miniportfolio.github.io/taoyuanpolicysupervision";
  function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    var lines = [], cur = "";
    String(text).split("").forEach(function (ch) {
      if (ch === "\n") { lines.push(cur); cur = ""; return; }
      if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; } else cur += ch;
    });
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + "…"; }
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return y + lines.length * lh;
  }
  function cardFrame(ctx, I, kicker) {
    var W = I.W, H = I.H, F = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    ctx.fillStyle = "#f6f7f5"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#0f5c55"; ctx.fillRect(0, 0, W, 150);
    ctx.fillStyle = "#fff"; ctx.font = "700 46px " + F; ctx.textBaseline = "top"; ctx.fillText(CFG.siteName || "桃園市政監督", 70, 50);
    ctx.font = "400 30px " + F; ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.textAlign = "right"; ctx.fillText(kicker, W - 70, 60); ctx.textAlign = "left";
    ctx.fillStyle = "#666"; ctx.font = "400 26px " + F;
    ctx.fillText("資料來源與完整出處：" + SITE_URL, 70, H - 120);
    ctx.fillText("整理日期 " + new Date().toISOString().slice(0, 10) + "・內容依公開資料，錯誤歡迎指正", 70, H - 80);
    return F;
  }
  function drawPolicy(p) {
    return function (ctx, I) {
      var F = cardFrame(ctx, I, "政見追蹤"), W = I.W, x = 70, y = I.story ? 260 : 220, mw = W - 140;
      var si = STATUS.indexOf(p["目前狀態"]), col = STC[si] || "#9aa3a3";
      ctx.font = "700 30px " + F; ctx.fillStyle = col; var tag = p["目前狀態"] || "狀態未判定";
      var tw = ctx.measureText(tag).width + 40; ctx.fillRect(x, y, tw, 56); ctx.fillStyle = "#fff"; ctx.fillText(tag, x + 20, y + 11);
      ctx.fillStyle = "#555"; ctx.font = "400 30px " + F; ctx.fillText((p["市長"] || "") + "・" + (p["來源類型"] || "") + (p["領域"] ? "・" + p["領域"] : ""), x + tw + 24, y + 12);
      y += 100; ctx.fillStyle = "#1c2323"; ctx.font = "700 " + (I.story ? 72 : 64) + "px " + F;
      y = wrapText(ctx, p["政策名稱"], x, y, mw, I.story ? 96 : 84, 4) + 40;
      // 四段長條
      var stages = ["未啟動", "規劃中", "進行中", "已完成"], idx = p["目前狀態"] === "部分完成／調整" ? 3 : stages.indexOf(p["目前狀態"]), sw = (mw - 3 * 8) / 4;
      stages.forEach(function (s, k) {
        ctx.fillStyle = idx >= 0 && k <= idx ? col : "#e3e7e7"; ctx.fillRect(x + k * (sw + 8), y, sw, 34);
        ctx.fillStyle = k === idx ? "#1c2323" : "#8a9292"; ctx.font = (k === idx ? "700 " : "400 ") + "26px " + F; ctx.textAlign = "center";
        ctx.fillText(s, x + k * (sw + 8) + sw / 2, y + 48); ctx.textAlign = "left";
      });
      y += 120;
      var last = p._steps[0];
      ctx.fillStyle = "#0f5c55"; ctx.font = "700 34px " + F; ctx.fillText("目前停在哪裡", x, y); y += 56;
      ctx.fillStyle = "#1c2323"; ctx.font = "400 34px " + F;
      if (last) {
        ctx.fillText(last["日期"] + "・" + last["環節"] + (last["局處ID"] ? "・" + agencyName(last["局處ID"]) : ""), x, y); y += 56;
        ctx.fillStyle = "#444"; ctx.font = "400 32px " + F; y = wrapText(ctx, last["說明"] || "", x, y, mw, 48, I.story ? 8 : 4) + 30;
      } else { ctx.fillText("目前沒有公開的進度紀錄", x, y); y += 70; }
      if (p["原文"]) {
        ctx.fillStyle = "#0f5c55"; ctx.font = "700 34px " + F; ctx.fillText(p["來源類型"] === "選舉公報" ? "選舉公報原文" : "原本的說法", x, y); y += 56;
        ctx.fillStyle = "#555"; ctx.font = "400 30px " + F; wrapText(ctx, "「" + p["原文"] + "」", x, y, mw, 44, I.story ? 6 : 3);
      }
    };
  }
  function drawCouncillor(c) {
    return function (ctx, I) {
      var F = cardFrame(ctx, I, "市議員"), W = I.W, x = 70, y = I.story ? 280 : 230, mw = W - 140;
      ctx.fillStyle = "#1c2323"; ctx.font = "700 96px " + F; y = wrapText(ctx, c["姓名"], x, y, mw, 116, 2) + 20;
      ctx.fillStyle = "#555"; ctx.font = "400 36px " + F; ctx.fillText(c["政黨"] + "・第 " + c["選區"] + " 選區" + (DISTRICTS[c["選區"]] ? "（" + DISTRICTS[c["選區"]] + "）" : "") + (c["連任"] ? "・" + (c["連任"] === "是" ? "連任" : c["連任"]) : ""), x, y); y += 100;
      ctx.fillStyle = "#0f5c55"; ctx.font = "700 36px " + F; ctx.fillText("議會質詢紀錄", x, y); y += 60;
      ctx.fillStyle = "#1c2323"; ctx.font = "700 80px " + F; ctx.fillText(c._qs.length + " 次", x, y); y += 120;
      var tc = {}; c._qs.forEach(function (q) { q._tags.forEach(function (t) { tc[t] = (tc[t] || 0) + 1; }); });
      var tags = Object.keys(tc).sort(function (a, b) { return tc[b] - tc[a]; }).slice(0, 6);
      if (tags.length) { ctx.fillStyle = "#0f5c55"; ctx.font = "700 36px " + F; ctx.fillText("最常關心", x, y); y += 60; ctx.fillStyle = "#333"; ctx.font = "400 34px " + F; y = wrapText(ctx, tags.map(function (t) { return t + "（" + tc[t] + "）"; }).join("、"), x, y, mw, 50, 4) + 40; }
      if (c["公報政見摘要"]) { ctx.fillStyle = "#0f5c55"; ctx.font = "700 36px " + F; ctx.fillText("選舉公報政見", x, y); y += 60; ctx.fillStyle = "#444"; ctx.font = "400 32px " + F; wrapText(ctx, c["公報政見摘要"], x, y, mw, 48, I.story ? 10 : 5); }
    };
  }
  function shareBox(kind, id) {
    return '<section class="card sharebox" data-kind="' + kind + '" data-id="' + esc(id) + '"><h2>做成字卡分享</h2>' +
      '<div class="row fmt"><button type="button" class="chip on" data-f="post">貼文 4:5</button><button type="button" class="chip" data-f="story">限時動態 9:16</button>' +
      '<button type="button" class="btn pri" data-make>產生字卡</button><span class="muted" id="shareCnt"></span></div><div id="cardOut"></div></section>';
  }
  function bindShare() {
    var box = document.querySelector(".sharebox"); if (!box || !window.ShareCard) return;
    var kind = box.dataset.kind, id = box.dataset.id, fmt = "post";
    var spath = "share/" + kind + "/" + id;
    gcShow(spath, document.getElementById("shareCnt"), "已被做成字卡分享 {n} 次");
    ShareCard.bindFormatTabs(box, function (f) { fmt = f; if (document.getElementById("cardOut").innerHTML) make(); });
    function make() {
      var obj = kind === "policy" ? D.policy[id] : D.councillor[id]; if (!obj) return;
      var name = kind === "policy" ? obj["政策名稱"] : obj["姓名"];
      ShareCard.render({
        format: fmt, out: "cardOut", fileName: (kind === "policy" ? "政見-" : "議員-") + name.slice(0, 20) + ".png",
        title: name + "｜" + (CFG.siteName || "桃園市政監督"), text: name + "\n" + location.href,
        draw: kind === "policy" ? drawPolicy(obj) : drawCouncillor(obj),
        texts: { share: "分享字卡", download: "下載字卡" },
        onDone: function () {
          var out = document.getElementById("cardOut"); if (!out) return;
          var once = false, mark = function () { if (once) return; once = true; gcCount(spath, "字卡：" + name, true); };
          var sb = out.querySelector("[data-share]"), dl = out.querySelector("[data-download]");
          if (dl) dl.addEventListener("click", mark);
          if (sb) sb.addEventListener("click", mark);
        }
      });
    }
    box.querySelector("[data-make]").onclick = make;
  }

  var NAV = { home: "", map: "policies", org: "agencies", load: "agencies", policies: "policies", policy: "policies", agencies: "agencies", agency: "agencies", person: "agencies", councillors: "councillors", councillor: "councillors", cmap: "councillors", questions: "questions", about: "about" };
  function render(keep) {
    var r = parseHash(), f = R[r.page];
    $main.innerHTML = (D.sim ? '<div class="demo">目前是<b>模擬模式</b>：把黃世杰的 79 項政見全部放進來，看畫面會長怎樣。負責局處是站方初步判斷、尚未查證，狀態一律設為未啟動。<a href="./">回正式網站</a></div>' : D.demo ? '<div class="demo">目前是<b>示範模式</b>：政見進度、狀態與質詢都是虛構的範例。<a href="./">回正式網站</a></div>' : "") +
      (f ? f(r.id && r.page !== "policies" ? r.id : r.q, r.q) : notFound()) +
      ((r.page === "policy" && D.policy[r.id]) ? shareBox("policy", r.id) : (r.page === "councillor" && D.councillor[r.id]) ? shareBox("councillor", r.id) : "");
    bindMap(); bindCmap(); bindShare();
    var pv = document.getElementById("pv"); if (pv) { pv.textContent = ""; }
    document.querySelectorAll("header nav a").forEach(function (a) { a.classList.toggle("on", a.dataset.k === NAV[r.page]); });
    var h1 = $main.querySelector("h1");
    document.title = (r.page === "home" ? "" : (h1 ? h1.textContent + "｜" : "")) + (CFG.siteName || "桃園市政監督");
    if (!keep) gcCount(gcPath(), document.title);
    viewStats();
    if (!keep) window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", function () { if (D) render(); });
  TWData.loadAll(CFG).then(function (d) { D = d; render(); }).catch(function (e) {
    $main.innerHTML = '<div class="err"><h1>資料讀取失敗</h1><p>' + esc(e.message) + "</p><p>請確認試算表已「發布到網路」且共用設定為「知道連結的任何人都能檢視」。</p></div>";
  });
})();
