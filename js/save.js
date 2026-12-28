// セーブデータの読み書き（localStorage）とゲームの状態を変える操作
// - 現在のキー：burgerWorkshopSaveV5
// - V5 が無く V4（burgerWorkshopSaveV4）がある場合は、V4 の内容をそのまま引き継ぐ（雇用中のスタッフは空）。
// - V5・V4 が無く V3（burgerWorkshopSaveV3）がある場合は、V3 の内容をそのまま引き継ぐ（段数上限は5）。
// - V4・V3 が無く V2（burgerWorkshopSaveV2）がある場合は、V2 の内容を引き継ぐ（指示文03の移行）。
// - それも無く V1（burgerWorkshopSaveV1）がある場合は、V1 のバーガーを引き継ぐ（指示文02の移行）。
// - 古いキー（V1〜V4）のデータは消さずに残す（バックアップ）。
// - データがない・壊れている・localStorage が使えない場合は初期状態で開始する。
// 読み込み順：data.js → scoring.js → sales.js → requests.js → save.js
(function () {
  "use strict";

  var SAVE_KEY = "burgerWorkshopSaveV5";
  var OLD_SAVE_KEY_V4 = "burgerWorkshopSaveV4";
  var OLD_SAVE_KEY_V3 = "burgerWorkshopSaveV3";
  var OLD_SAVE_KEY_V2 = "burgerWorkshopSaveV2";
  var OLD_SAVE_KEY_V1 = "burgerWorkshopSaveV1";

  var MENU_SLOTS = 3;              // 看板メニューの枠数
  var GAME_OVER_LINE = -100000;    // 資金がこれを下回ったらゲームオーバー

  var D = window.BurgerData;
  var SC = window.BurgerScoring;
  var SL = window.BurgerSales;
  var RQ = window.BurgerRequests;

  function initialState() {
    return {
      money: 30000,          // 資金（円）
      week: 1,               // ゲーム内週
      burgers: [],           // 作ったバーガーの一覧
      menu: [],              // 看板メニューのバーガーID（最大3件）
      discoveredCombos: [],  // 発見済み黄金コンビIDの一覧
      unlocked: D.initialUnlocked(), // 解放済み食材の一覧（初期28種）
      requests: RQ.initial(1),       // お題3件 { id, issuedWeek }
      records: [],           // 週ごとの営業記録
      lastResult: null,      // 直近の営業結果の詳細（結果画面の表に使う）
      maxLayers: D.LAYERS_INITIAL, // 段数上限（厨房拡張で増える。初期5）
      staff: [],             // 雇用中のスタッフID（最大3件）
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

  function sanitizeAchieved(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (a) {
      return a && typeof a.id === "string" && typeof a.text === "string" && isInt(a.reward);
    }).map(function (a) { return { id: a.id, text: a.text, reward: a.reward, baseReward: isInt(a.baseReward) ? a.baseReward : a.reward }; });
  }

  // バーガー1件の形が正しいか確認し、正しければ整えた形で返す（不正なら null）
  // V2 の形でも通る（V3 で増えた項目は初期値にする）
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
    var sold = isInt(b.firstSoldWeek) && b.firstSoldWeek >= 1;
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
      discoveredCombos: isStrArray(b.discoveredCombos) ? b.discoveredCombos.slice() : [],
      achievedRequests: sanitizeAchieved(b.achievedRequests),
      // ---- V3 で追加 ----
      salesCount: isInt(b.salesCount) && b.salesCount >= 0 ? b.salesCount : 0, // 累計販売数
      salesTotal: isInt(b.salesTotal) && b.salesTotal >= 0 ? b.salesTotal : 0, // 累計売上
      firstSoldWeek: sold ? b.firstSoldWeek : null,                            // 初めて売った週（null＝まだ売っていない）
      firstWeekSales: sold && isInt(b.firstWeekSales) ? b.firstWeekSales : 0   // その週の売上
    };
  }

  function sanitizeRecord(r) {
    if (!r || typeof r !== "object") return null;
    var keys = ["week", "qty", "sales", "cost", "fixedCost", "profit", "moneyAfter"];
    for (var i = 0; i < keys.length; i++) if (!isInt(r[keys[i]])) return null;
    return {
      week: r.week, qty: r.qty, sales: r.sales, cost: r.cost,
      fixedCost: r.fixedCost, profit: r.profit, moneyAfter: r.moneyAfter,
      wageTotal: isInt(r.wageTotal) ? r.wageTotal : 0 // 人件費（指示文05で追加。古い記録は0）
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

  // V2・V3 共通の部分（資金・週・バーガー・発見済みコンビ）
  function baseFrom(data) {
    var state = initialState();
    if (isInt(data.money)) state.money = data.money;
    if (isInt(data.week) && data.week >= 1) state.week = data.week;
    if (Array.isArray(data.burgers)) {
      data.burgers.forEach(function (b) {
        var ok = sanitizeBurger(b);
        if (ok && !findBurger(state, ok.id)) state.burgers.push(ok);
      });
    }
    if (isStrArray(data.discoveredCombos)) {
      data.discoveredCombos.forEach(function (id) {
        if (SC.getCombo(id) && state.discoveredCombos.indexOf(id) < 0) state.discoveredCombos.push(id);
      });
    }
    var maxNo = 0;
    state.burgers.forEach(function (b) {
      var m = /^b(\d+)$/.exec(b.id);
      if (m) maxNo = Math.max(maxNo, parseInt(m[1], 10));
    });
    state.nextBurgerNo = Math.max(isInt(data.nextBurgerNo) ? data.nextBurgerNo : 1, maxNo + 1);
    state.requests = RQ.initial(state.week);
    return state;
  }

  function fromV3(data) {
    var state = baseFrom(data);
    if (isStrArray(data.unlocked) && data.unlocked.length) {
      // 初期28種は必ず含める
      var list = D.initialUnlocked();
      data.unlocked.forEach(function (id) {
        if (list.indexOf(id) < 0 && D.getAnyById(id)) list.push(id);
      });
      state.unlocked = list;
    }
    if (isStrArray(data.menu)) {
      data.menu.forEach(function (id) {
        var b = findBurger(state, id);
        if (b && b.evaluation && state.menu.indexOf(id) < 0 && state.menu.length < MENU_SLOTS) state.menu.push(id);
      });
    }
    state.requests = RQ.sanitize(data.requests, state.week);
    if (Array.isArray(data.records)) {
      data.records.forEach(function (r) {
        var ok = sanitizeRecord(r);
        if (ok) state.records.push(ok);
      });
    }
    var lr = data.lastResult;
    if (lr && typeof lr === "object" && Array.isArray(lr.rows) && isInt(lr.week)) state.lastResult = lr;
    return state;
  }

  // V4：V3 の内容＋段数上限
  function fromV4(data) {
    var state = fromV3(data);
    if (isInt(data.maxLayers) && data.maxLayers >= D.LAYERS_INITIAL && data.maxLayers <= D.LAYERS_CAP) {
      state.maxLayers = data.maxLayers;
    }
    return state;
  }

  // V5：V4 の内容＋雇用中のスタッフ
  function fromV5(data) {
    var state = fromV4(data);
    if (isStrArray(data.staff)) {
      data.staff.forEach(function (id) {
        if (D.getStaff(id) && state.staff.indexOf(id) < 0 && state.staff.length < D.MAX_STAFF) state.staff.push(id);
      });
    }
    return state;
  }

  // V2 → V3 の移行。累計販売数・累計売上は0、初めて売った週は「まだ売っていない」、
  // 看板メニューは空、お題は R1・R2・R3（発行した週は今の週）、営業記録は空、解放済み食材は初期28種
  function fromV2(data) {
    return baseFrom(data);
  }

  // V1 → V3（指示文02の移行と同じ決め方）。段の調理法は「そのまま」、IDは新しく振る、
  // 名前が空なら自動提案、価格は合計原価×2（10円単位）、評価は「未評価」
  function fromV1(data) {
    var state = initialState();
    if (isInt(data.money)) state.money = data.money;
    if (isInt(data.week) && data.week >= 1) state.week = data.week;
    state.requests = RQ.initial(state.week);
    if (!Array.isArray(data.burgers)) return state;
    data.burgers.forEach(function (b) {
      if (!b || typeof b !== "object") return;
      if (typeof b.name !== "string" || typeof b.bunId !== "string") return;
      if (!isStrArray(b.layerIds)) return;
      if (!isInt(b.totalCost) || b.totalCost < 0) return;
      var layers = b.layerIds.map(function (id) { return { id: id, method: "raw" }; });
      var name = b.name.trim() !== "" ? b.name : SC.suggestName(layers);
      state.burgers.push(sanitizeBurger({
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
      }));
    });
    return state;
  }

  function load() {
    var v5 = readRaw(SAVE_KEY);
    if (v5 === undefined) return initialState();
    if (v5) return fromV5(v5);
    if (v5 === false) return initialState(); // V5 が壊れている

    // V5 が無い → V4、V3、V2、V1 の順に引き継ぐ（古いデータは消さない）
    var migrated = null;
    var v4 = readRaw(OLD_SAVE_KEY_V4);
    if (v4) migrated = fromV4(v4); // 雇用中のスタッフは空
    else if (v4 === null) {
      var v3 = readRaw(OLD_SAVE_KEY_V3);
      if (v3) migrated = fromV3(v3); // 段数上限は初期値の5
      else if (v3 === null) {
        var v2 = readRaw(OLD_SAVE_KEY_V2);
        if (v2) migrated = fromV2(v2);
        else if (v2 === null) {
          var v1 = readRaw(OLD_SAVE_KEY_V1);
          if (v1) migrated = fromV1(v1);
        }
      }
    }
    if (!migrated) return initialState();
    save(migrated);
    return migrated;
  }

  // 成功したら true、保存できなかったら false を返す
  function save(state) {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 5,
        money: state.money,
        week: state.week,
        burgers: state.burgers,
        menu: state.menu,
        discoveredCombos: state.discoveredCombos,
        unlocked: state.unlocked,
        requests: state.requests,
        records: state.records,
        lastResult: state.lastResult,
        maxLayers: state.maxLayers,
        staff: state.staff,
        nextBurgerNo: state.nextBurgerNo
      }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function findBurger(state, id) {
    for (var i = 0; i < state.burgers.length; i++) {
      if (state.burgers[i].id === id) return state.burgers[i];
    }
    return null;
  }

  function isDebt(state) { return state.money < 0; }
  function isGameOver(state) { return state.money < GAME_OVER_LINE; }

  // ===== 操作 =====

  // バーガーを評価して1件追加し、保存する。
  // - 初めて発見した黄金コンビがあれば、ボーナス資金を加えて発見済みに登録する
  // - お題の達成判定（このバーガーだけで）。達成したら報酬を加えて新しいお題と入れ替える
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

    var req = RQ.checkBurger(burger, state.requests, state.week, null, state.staff);
    burger.achievedRequests = req.achieved;

    var ok = sanitizeBurger(burger);
    if (!ok) return null;
    state.burgers.push(ok);
    state.nextBurgerNo += 1;
    result.newComboIds.forEach(function (id) {
      state.discoveredCombos.push(id);
      state.money += SC.COMBO_DISCOVERY_MONEY;
    });
    state.requests = req.requests;
    state.money += req.reward;
    return save(state) ? ok : null;
  }

  // 看板メニューを丸ごと設定する（評価済み・重複なし・最大3件）。成功したら true
  function setMenu(ids) {
    var state = load();
    var menu = [];
    for (var i = 0; i < ids.length; i++) {
      var b = findBurger(state, ids[i]);
      if (!b || !b.evaluation || menu.indexOf(ids[i]) >= 0) return false;
      menu.push(ids[i]);
    }
    if (menu.length > MENU_SLOTS) return false;
    state.menu = menu;
    return save(state);
  }

  // 1週間営業する。成功したら営業結果（lastResult）、できなければ null
  function runWeek(rand) {
    var state = load();
    if (!state.menu.length || isGameOver(state)) return null;
    var burgers = state.menu.map(function (id) { return findBurger(state, id); }).filter(Boolean);
    var week = state.week;
    var moneyBefore = state.money;
    var res = SL.runWeek(burgers, rand, state.staff); // 給料は営業した時点で雇用中の人の1週分

    res.rows.forEach(function (row) {
      var b = findBurger(state, row.burgerId);
      b.salesCount += row.qty;
      b.salesTotal += row.sales;
      if (b.firstSoldWeek === null && row.qty > 0) {
        b.firstSoldWeek = week;
        b.firstWeekSales = row.sales;
      }
    });

    state.money += res.profit;
    state.week = week + 1;
    var prev = state.records.length ? state.records[state.records.length - 1] : null;
    state.records.push({
      week: week, qty: res.qty, sales: res.sales, cost: res.cost,
      fixedCost: res.fixedCost, profit: res.profit, moneyAfter: state.money, wageTotal: res.wageTotal
    });

    // 期限切れのお題を入れ替える（発行した週は進んだ後の週）
    var rep = RQ.replaceExpired(state.requests, state.week, rand);
    state.requests = rep.requests;

    state.lastResult = {
      week: week,
      rows: res.rows,
      qty: res.qty,
      sales: res.sales,
      rawCost: res.rawCost,
      cost: res.cost,
      fixedCost: res.fixedCost,
      baseFixedCost: SL.FIXED_COST,
      wages: res.wages,
      wageTotal: res.wageTotal,
      effects: res.effects,
      profit: res.profit,
      moneyBefore: moneyBefore,
      moneyAfter: state.money,
      prev: prev ? { week: prev.week, sales: prev.sales, profit: prev.profit } : null,
      expiredRequests: rep.changes
    };
    return save(state) ? state.lastResult : null;
  }

  // 食材を解放する。戻り値：{ ok: true } または { ok: false, reason }
  function unlock(id) {
    var state = load();
    var ing = D.getAnyById(id);
    if (!ing || !ing.unlockCost) return { ok: false, reason: "解放できない食材です" };
    var price = D.unlockPrice(ing.unlockCost, state.staff); // 伊藤ユキ雇用中は割引
    if (state.unlocked.indexOf(id) >= 0) return { ok: false, reason: "解放済みです" };
    if (isDebt(state)) return { ok: false, reason: "借金中は解放できません" };
    if (state.money < price) return { ok: false, reason: "資金が足りない" };
    state.money -= price;
    state.unlocked.push(id);
    return save(state) ? { ok: true } : { ok: false, reason: "保存できませんでした" };
  }

  // 厨房拡張（段数上限を1つ増やす）。戻り値：{ ok: true, maxLayers } または { ok: false, reason }
  function buyKitchen() {
    var state = load();
    var up = D.nextKitchenUpgrade(state.maxLayers);
    if (!up) return { ok: false, reason: "これ以上は拡張できません" };
    if (isDebt(state)) return { ok: false, reason: "借金中は拡張できません" };
    var price = D.unlockPrice(up.cost, state.staff); // 伊藤ユキ雇用中は割引
    if (state.money < price) return { ok: false, reason: "資金が足りない" };
    state.money -= price;
    state.maxLayers = up.to;
    return save(state) ? { ok: true, maxLayers: up.to } : { ok: false, reason: "保存できませんでした" };
  }

  // スタッフを雇う。戻り値：{ ok: true } または { ok: false, reason }
  function hireStaff(id) {
    var state = load();
    var st = D.getStaff(id);
    if (!st) return { ok: false, reason: "いないスタッフです" };
    if (state.staff.indexOf(id) >= 0) return { ok: false, reason: "雇用中です" };
    if (isDebt(state)) return { ok: false, reason: "借金中は雇えません" };
    if (state.staff.length >= D.MAX_STAFF) return { ok: false, reason: "既に" + D.MAX_STAFF + "人雇用中です" };
    if (state.money < st.hireCost) return { ok: false, reason: "資金が足りない" };
    state.money -= st.hireCost;
    state.staff.push(id);
    return save(state) ? { ok: true } : { ok: false, reason: "保存できませんでした" };
  }

  // スタッフを解雇する（雇用費は戻らない。次の営業から給料はかからない）
  function fireStaff(id) {
    var state = load();
    if (state.staff.indexOf(id) < 0) return { ok: false, reason: "雇用していません" };
    state.staff = state.staff.filter(function (x) { return x !== id; });
    return save(state) ? { ok: true } : { ok: false, reason: "保存できませんでした" };
  }

  // 最初からやり直す。V5 を初期状態で上書きする（V1〜V4 のバックアップは残す。
  // V5 を消すだけだと、次に開いた時に古いキーから引き継がれてしまうため）
  function reset() {
    return save(initialState());
  }

  window.BurgerSave = {
    SAVE_KEY: SAVE_KEY,
    OLD_SAVE_KEY_V4: OLD_SAVE_KEY_V4,
    OLD_SAVE_KEY_V3: OLD_SAVE_KEY_V3,
    OLD_SAVE_KEY_V2: OLD_SAVE_KEY_V2,
    OLD_SAVE_KEY_V1: OLD_SAVE_KEY_V1,
    MENU_SLOTS: MENU_SLOTS,
    GAME_OVER_LINE: GAME_OVER_LINE,
    initialState: initialState,
    load: load,
    save: save,
    findBurger: findBurger,
    isDebt: isDebt,
    isGameOver: isGameOver,
    addBurger: addBurger,
    setMenu: setMenu,
    runWeek: runWeek,
    unlock: unlock,
    buyKitchen: buyKitchen,
    hireStaff: hireStaff,
    fireStaff: fireStaff,
    reset: reset
  };
})();
