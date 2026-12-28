// 層別売上の計算（指示文03 §4）
// 客層ごとの好み・販売数・売上の計算式と数値は、すべてこのファイルにまとめてある。
// 数値を変える時はこのファイルだけを直すこと。
// 読み込み順：data.js → scoring.js → sales.js
(function () {
  "use strict";

  var SC = window.BurgerScoring;

  var FIXED_COST = 5000;          // 店の固定費（1週間）
  var BASE_SALES = 5;             // 販売数の基準（5 × 相性÷100 × …）
  var AFFINITY_START = 40;        // 相性は40点から始める
  var AFFINITY_MIN = 0;
  var AFFINITY_MAX = 100;
  var RANDOM_MIN = 0.9;           // ランダム 0.9〜1.1
  var RANDOM_MAX = 1.1;
  var RATING_COEF_BASE = 0.6;     // 評価係数 ＝ 0.6 ＋ 評価×0.04
  var RATING_COEF_STEP = 0.04;

  // 価格÷原価 の比を範囲で判定する（小数の誤差を避けるため整数の掛け算で比べる）
  // lo/hi は比の10倍（例：13 → 1.3）。loOpen/hiOpen が true ならその端を含まない
  function ratioIn(m, lo, hi, loOpen, hiOpen) {
    var p = m.price * 10, c = m.cost;
    if (c <= 0) return false;
    if (lo !== null && (loOpen ? p <= c * lo : p < c * lo)) return false;
    if (hi !== null && (hiOpen ? p >= c * hi : p > c * hi)) return false;
    return true;
  }
  function fairPrice(m) { return ratioIn(m, 13, 20); } // 1.3〜2.0

  // 価格係数：1.3〜2.0→1.0、1.0〜1.3未満→1.1、1.0未満→1.2、2.0超〜3.0→0.7、3.0超→0.4
  function priceCoef(m) {
    if (ratioIn(m, null, 10, false, true)) return 1.2;
    if (ratioIn(m, 10, 13, false, true)) return 1.1;
    if (ratioIn(m, 13, 20)) return 1.0;
    if (ratioIn(m, 20, 30, true, false)) return 0.7;
    return 0.4;
  }

  function ratingCoef(rating) {
    return RATING_COEF_BASE + rating * RATING_COEF_STEP;
  }

  // 客層（6層）と好み。m は BurgerScoring.metrics() の値（平均は小数第1位）
  var SEGMENTS = [
    {
      id: "m1020", label: "男性 10〜20代",
      score: function (m) {
        var s = 0;
        if (m.volume >= 12) s += 20; else if (m.volume >= 8) s += 10;
        if (m.avgRich >= 3) s += 10;
        if (m.avgRarity >= 1.5) s += 10;
        if (m.conceptId === "hearty") s += 10;
        if (m.conceptId === "spicy") s += 5;
        return s;
      }
    },
    {
      id: "f1020", label: "女性 10〜20代",
      score: function (m) {
        var s = 0;
        if (m.colors >= 4) s += 15; else if (m.colors === 3) s += 8;
        if (m.avgRarity >= 1.5) s += 10;
        if (m.kcal <= 500) s += 10;
        if (m.volume >= 13) s -= 10;
        if (m.conceptId === "healthy") s += 5;
        return s;
      }
    },
    {
      id: "m3040", label: "男性 30〜40代",
      score: function (m) {
        var s = 0;
        if (fairPrice(m)) s += 15;
        if (m.avgRich >= 2.5 && m.avgRich <= 3.5) s += 10;
        if (m.colors >= 3) s += 5;
        return s;
      }
    },
    {
      id: "f3040", label: "女性 30〜40代",
      score: function (m) {
        var s = 0;
        if (m.avgFresh >= 1.5) s += 15;
        if (m.colors >= 3) s += 10;
        if (m.kcal <= 600) s += 10;
        if (m.avgFat <= 1.5) s += 5;
        if (m.conceptId === "healthy") s += 10;
        return s;
      }
    },
    {
      id: "m50", label: "男性 50代以上",
      score: function (m) {
        var s = 0;
        if (m.avgRich >= 2.0 && m.avgRich <= 3.5) s += 10;
        if (m.avgRarity <= 1.0) s += 10;
        if (fairPrice(m)) s += 10;
        if (m.conceptId === "wafu") s += 10;
        if (m.conceptId === "spicy") s -= 10;
        return s;
      }
    },
    {
      id: "f50", label: "女性 50代以上",
      score: function (m) {
        var s = 0;
        if (m.volume <= 8) s += 15;
        if (m.avgFresh >= 1) s += 10;
        if (m.kcal <= 500) s += 10;
        if (fairPrice(m)) s += 5;
        return s;
      }
    }
  ];

  // 中村タク（店長候補）雇用中の価格係数：表を1段良くする
  // 1.0未満→1.2のまま、1.0〜1.3未満→1.2、1.3〜2.0→1.1、2.0超〜3.0→1.0、3.0超→0.7
  var PRICE_COEF_UP = { "1.2": 1.2, "1.1": 1.2, "1": 1.1, "0.7": 1.0, "0.4": 0.7 };

  // 雇用中のスタッフ（ID一覧）から、営業に効く能力をまとめる
  function staffMods(staffIds) {
    var D = window.BurgerData;
    function pick(key) { var st = D.staffWith(staffIds, key); return st ? { staff: st, value: st.effect[key] } : null; }
    return {
      affinity: pick("affinityBonus"),
      priceCoef: pick("priceCoefUp"),
      ratingCoef: pick("ratingCoefBonus"),
      qty: pick("qtyRate"),
      cost: pick("costRate"),
      fixed: pick("fixedCostCut")
    };
  }

  // 1つのバーガーの1週間分（層ごと）。rand は 0〜1 を返す関数（省略時は Math.random）
  // mods は staffMods() の値（省略時はスタッフなし）。
  // スタッフの効き方（順番）：1.相性 → 2.価格係数 → 3.評価係数 → 4.販売数
  // 比べるために、スタッフの能力が無い場合の値（base*）も同じ乱数で出しておく
  function sellBurger(burger, rand, mods) {
    rand = rand || Math.random;
    mods = mods || staffMods([]);
    var m = SC.metrics(burger);
    var rating = burger.evaluation ? burger.evaluation.rating : 1;
    var basePc = priceCoef(m);
    var pc = mods.priceCoef ? PRICE_COEF_UP[String(basePc)] : basePc;              // 2. 価格係数
    var baseRc = ratingCoef(rating);
    var rc = baseRc + (mods.ratingCoef ? mods.ratingCoef.value : 0);                // 3. 評価係数
    var affChanged = 0, qtyBonus = 0;
    var segs = SEGMENTS.map(function (seg) {
      var raw = AFFINITY_START + seg.score(m);
      var baseAff = Math.max(AFFINITY_MIN, Math.min(AFFINITY_MAX, raw));
      var aff = Math.max(AFFINITY_MIN, Math.min(AFFINITY_MAX,                       // 1. 相性
        raw + (mods.affinity ? mods.affinity.value : 0)));
      if (aff !== baseAff) affChanged += 1;
      var r = RANDOM_MIN + rand() * (RANDOM_MAX - RANDOM_MIN);
      var x = BASE_SALES * aff / 100 * pc * rc * r;
      var qty = Math.max(0, Math.round(x * (mods.qty ? mods.qty.value : 1)));       // 4. 販売数
      if (mods.qty) qtyBonus += qty - Math.max(0, Math.round(x));
      return { id: seg.id, label: seg.label, affinity: aff, qty: qty, sales: qty * burger.price };
    });
    var qty = 0, sales = 0;
    segs.forEach(function (s) { qty += s.qty; sales += s.sales; });
    return {
      burgerId: burger.id,
      name: burger.name,
      price: burger.price,
      totalCost: burger.totalCost,
      rating: rating,
      concept: m.conceptName,
      priceCoef: pc,
      basePriceCoef: basePc,
      ratingCoef: Math.round(rc * 100) / 100,
      segments: segs,
      qty: qty,
      sales: sales,
      cost: qty * burger.totalCost,
      affChanged: affChanged,
      qtyBonus: qtyBonus
    };
  }

  function yenText(n) { return n.toLocaleString("ja-JP") + "円"; }

  // 看板メニューのバーガー一覧で1週間営業した結果（資金の変化はここでは行わない）
  // staffIds は雇用中のスタッフID一覧。
  // 5.原価合計 → 6.固定費 → 7.人件費 の順に反映し、利益 ＝ 売上 − 原価合計 − 固定費（割引後） − 給料合計
  function runWeek(burgers, rand, staffIds) {
    var D = window.BurgerData;
    staffIds = staffIds || [];
    var mods = staffMods(staffIds);
    var rows = burgers.map(function (b) { return sellBurger(b, rand, mods); });
    var qty = 0, sales = 0, rawCost = 0;
    rows.forEach(function (r) { qty += r.qty; sales += r.sales; rawCost += r.cost; });

    var cost = mods.cost ? Math.floor(rawCost * mods.cost.value) : rawCost;          // 5. 原価合計（1円単位で切り捨て）
    var fixedCost = FIXED_COST - (mods.fixed ? mods.fixed.value : 0);                // 6. 固定費
    var wages = staffIds.map(function (id) { return D.getStaff(id); }).filter(Boolean)
      .map(function (st) { return { id: st.id, name: st.name, role: st.role, wage: st.wage }; });
    var wageTotal = 0;
    wages.forEach(function (w) { wageTotal += w.wage; });                            // 7. 人件費

    // どの能力が効いたか（数字が変わったものだけ）
    var effects = [];
    function eff(mod, text) { effects.push({ id: mod.staff.id, text: mod.staff.role + "（" + mod.staff.name + "）の効果で" + text }); }
    var affN = 0, pcN = 0, qtyB = 0;
    rows.forEach(function (r) { affN += r.affChanged; if (r.priceCoef !== r.basePriceCoef) pcN += 1; qtyB += r.qtyBonus; });
    if (mods.affinity && affN > 0) eff(mods.affinity, "客層の相性アップ（+" + mods.affinity.value + "）");
    if (mods.priceCoef && pcN > 0) eff(mods.priceCoef, "価格係数アップ（" + pcN + "品）");
    if (mods.ratingCoef) eff(mods.ratingCoef, "評価係数アップ（+" + mods.ratingCoef.value + "）");
    if (mods.qty && qtyB > 0) eff(mods.qty, "販売数アップ（+" + qtyB + "個）");
    if (mods.cost && cost !== rawCost) eff(mods.cost, "原価合計ダウン（−" + yenText(rawCost - cost) + "）");
    if (mods.fixed) eff(mods.fixed, "固定費ダウン（−" + yenText(mods.fixed.value) + "）");

    return {
      rows: rows,
      qty: qty,
      sales: sales,
      rawCost: rawCost,
      cost: cost,
      fixedCost: fixedCost,
      wages: wages,
      wageTotal: wageTotal,
      effects: effects,
      profit: sales - cost - fixedCost - wageTotal
    };
  }

  window.BurgerSales = {
    FIXED_COST: FIXED_COST,
    SEGMENTS: SEGMENTS.map(function (s) { return { id: s.id, label: s.label }; }),
    priceCoef: priceCoef,
    ratingCoef: ratingCoef,
    staffMods: staffMods,
    sellBurger: sellBurger,
    runWeek: runWeek
  };
})();
