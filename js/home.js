// ホーム画面
(function () {
  "use strict";

  var S = window.BurgerSave;
  var SC = window.BurgerScoring;
  var RQ = window.BurgerRequests;
  var V = window.BurgerView;
  var yen = V.yen;

  var state = S.load();
  var gameOver = S.isGameOver(state);

  function $(id) { return document.getElementById(id); }

  // 店の状況
  $("money").textContent = yen(state.money);
  $("money").classList.toggle("is-debt", S.isDebt(state));
  $("debtBadge").hidden = !S.isDebt(state);
  $("week").textContent = state.week + "週目";
  $("maxLayers").textContent = "最大" + state.maxLayers + "段";
  $("burgerCount").textContent = state.burgers.length + "個";
  $("ratedCount").textContent = state.burgers.filter(function (b) { return !!b.evaluation; }).length + "個";
  $("comboCount").textContent = state.discoveredCombos.length + " / " + SC.COMBOS.length;

  // 看板メニュー（名前と評価）
  var menuEl = $("homeMenu");
  for (var i = 0; i < S.MENU_SLOTS; i++) {
    var li = document.createElement("li");
    var b = state.menu[i] ? S.findBurger(state, state.menu[i]) : null;
    if (b) {
      var name = document.createElement("span");
      name.className = "hm-name";
      name.textContent = b.name;
      var rating = document.createElement("span");
      rating.className = "hm-rating";
      rating.textContent = "評価 " + b.evaluation.rating;
      li.appendChild(name);
      li.appendChild(rating);
    } else {
      li.className = "is-empty";
      li.textContent = "（空き）";
    }
    menuEl.appendChild(li);
  }

  // お題（条件と期限）
  var reqEl = $("homeRequests");
  state.requests.forEach(function (r) {
    var def = RQ.get(r.id);
    if (!def) return;
    var li = document.createElement("li");
    li.className = "req";
    var text = document.createElement("span");
    text.className = "req-text";
    text.textContent = def.text;
    var meta = document.createElement("span");
    meta.className = "req-meta";
    meta.textContent = "報酬 " + yen(def.reward) + "／期限 " + RQ.deadline(r) + "週目まで";
    li.appendChild(text);
    li.appendChild(meta);
    reqEl.appendChild(li);
  });

  // 1週間営業する
  var runBtn = $("runBtn");
  var runNote = $("runNote");
  if (gameOver) {
    runBtn.disabled = true;
    runNote.textContent = "ゲームオーバーです。「最初からやり直す」で再開できます";
  } else if (!state.menu.length) {
    runBtn.disabled = true;
    runNote.textContent = "まず看板メニューを登録してね";
  } else {
    runNote.textContent = "看板メニューの " + state.menu.length + " 品を1週間売ります（固定費 " + yen(window.BurgerSales.FIXED_COST) + "）";
  }
  runBtn.addEventListener("click", function () {
    runBtn.disabled = true;
    var res = S.runWeek();
    if (!res) {
      window.alert("営業できませんでした。ブラウザの設定（プライベートモード等）を確認してください。");
      runBtn.disabled = false;
      return;
    }
    window.location.href = "sales.html";
  });

  // ゲームオーバー：やり直す以外は押せない
  if (gameOver) {
    $("gameOver").hidden = false;
    ["navCreate", "navMenu", "navCollection", "navCatalog"].forEach(function (id) {
      var a = $(id);
      a.classList.add("is-disabled");
      a.setAttribute("aria-disabled", "true");
      a.removeAttribute("href");
    });
  }
  $("resetBtn").addEventListener("click", function () {
    if (!window.confirm("保存データを消して、最初からやり直しますか？（元に戻せません）")) return;
    S.reset();
    window.location.reload();
  });
})();
