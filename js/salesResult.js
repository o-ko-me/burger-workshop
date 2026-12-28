// 1週間の営業結果画面（営業そのものはホームのボタンで実行し、結果を保存してからここに来る）
(function () {
  "use strict";

  var S = window.BurgerSave;
  var RQ = window.BurgerRequests;
  var V = window.BurgerView;
  var yen = V.yen;

  function $(id) { return document.getElementById(id); }
  function signedYen(n) { return (n > 0 ? "+" : n < 0 ? "−" : "±") + yen(Math.abs(n)); }

  function row(dl, label, value, cls) {
    var div = document.createElement("div");
    div.className = "status-row" + (cls ? " " + cls : "");
    var dt = document.createElement("dt");
    dt.textContent = label;
    var dd = document.createElement("dd");
    if (typeof value === "string") dd.textContent = value;
    else dd.appendChild(value);
    div.appendChild(dt);
    div.appendChild(dd);
    dl.appendChild(div);
    return dd;
  }

  var state = S.load();
  var r = state.lastResult;
  if (!r) {
    $("noResult").hidden = false;
    return;
  }
  $("content").hidden = false;
  $("title").textContent = r.week + "週目の営業結果";

  // まとめ
  var sum = $("summary");
  row(sum, "合計販売数", r.qty + "個");
  row(sum, "合計売上", yen(r.sales));
  row(sum, "合計原価", "−" + yen(r.cost));
  row(sum, "店の固定費" + (r.baseFixedCost && r.fixedCost !== r.baseFixedCost ? "（割引後）" : ""), "−" + yen(r.fixedCost));
  // 人件費（誰にいくらか）
  var wages = r.wages || [];
  row(sum, "人件費（給料合計）", "−" + yen(r.wageTotal || 0));
  wages.forEach(function (w) {
    row(sum, w.role + "　" + w.name, "−" + yen(w.wage), "wage-sub");
  });
  var p = row(sum, "利益", signedYen(r.profit), "is-total");
  p.classList.toggle("is-minus", r.profit < 0);

  // どのスタッフの能力が効いたか（数字が変わったものだけ）
  if (r.effects && r.effects.length) {
    var ul = document.createElement("ul");
    ul.className = "effect-list";
    r.effects.forEach(function (e) {
      var li = document.createElement("li");
      li.textContent = e.text;
      ul.appendChild(li);
    });
    sum.parentNode.insertBefore(ul, $("compare"));
  }

  // 前週との比較（前週の記録がある時だけ）
  if (r.prev) {
    var c = $("compare");
    c.hidden = false;
    c.textContent = "前週（" + r.prev.week + "週目）と比べて：売上 " + signedYen(r.sales - r.prev.sales) +
      "／利益 " + signedYen(r.profit - r.prev.profit);
  }

  // 資金
  var m = $("money");
  row(m, "営業前", yen(r.moneyBefore));
  var after = row(m, "営業後", yen(r.moneyAfter), "is-total");
  if (r.moneyAfter < 0) {
    after.classList.add("is-minus");
    var badge = document.createElement("span");
    badge.className = "debt-badge";
    badge.textContent = "借金中";
    after.appendChild(badge);
  }
  row(m, "次は", (r.week + 1) + "週目");

  // バーガーごと・客層ごとの表
  var tables = $("tables");
  r.rows.forEach(function (b) {
    var box = document.createElement("div");
    box.className = "sales-burger";
    var h = document.createElement("h3");
    h.className = "sales-name";
    h.textContent = b.name;
    var meta = document.createElement("p");
    meta.className = "sales-meta";
    meta.textContent = "評価 " + b.rating + "／価格 " + yen(b.price) + "／合計原価 " + yen(b.totalCost) +
      "／コンセプト " + b.concept;
    box.appendChild(h);
    box.appendChild(meta);

    var table = document.createElement("table");
    table.className = "sales-table";
    var thead = document.createElement("thead");
    var trh = document.createElement("tr");
    ["客層", "相性", "販売数", "売上"].forEach(function (t) {
      var th = document.createElement("th");
      th.textContent = t;
      trh.appendChild(th);
    });
    thead.appendChild(trh);
    table.appendChild(thead);
    var tbody = document.createElement("tbody");
    b.segments.forEach(function (s) {
      var tr = document.createElement("tr");
      [s.label, null, s.qty + "個", yen(s.sales)].forEach(function (t, i) {
        var td = document.createElement("td");
        if (i === 1) {
          var bar = document.createElement("span");
          bar.className = "aff-bar";
          var fill = document.createElement("span");
          fill.className = "aff-fill";
          fill.style.width = s.affinity + "%";
          bar.appendChild(fill);
          var num = document.createElement("span");
          num.className = "aff-num";
          num.textContent = String(s.affinity);
          td.appendChild(bar);
          td.appendChild(num);
        } else {
          td.textContent = t;
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    var tfoot = document.createElement("tfoot");
    var trf = document.createElement("tr");
    ["合計", "", b.qty + "個", yen(b.sales)].forEach(function (t) {
      var td = document.createElement("td");
      td.textContent = t;
      trf.appendChild(td);
    });
    tfoot.appendChild(trf);
    table.appendChild(tfoot);
    box.appendChild(table);
    tables.appendChild(box);
  });

  // 期限切れで入れ替わったお題
  if (r.expiredRequests && r.expiredRequests.length) {
    $("expiredBox").hidden = false;
    r.expiredRequests.forEach(function (c) {
      var o = RQ.get(c.oldId), n = RQ.get(c.newId);
      if (!o || !n) return;
      var li = document.createElement("li");
      li.className = "req";
      li.textContent = "期限切れ：「" + o.text + "」→ 新しいお題：「" + n.text + "」";
      $("expired").appendChild(li);
    });
  }

  // ゲームオーバー
  if (S.isGameOver(state)) {
    $("gameOver").hidden = false;
  }
  $("resetBtn").addEventListener("click", function () {
    if (!window.confirm("保存データを消して、最初からやり直しますか？（元に戻せません）")) return;
    S.reset();
    window.location.href = "index.html";
  });
})();
