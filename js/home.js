// ホーム画面
(function () {
  "use strict";

  function yen(n) {
    return n.toLocaleString("ja-JP") + "円";
  }

  var state = window.BurgerSave.load();

  document.getElementById("money").textContent = yen(state.money);
  document.getElementById("week").textContent = state.week + "週目";
  document.getElementById("burgerCount").textContent = state.burgers.length + "個";
  document.getElementById("ratedCount").textContent =
    state.burgers.filter(function (b) { return !!b.evaluation; }).length + "個";
  document.getElementById("comboCount").textContent =
    state.discoveredCombos.length + " / " + window.BurgerScoring.COMBOS.length;
})();
