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
  var wageTotal = 0;
  state.staff.forEach(function (id) { var st = window.BurgerData.getStaff(id); if (st) wageTotal += st.wage; });
  $("staffCount").textContent = "雇用中 " + state.staff.length + "/" + window.BurgerData.MAX_STAFF + "人" +
    (state.staff.length ? "（給料 " + yen(wageTotal) + "/週）" : "");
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
    var reward = RQ.rewardOf(def, state.staff); // 交渉人（山本リン）雇用中は1.5倍
    meta.textContent = "報酬 " + yen(reward) + (reward !== def.reward ? "（交渉人の効果で1.5倍）" : "") +
      "／期限 " + RQ.deadline(r) + "週目まで";
    li.appendChild(text);
    li.appendChild(meta);
    reqEl.appendChild(li);
  });

  // 1週間営業する
  var thrifty = window.BurgerData.staffWith(state.staff, "fixedCostCut");
  var fixedCost = window.BurgerSales.FIXED_COST - (thrifty ? thrifty.effect.fixedCostCut : 0);
  var runBtn = $("runBtn");
  var runNote = $("runNote");
  if (gameOver) {
    runBtn.disabled = true;
    runNote.textContent = "ゲームオーバーです。「最初からやり直す」で再開できます";
  } else if (!state.menu.length) {
    runBtn.disabled = true;
    runNote.textContent = "まず看板メニューを登録してね";
  } else {
    runNote.textContent = "看板メニューの " + state.menu.length + " 品を1週間売ります（固定費 " + yen(fixedCost) +
      (state.staff.length ? "・人件費 " + yen(wageTotal) : "") + "）";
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
    ["navCreate", "navMenu", "navCollection", "navStaff", "navCatalog"].forEach(function (id) {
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
