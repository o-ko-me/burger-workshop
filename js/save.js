// セーブデータの読み書き（localStorage）
// - 現在のキー：burgerWorkshopSaveV2
// - V2 が無く V1（burgerWorkshopSaveV1）がある場合は、V1 のバーガーを引き継いで V2 を作る。
//   V1 のデータは消さずに残す（バックアップ）。
// - データがない・壊れている・localStorage が使えない場合は初期状態で開始する。
// 読み込み順：data.js → scoring.js → save.js
(function () {
  "use strict";

  var SAVE_KEY = "burgerWorkshopSaveV2";
  var OLD_SAVE_KEY_V1 = "burgerWorkshopSaveV1";

  var D = window.BurgerData;
  var SC = window.BurgerScoring;

  function initialState() {
    return {
      money: 30000,          // 資金（円）
      week: 1,               // ゲーム内週
      burgers: [],           // 作ったバーガーの一覧
      discoveredCombos: [],  // 発見済み黄金コンビIDの一覧
      unlocked: D.initialUnlocked(), // 解放済み食材の一覧（初期28種）
      nextBurgerNo: 1        // 次に振るバーガーIDの番号
    };
  }

  function isInt(n) {
    return typeof n === "number" && isFinite(n) && Math.floor(n) === n;
  }
  function isNum(n) {
    return typeof n === "number" && isFinite(n);
  }
  function isStrArray(a) {
    return Array.isArray(a) && a.every(function (x) { return typeof x === "string"; });
  }
  var METHOD_IDS = ["raw", "grill", "fry", "simmer"];
  function isMethod(m) { return METHOD_IDS.indexOf(m) >= 0; }

  // 評価結果（未評価は null）
  function sanitizeEvaluation(e) {
    if (!e || typeof e !== "object") return null;
    if (!isInt(e.rating) || e.rating < 1 || e.rating > 10) return null;
    if (!isNum(e.total)) return null;
    if (!e.scores || typeof e.scores !== "object") return null;
    var scores = {};
    for (var i = 0; i < SC.ITEMS.length; i++) {
      var k = SC.ITEMS[i].key;
      if (!isNum(e.scores[k])) return null;
      scores[k] = e.scores[k];
    }
    var concept = null;
    if (e.concept && typeof e.concept === "object" && typeof e.concept.name === "string" && isNum(e.concept.match)) {
      concept = { id: String(e.concept.id || ""), name: e.concept.name, match: e.concept.match };
    }
    return {
      rating: e.rating,
      total: e.total,
      scores: scores,
      concept: concept,
      bonus: isNum(e.bonus) ? e.bonus : 0,
      comboIds: isStrArray(e.comboIds) ? e.comboIds.slice() : []
    };
  }

  // V2 のバーガー1件の形が正しいか確認し、正しければ整えた形で返す（不正なら null）
  function sanitizeBurger(b) {
    if (!b || typeof b !== "object") return null;
    if (typeof b.id !== "string" || b.id === "") return null;
    if (typeof b.name !== "string") return null;
    if (typeof b.bunId !== "string") return null;
    if (!Array.isArray(b.layers)) return null;
    var layers = [];
    for (var i = 0; i < b.layers.length; i++) {
      var l = b.layers[i];
      if (!l || typeof l.id !== "string" || !isMethod(l.method)) return null;
      layers.push({ id: l.id, method: l.method });
    }
    if (!isInt(b.totalCost) || b.totalCost < 0) return null;
    if (!isInt(b.price) || b.price < 0) return null;
    if (!isInt(b.week) || b.week < 1) return null;
    return {
      id: b.id,
      name: b.name,
      bunId: b.bunId,
      bunMethod: isMethod(b.bunMethod) ? b.bunMethod : "raw",
      layers: layers,
      sideId: typeof b.sideId === "string" ? b.sideId : null,
      price: b.price,
      totalCost: b.totalCost,
      evaluation: sanitizeEvaluation(b.evaluation), // null は「未評価」
      week: b.week,
      discoveredCombos: isStrArray(b.discoveredCombos) ? b.discoveredCombos.slice() : []
    };
  }

  function readRaw(key) {
    var raw;
    try {
      raw = window.localStorage.getItem(key);
    } catch (e) {
      return undefined; // localStorage が使えない
    }
    if (!raw) return null;
    try {
      var data = JSON.parse(raw);
      return data && typeof data === "object" ? data : false;
    } catch (e) {
      return false; // 壊れている
    }
  }

  function fromV2(data) {
    var state = initialState();
    if (isInt(data.money)) state.money = data.money;
    if (isInt(data.week) && data.week >= 1) state.week = data.week;
    if (Array.isArray(data.burgers)) {
      data.burgers.forEach(function (b) {
        var ok = sanitizeBurger(b);
        if (ok) state.burgers.push(ok);
      });
    }
    if (isStrArray(data.discoveredCombos)) {
      state.discoveredCombos = data.discoveredCombos.filter(function (id) { return !!SC.getCombo(id); });
    }
    if (isStrArray(data.unlocked) && data.unlocked.length) state.unlocked = data.unlocked.slice();
    var maxNo = 0;
    state.burgers.forEach(function (b) {
      var m = /^b(\d+)$/.exec(b.id);
      if (m) maxNo = Math.max(maxNo, parseInt(m[1], 10));
    });
    state.nextBurgerNo = Math.max(isInt(data.nextBurgerNo) ? data.nextBurgerNo : 1, maxNo + 1);
    return state;
  }

  // V1 → V2 の移行。段の調理法は「そのまま」、IDは新しく振る、
  // 名前が空なら自動提案、価格は合計原価×2（10円単位）、評価は「未評価」
  function fromV1(data) {
    var state = initialState();
    if (isInt(data.money)) state.money = data.money;
    if (isInt(data.week) && data.week >= 1) state.week = data.week;
    if (!Array.isArray(data.burgers)) return state;
    data.burgers.forEach(function (b) {
      if (!b || typeof b !== "object") return;
      if (typeof b.name !== "string" || typeof b.bunId !== "string") return;
      if (!isStrArray(b.layerIds)) return;
      if (!isInt(b.totalCost) || b.totalCost < 0) return;
      var layers = b.layerIds.map(function (id) { return { id: id, method: "raw" }; });
      var name = b.name.trim() !== "" ? b.name : SC.suggestName(layers);
      state.burgers.push({
        id: "b" + state.nextBurgerNo++,
        name: name.slice(0, 20),
        bunId: b.bunId,
        bunMethod: "raw",
        layers: layers,
        sideId: null,
        price: SC.defaultPrice(b.totalCost),
        totalCost: b.totalCost,
        evaluation: null,
        week: isInt(b.week) && b.week >= 1 ? b.week : state.week,
        discoveredCombos: []
      });
    });
    return state;
  }

  function load() {
    var v2 = readRaw(SAVE_KEY);
    if (v2 === undefined) return initialState();
    if (v2) return fromV2(v2);
    if (v2 === false) return initialState(); // V2 が壊れている

    // V2 が無い → V1 があれば引き継ぐ（V1 は消さない）
    var v1 = readRaw(OLD_SAVE_KEY_V1);
    if (!v1) return initialState();
    var migrated = fromV1(v1);
    save(migrated);
    return migrated;
  }

  // 成功したら true、保存できなかったら false を返す
  function save(state) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 2,
        money: state.money,
        week: state.week,
        burgers: state.burgers,
        discoveredCombos: state.discoveredCombos,
        unlocked: state.unlocked,
        nextBurgerNo: state.nextBurgerNo
      }));
      return true;
    } catch (e) {
      return false;
    }
  }

  // バーガーを評価して1件追加し、保存する。
  // 初めて発見した黄金コンビがあれば、ボーナス資金を加えて発見済みに登録する。
  // 成功したら保存したバーガー、保存できなかったら null を返す
  function addBurger(input) {
    var state = load();
    var burger = {
      id: "b" + state.nextBurgerNo,
      name: input.name,
      bunId: input.bunId,
      bunMethod: input.bunMethod,
      layers: input.layers,
      sideId: input.sideId || null,
      price: input.price,
      totalCost: input.totalCost,
      week: state.week
    };
    var result = SC.evaluate(burger, state.discoveredCombos);
    burger.evaluation = {
      rating: result.rating,
      total: result.total,
      scores: result.scores,
      concept: result.concept,
      bonus: result.bonus,
      comboIds: result.comboIds
    };
    burger.discoveredCombos = result.newComboIds.slice();

    var ok = sanitizeBurger(burger);
    if (!ok) return null;
    state.burgers.push(ok);
    state.nextBurgerNo += 1;
    result.newComboIds.forEach(function (id) {
      state.discoveredCombos.push(id);
      state.money += SC.COMBO_DISCOVERY_MONEY;
    });
    return save(state) ? ok : null;
  }

  function findBurger(state, id) {
    for (var i = 0; i < state.burgers.length; i++) {
      if (state.burgers[i].id === id) return state.burgers[i];
    }
    return null;
  }

  window.BurgerSave = {
    SAVE_KEY: SAVE_KEY,
    OLD_SAVE_KEY_V1: OLD_SAVE_KEY_V1,
    initialState: initialState,
    load: load,
    save: save,
    addBurger: addBurger,
    findBurger: findBurger
  };
})();
