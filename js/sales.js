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

  function affinity(seg, m) {
    var a = AFFINITY_START + seg.score(m);
    return Math.max(AFFINITY_MIN, Math.min(AFFINITY_MAX, a));
  }

  // 1つのバーガーの1週間分（層ごと）。rand は 0〜1 を返す関数（省略時は Math.random）
  function sellBurger(burger, rand) {
    rand = rand || Math.random;
    var m = SC.metrics(burger);
    var rating = burger.evaluation ? burger.evaluation.rating : 1;
    var pc = priceCoef(m);
    var rc = ratingCoef(rating);
    var segs = SEGMENTS.map(function (seg) {
      var aff = affinity(seg, m);
      var r = RANDOM_MIN + rand() * (RANDOM_MAX - RANDOM_MIN);
      var qty = Math.max(0, Math.round(BASE_SALES * aff / 100 * pc * rc * r));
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
      ratingCoef: Math.round(rc * 100) / 100,
      segments: segs,
      qty: qty,
      sales: sales,
      cost: qty * burger.totalCost
    };
  }

  // 看板メニューのバーガー一覧で1週間営業した結果（資金の変化はここでは行わない）
  function runWeek(burgers, rand) {
    var rows = burgers.map(function (b) { return sellBurger(b, rand); });
    var qty = 0, sales = 0, cost = 0;
    rows.forEach(function (r) { qty += r.qty; sales += r.sales; cost += r.cost; });
    return {
      rows: rows,
      qty: qty,
      sales: sales,
      cost: cost,
      fixedCost: FIXED_COST,
      profit: sales - cost - FIXED_COST
    };
  }

  window.BurgerSales = {
    FIXED_COST: FIXED_COST,
    SEGMENTS: SEGMENTS.map(function (s) { return { id: s.id, label: s.label }; }),
    priceCoef: priceCoef,
    ratingCoef: ratingCoef,
    sellBurger: sellBurger,
    runWeek: runWeek
  };
})();
