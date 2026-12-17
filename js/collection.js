// コレクション画面（完成したバーガーは全て自動で記録されている）
(function () {
  "use strict";

  var D = window.BurgerData;
  var S = window.BurgerSave;
  var SC = window.BurgerScoring;
  var V = window.BurgerView;
  var yen = V.yen;

  function $(id) { return document.getElementById(id); }

  var state = S.load();
  var sortKey = "new";

  // 作った順の番号（新しい順の並べ替えに使う）
  var order = {};
  state.burgers.forEach(function (b, i) { order[b.id] = i; });

  function ratingOf(b) { return b.evaluation ? b.evaluation.rating : 0; }

  var SORTS = {
    "new": function (a, b) { return order[b.id] - order[a.id]; },
    rating: function (a, b) { return ratingOf(b) - ratingOf(a) || order[b.id] - order[a.id]; },
    sales: function (a, b) { return b.salesTotal - a.salesTotal || order[b.id] - order[a.id]; }
  };

  // 具材の概要（バンズ＋具材＋調理法）
  function summary(b) {
    function part(id, method) {
      var ing = D.getById(id);
      return ing ? ing.name + V.methodSuffix(method) : "？";
    }
    var parts = [part(b.bunId, b.bunMethod)].concat(b.layers.map(function (l) { return part(l.id, l.method); }));
    var side = b.sideId ? D.getSideById(b.sideId) : null;
    return parts.join("＋") + (side ? "（サイド：" + side.name + "）" : "");
  }
  function firstSales(b) {
    return b.firstSoldWeek === null ? "まだ売っていない" : b.firstSoldWeek + "週目：" + yen(b.firstWeekSales);
  }
  function combos(b) {
    var names = b.discoveredCombos.map(function (id) { var c = SC.getCombo(id); return c ? c.name : ""; })
      .filter(Boolean);
    return names.length ? names.join("、") : "なし";
  }
  function ratingText(b) { return b.evaluation ? "評価 " + b.evaluation.rating : "未評価"; }

  function infoRows(dl, b) {
    [
      ["作った週", b.week + "週目"],
      ["具材", summary(b)],
      ["最高評価", b.evaluation ? b.evaluation.rating + "（" + b.evaluation.total + "点）" : "未評価"],
      ["価格／合計原価", yen(b.price) + "／" + yen(b.totalCost)],
      ["初めて売った週の売上", firstSales(b)],
      ["累計売上", yen(b.salesTotal) + "（" + b.salesCount + "個）"],
      ["発見した黄金コンビ", combos(b)]
    ].forEach(function (pair) {
      var div = document.createElement("div");
      div.className = "status-row";
      var dt = document.createElement("dt");
      dt.textContent = pair[0];
      var dd = document.createElement("dd");
      dd.textContent = pair[1];
      div.appendChild(dt);
      div.appendChild(dd);
      dl.appendChild(div);
    });
  }

  function render() {
    document.querySelectorAll(".sort-btn").forEach(function (btn) {
      var on = btn.dataset.sort === sortKey;
      btn.classList.toggle("is-selected", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var list = $("list");
    list.textContent = "";
    $("empty").hidden = state.burgers.length > 0;
    state.burgers.slice().sort(SORTS[sortKey]).forEach(function (b) {
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "col-item";
      var head = document.createElement("span");
      head.className = "col-head";
      var name = document.createElement("span");
      name.className = "col-name";
      name.textContent = b.name;
      var rt = document.createElement("span");
      rt.className = "col-rating" + (b.evaluation ? "" : " is-unrated");
      rt.textContent = ratingText(b);
      head.appendChild(name);
      head.appendChild(rt);
      var dl = document.createElement("dl");
      dl.className = "status-list col-info";
      infoRows(dl, b);
      btn.appendChild(head);
      btn.appendChild(dl);
      btn.addEventListener("click", function () { openDetail(b); });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  var lastFocus = null;
  function openDetail(b) {
    lastFocus = document.activeElement;
    $("dName").textContent = b.name;
    $("dInfo").textContent = "";
    infoRows($("dInfo"), b);
    $("remakeBtn").href = "create.html?remake=" + encodeURIComponent(b.id);
    var side = b.sideId ? D.getSideById(b.sideId) : null;
    $("dSide").hidden = !side;
    $("dSide").textContent = side ? "＋" + side.name : "";
    $("detail").hidden = false;
    V.renderStack($("dStack"), { bunId: b.bunId, bunMethod: b.bunMethod, layers: b.layers, numbered: false });
    V.fitStack($("dStack"));
    $("closeBtn").focus();
  }
  function closeDetail() {
    $("detail").hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.querySelectorAll(".sort-btn").forEach(function (btn) {
    btn.addEventListener("click", function () { sortKey = btn.dataset.sort; render(); });
  });
  $("closeBtn").addEventListener("click", closeDetail);
  $("detail").addEventListener("click", function (e) { if (e.target === $("detail")) closeDetail(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("detail").hidden) closeDetail(); });
  render();
})();
