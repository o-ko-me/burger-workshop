// セーブデータの読み書き（localStorage）
// データがない・壊れている・localStorage が使えない場合は初期状態で開始する。
(function () {
  "use strict";

  var SAVE_KEY = "burgerWorkshopSaveV1";

  function initialState() {
    return {
      money: 30000, // 資金（円）
      week: 1,      // ゲーム内週
      burgers: []   // 作ったバーガーの一覧
    };
  }

  function isInt(n) {
    return typeof n === "number" && isFinite(n) && Math.floor(n) === n;
  }

  // バーガー1件の形が正しいか確認し、正しければ整えた形で返す（不正なら null）
  function sanitizeBurger(b) {
    if (!b || typeof b !== "object") return null;
    if (typeof b.name !== "string") return null;
    if (typeof b.bunId !== "string") return null;
    if (!Array.isArray(b.layerIds)) return null;
    for (var i = 0; i < b.layerIds.length; i++) {
      if (typeof b.layerIds[i] !== "string") return null;
    }
    if (!isInt(b.totalCost) || b.totalCost < 0) return null;
    if (!isInt(b.week) || b.week < 1) return null;
    return {
      name: b.name,
      bunId: b.bunId,
      layerIds: b.layerIds.slice(),
      totalCost: b.totalCost,
      week: b.week
    };
  }

  function load() {
    var raw = null;
    try {
      raw = window.localStorage.getItem(SAVE_KEY);
    } catch (e) {
      return initialState();
    }
    if (!raw) return initialState();

    var data;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      return initialState();
    }
    if (!data || typeof data !== "object") return initialState();

    var state = initialState();
    if (isInt(data.money)) state.money = data.money;
    if (isInt(data.week) && data.week >= 1) state.week = data.week;
    if (Array.isArray(data.burgers)) {
      data.burgers.forEach(function (b) {
        var ok = sanitizeBurger(b);
        if (ok) state.burgers.push(ok);
      });
    }
    return state;
  }

  // 成功したら true、保存できなかったら false を返す
  function save(state) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({
        money: state.money,
        week: state.week,
        burgers: state.burgers
      }));
      return true;
    } catch (e) {
      return false;
    }
  }

  // バーガーを1件追加して保存する
  function addBurger(burger) {
    var state = load();
    var ok = sanitizeBurger(burger);
    if (!ok) return false;
    state.burgers.push(ok);
    return save(state);
  }

  window.BurgerSave = {
    SAVE_KEY: SAVE_KEY,
    initialState: initialState,
    load: load,
    save: save,
    addBurger: addBurger
  };
})();
