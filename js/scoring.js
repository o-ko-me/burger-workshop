// 評価の計算（指示文02 §5〜§7）
// 重み・計算式・黄金コンビ・コンセプト判定はすべてこのファイルにまとめてある。
// 数値を変える時はこのファイルだけを直すこと。
(function () {
  "use strict";

  var D = window.BurgerData;

  // ===== 調理法による数値の変化（その段だけに適用。0〜5 に収める。kcal は下限0のみ） =====
  var COOKING_EFFECTS = {
    raw:    {},
    grill:  { rich: +1, kcal: +20 },
    fry:    { fat: +2, volume: +1, kcal: +80, fresh: -1 },
    simmer: { fat: -1 } // 味のまとまりへの +1 は HARMONY.simmerBonus で扱う
  };
  var STAT_KEYS = ["rich", "fat", "fresh", "spicy", "sweet", "sour", "volume"];

  // ===== 配点 =====
  var WEIGHTS = {
    harmony: 30,  // 味のまとまり
    strength: 15, // 味の強さ
    volume: 10,   // ボリューム
    color: 10,    // 彩り
    value: 10,    // コスパ
    edge: 15,     // 尖り
    cooking: 10   // 調理の適合
  };
  var ITEMS = [
    { key: "harmony",  label: "味のまとまり" },
    { key: "strength", label: "味の強さ" },
    { key: "volume",   label: "ボリューム" },
    { key: "color",    label: "彩り" },
    { key: "value",    label: "コスパ" },
    { key: "edge",     label: "尖り" },
    { key: "cooking",  label: "調理の適合" }
  ];

  // 味のまとまり
  var HARMONY = {
    base: 12,              // 12点から始める
    perSharedLayer: 4,     // 最も多い共通タグを持つ段数−1 につき +4
    clashPenalty: 4,       // 衝突ペア1組につき −4
    clashPenaltyRare: 2,   // 衝突ペアに珍しさ4以上の食材が入っている場合は −2
    rareThreshold: 4,
    simmerBonus: 1,        // 煮た段ごとに +1
    simmerBonusMax: 3,     // 上限 +3
    clashPairs: [["甘い系", "辛い系"], ["魚系", "肉系"]]
  };

  // 味の強さ（段の平均の濃さ。小数第1位に四捨五入してから判定。値は10倍した整数で書く）
  var STRENGTH_BANDS = [
    { ranges: [[25, 35]], points: 15 },
    { ranges: [[20, 24], [36, 40]], points: 12 },
    { ranges: [[15, 19], [41, 45]], points: 9 },
    { ranges: [[10, 14], [46, 50]], points: 6 }
  ];
  var STRENGTH_OTHER = 3;

  // ボリューム（合計。サイド分を含む）
  // 指示文04で段数拡張に合わせて帯を広げた
  var VOLUME_BANDS = [
    { ranges: [[8, 14]], points: 10 },
    { ranges: [[5, 7], [15, 18]], points: 8 },
    { ranges: [[3, 4], [19, 22]], points: 6 }
  ];
  var VOLUME_OTHER = 4;

  // 彩り（具材・ソースの色の種類数。バンズとサイドは数えない）
  function colorPoints(n) {
    if (n >= 4) return 10;
    if (n === 3) return 8;
    if (n === 2) return 5;
    if (n === 1) return 2;
    return 0;
  }

  // コスパ（価格÷原価。小数の誤差を避けるため整数の掛け算で比べる）
  function valuePoints(price, cost) {
    if (cost <= 0) return 2;
    if (price * 10 < cost * 10) return 3;   // 1.0未満（原価割れ）
    if (price * 10 < cost * 13) return 7;   // 1.0〜1.3未満
    if (price * 10 <= cost * 20) return 10; // 1.3〜2.0
    if (price * 10 <= cost * 30) return 8;  // 2.0超〜3.0
    if (price * 10 <= cost * 40) return 5;  // 3.0超〜4.0
    return 2;                               // 4.0超
  }

  // 尖り（一致度 → 点数）
  var EDGE_POINTS = { "1": 15, "0.6": 9 };

  // 調理の適合（推奨なら1点、それ以外の選べる調理法なら0.5点 → 平均×10）
  var COOKING_FIT = { recommended: 1, other: 0.5, scale: 10 };

  // 黄金コンビ
  var COMBO_BONUS_POINTS = 3;     // 発見済みコンビ1組ごとに +3点（初めて発見した時は付かない）
  var COMBO_DISCOVERY_MONEY = 1000; // 初めて発見した時のボーナス資金
  var MAX_TOTAL = 100;

  var COMBOS = [
    { id: "combo01", name: "王道チーズ",     a: { id: "main_beef", method: "grill" },  b: { id: "top_cheese" } },
    { id: "combo02", name: "海老わさび",     a: { id: "main_shrimp" },                 b: { id: "sauce_wasabi" } },
    { id: "combo03", name: "白身タルタル風", a: { id: "main_fish", method: "fry" },    b: { id: "sauce_mayo" } },
    { id: "combo04", name: "カツてり",       a: { id: "main_katsu" },                  b: { id: "sauce_teriyaki" } },
    { id: "combo05", name: "照り焼きチキン", a: { id: "main_chicken", method: "grill" }, b: { id: "sauce_teriyaki" } },
    { id: "combo06", name: "焼きそばパン風", a: { id: "top_yakisoba" },                b: { id: "sauce_mayo" } },
    { id: "combo07", name: "和風厚揚げ",     a: { id: "main_atsuage" },                b: { id: "sauce_teriyaki" } },
    { id: "combo08", name: "海老アボカド",   a: { id: "main_shrimp" },                 b: { id: "top_avocado" } },
    { id: "combo09", name: "ベーコンチーズ", a: { id: "top_bacon" },                   b: { id: "top_cheese" } },
    { id: "combo10", name: "ハワイアン風",   a: { id: "main_beef" },                   b: { id: "top_pineapple" } },
    // ---- 指示文04で追加 ----
    { id: "combo11", name: "本格フィッシュタルタル", a: { id: "main_fish", method: "fry" }, b: { id: "sauce_tartar" } },
    { id: "combo12", name: "チキン南蛮風",   a: { id: "main_karaage" },                b: { id: "sauce_tartar" } },
    { id: "combo13", name: "チャーシューわさび", a: { id: "main_chashu" },             b: { id: "sauce_wasabi" } },
    { id: "combo14", name: "納豆キムチ",     a: { id: "top_natto" },                   b: { id: "top_kimchi" } },
    { id: "combo15", name: "サーモンアボカド", a: { id: "main_salmon" },               b: { id: "top_avocado" } }
  ];

  // 尖りの判定に使う食材の区分
  // 肉・魚：肉系または魚系タグの食材（指示文02の「牛・鶏・豚・魚・えび・ベーコン」と同じ。
  // 指示文04の唐揚げ・メンチカツ・チャーシュー・サーモン・ツナもここに入る）
  var MEAT_FISH_TAGS = ["肉系", "魚系"];
  // マヨネーズ系ソース（ヘルシー系の一致度1.0は「マヨネーズ系ソースなし」が条件）。
  // タルタルソースもマヨネーズ系として扱う（指示文04の確認で決定）
  var MAYO_SAUCE_IDS = ["sauce_mayo", "sauce_wasabi", "sauce_tartar"];
  // 激辛特化の「チリソース入り」はチリソースだけ。スイートチリソースは含めない（指示文04の確認で決定）
  var CHILI_ID = "sauce_chili";

  // ===== 共通の小道具 =====
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function round1(n) { return Math.round(n * 10) / 10; }
  function inRanges(v, ranges) {
    for (var i = 0; i < ranges.length; i++) {
      if (v >= ranges[i][0] && v <= ranges[i][1]) return true;
    }
    return false;
  }
  function bandPoints(v, bands, other) {
    for (var i = 0; i < bands.length; i++) {
      if (inRanges(v, bands[i].ranges)) return bands[i].points;
    }
    return other;
  }
  function hasTag(ing, tag) { return ing.tags.indexOf(tag) >= 0; }

  // 調理法を反映した1段分の数値
  function cookedStats(ing, method) {
    var eff = COOKING_EFFECTS[method] || {};
    var out = {};
    STAT_KEYS.forEach(function (k) { out[k] = clamp(ing[k] + (eff[k] || 0), 0, 5); });
    out.kcal = Math.max(0, ing.kcal + (eff.kcal || 0));
    return out;
  }

  // burger = { bunId, bunMethod, layers: [{ id, method }], sideId, price, totalCost }
  // 評価用の段の一覧（バンズを1段分として先頭に含める）
  function itemsOf(burger) {
    var items = [];
    var bun = D.getById(burger.bunId);
    if (bun) items.push({ ing: bun, method: burger.bunMethod || "raw", isBun: true });
    (burger.layers || []).forEach(function (l) {
      var ing = D.getById(l.id);
      if (ing) items.push({ ing: ing, method: l.method || "raw", isBun: false });
    });
    items.forEach(function (it) { it.stats = cookedStats(it.ing, it.method); });
    return items;
  }

  // 黄金コンビ：入っているもの（表の番号順）
  function matchPart(layers, part) {
    return layers.some(function (l) {
      return l.id === part.id && (!part.method || l.method === part.method);
    });
  }
  function findCombos(layers) {
    return COMBOS.filter(function (c) {
      return matchPart(layers || [], c.a) && matchPart(layers || [], c.b);
    });
  }

  // 合計原価
  function totalCost(burger) {
    var total = 0;
    var bun = D.getById(burger.bunId);
    if (bun) total += bun.cost;
    (burger.layers || []).forEach(function (l) {
      var ing = D.getById(l.id);
      if (ing) total += ing.cost;
    });
    var side = burger.sideId ? D.getSideById(burger.sideId) : null;
    if (side) total += side.cost;
    return total;
  }

  // 初期価格：合計原価×2 を10円単位に四捨五入
  function defaultPrice(cost) {
    return Math.round(cost * 2 / 10) * 10;
  }

  // 名前の自動提案：黄金コンビがあればそのコンビ名＋バーガー（複数なら番号が小さい方）、
  // それ以外は原価が一番高い具材（バンズ以外。同額なら先に積んだ方）＋バーガー
  function suggestName(layers) {
    layers = layers || [];
    var combos = findCombos(layers);
    if (combos.length) return combos[0].name + "バーガー";
    var best = null;
    layers.forEach(function (l) {
      var ing = D.getById(l.id);
      if (ing && (!best || ing.cost > best.cost)) best = ing;
    });
    return best ? best.name + "バーガー" : "";
  }

  // ===== 各項目 =====
  function scoreHarmony(items) {
    var tagCount = {};
    items.forEach(function (it) {
      it.ing.tags.forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; });
    });
    var maxShared = 0;
    Object.keys(tagCount).forEach(function (t) { if (tagCount[t] > maxShared) maxShared = tagCount[t]; });

    var pts = HARMONY.base + Math.max(0, maxShared - 1) * HARMONY.perSharedLayer;

    HARMONY.clashPairs.forEach(function (pair) {
      var left = items.filter(function (it) { return hasTag(it.ing, pair[0]); });
      var right = items.filter(function (it) { return hasTag(it.ing, pair[1]); });
      if (!left.length || !right.length) return;
      var rare = left.concat(right).some(function (it) { return it.ing.rarity >= HARMONY.rareThreshold; });
      pts -= rare ? HARMONY.clashPenaltyRare : HARMONY.clashPenalty;
    });

    var simmered = items.filter(function (it) { return it.method === "simmer"; }).length;
    pts += Math.min(HARMONY.simmerBonusMax, simmered * HARMONY.simmerBonus);

    return clamp(pts, 0, WEIGHTS.harmony);
  }

  function scoreStrength(items) {
    if (!items.length) return STRENGTH_OTHER;
    var sum = 0;
    items.forEach(function (it) { sum += it.stats.rich; });
    var tenths = Math.round(sum / items.length * 10); // 小数第1位に四捨五入（10倍した整数）
    return bandPoints(tenths, STRENGTH_BANDS, STRENGTH_OTHER);
  }

  function volumeTotal(items, side) {
    var v = side ? side.volume : 0;
    items.forEach(function (it) { v += it.stats.volume; });
    return v;
  }
  function kcalTotal(items, side) {
    var k = side ? side.kcal : 0;
    items.forEach(function (it) { k += it.stats.kcal; });
    return k;
  }

  function scoreColor(items) {
    var hues = {};
    items.forEach(function (it) { if (!it.isBun) hues[it.ing.hue] = true; });
    return colorPoints(Object.keys(hues).length);
  }

  // 尖り：一致度が高いものを1つ。同点なら CONCEPTS の並び順（優先順位）で決める
  // 優先順位（一致度が同じ時）：和風特化 ＞ 激辛特化 ＞ ガッツリ系 ＞ 甘党向け ＞ ヘルシー系 ＞ ベジタリアン向け
  // ベジタリアン向けは「肉・魚を使わない」という消去法の判定なので最後
  var CONCEPTS = [
    {
      id: "wafu", name: "和風特化",
      match: function (c) {
        if (c.wafuItems * 2 > c.itemCount) return 1;
        if (c.wafuItems * 2 >= c.itemCount) return 0.6;
        return 0;
      }
    },
    {
      id: "spicy", name: "激辛特化",
      match: function (c) {
        if (!c.hasChili) return 0;
        return c.spicyTotal >= 6 ? 1 : 0.6;
      }
    },
    {
      id: "hearty", name: "ガッツリ系",
      match: function (c) {
        if (c.meatKinds >= 2 || (c.volume >= 12 && c.kcal >= 600)) return 1;
        if (c.meatKinds === 1 && c.volume >= 10) return 0.6;
        return 0;
      }
    },
    {
      id: "sweet", name: "甘党向け",
      match: function (c) {
        if (c.sweetItems * 2 > c.itemCount) return 1;
        if (c.sweetItems * 2 >= c.itemCount) return 0.6;
        return 0;
      }
    },
    {
      id: "healthy", name: "ヘルシー系",
      match: function (c) {
        if (c.vegKinds >= 3 && !c.hasFried && !c.hasMayo) return 1;
        if (c.vegKinds >= 2 && !c.hasFried) return 0.6;
        return 0;
      }
    },
    {
      id: "vegetarian", name: "ベジタリアン向け",
      match: function (c) {
        if (c.hasMeatFish) return 0;
        // 厚揚げ・野菜の段がバンズ以外の段の半分以上なら「中心」
        return c.vegOrAtsuageLayers * 2 >= c.layerCount ? 1 : 0.6;
      }
    }
  ];

  function conceptContext(items, side) {
    var layerItems = items.filter(function (it) { return !it.isBun; });
    var kinds = function (tag) {
      var seen = {};
      layerItems.forEach(function (it) { if (hasTag(it.ing, tag)) seen[it.ing.id] = true; });
      return Object.keys(seen).length;
    };
    var spicy = 0;
    items.forEach(function (it) { spicy += it.stats.spicy; });
    return {
      itemCount: items.length,
      layerCount: layerItems.length,
      hasMeatFish: layerItems.some(function (it) {
        return MEAT_FISH_TAGS.some(function (t) { return hasTag(it.ing, t); });
      }),
      vegOrAtsuageLayers: layerItems.filter(function (it) { return hasTag(it.ing, "野菜") || it.ing.id === "main_atsuage"; }).length,
      meatKinds: kinds("肉系"),
      vegKinds: kinds("野菜"),
      // 揚げ物：揚げ物タグの食材、または「揚げる」で調理した段（サイドは含めない）
      hasFried: layerItems.some(function (it) { return hasTag(it.ing, "揚げ物") || it.method === "fry"; }),
      hasMayo: layerItems.some(function (it) { return MAYO_SAUCE_IDS.indexOf(it.ing.id) >= 0; }),
      wafuItems: items.filter(function (it) { return hasTag(it.ing, "和風"); }).length,
      sweetItems: items.filter(function (it) { return hasTag(it.ing, "甘い系"); }).length,
      hasChili: layerItems.some(function (it) { return it.ing.id === CHILI_ID; }),
      spicyTotal: spicy,
      volume: volumeTotal(items, side),
      kcal: kcalTotal(items, side)
    };
  }

  function judgeConcept(items, side) {
    var ctx = conceptContext(items, side);
    var best = null;
    CONCEPTS.forEach(function (c) {
      var m = c.match(ctx);
      if (m > 0 && (!best || m > best.match)) best = { id: c.id, name: c.name, match: m };
    });
    return best;
  }

  function scoreCooking(items) {
    if (!items.length) return 0;
    var sum = 0;
    items.forEach(function (it) {
      sum += it.method === it.ing.recommended ? COOKING_FIT.recommended : COOKING_FIT.other;
    });
    return round1(sum / items.length * COOKING_FIT.scale);
  }

  // 合計点 → 表示評価（1〜10）。10で割って切り上げ、0点でも1
  function ratingOf(total) {
    return Math.max(1, Math.min(10, Math.ceil(total / 10)));
  }

  // ===== 評価本体 =====
  // discovered … 発見済み黄金コンビIDの一覧（このバーガーより前に発見したもの）
  function evaluate(burger, discovered) {
    discovered = discovered || [];
    var items = itemsOf(burger);
    var side = burger.sideId ? D.getSideById(burger.sideId) : null;
    var cost = typeof burger.totalCost === "number" ? burger.totalCost : totalCost(burger);
    var concept = judgeConcept(items, side);

    var scores = {
      harmony: scoreHarmony(items),
      strength: scoreStrength(items),
      volume: bandPoints(volumeTotal(items, side), VOLUME_BANDS, VOLUME_OTHER),
      color: scoreColor(items),
      value: valuePoints(burger.price, cost),
      edge: concept ? EDGE_POINTS[String(concept.match)] : 0,
      cooking: scoreCooking(items)
    };

    var combos = findCombos(burger.layers);
    var newCombos = combos.filter(function (c) { return discovered.indexOf(c.id) < 0; });
    var knownCombos = combos.filter(function (c) { return discovered.indexOf(c.id) >= 0; });
    var bonus = knownCombos.length * COMBO_BONUS_POINTS;

    // 合計は「表示する各項目（小数第1位）」の合計と一致させる。
    // 各項目を小数第1位にそろえてから、10倍した整数で足して誤差を出さない
    var tenths = 0;
    ITEMS.forEach(function (it) {
      scores[it.key] = round1(scores[it.key]);
      tenths += Math.round(scores[it.key] * 10);
    });
    tenths += Math.round(bonus * 10);
    var total = clamp(tenths, 0, MAX_TOTAL * 10) / 10;

    return {
      scores: scores,
      concept: concept ? { id: concept.id, name: concept.name, match: concept.match } : null,
      comboIds: combos.map(function (c) { return c.id; }),
      newComboIds: newCombos.map(function (c) { return c.id; }),
      bonus: bonus,
      total: total,
      rating: ratingOf(total)
    };
  }

  // 営業・お題で使う値（評価の計算と同じ決め方。バンズも1段分、サイドはボリュームとカロリーだけ）
  // 平均値は小数第1位に四捨五入した値。concept は判定されたコンセプト（なければ null）
  function metrics(burger) {
    var items = itemsOf(burger);
    var side = burger.sideId ? D.getSideById(burger.sideId) : null;
    function avg(key) {
      if (!items.length) return 0;
      var sum = 0;
      items.forEach(function (it) { sum += key === "rarity" ? it.ing.rarity : it.stats[key]; });
      return round1(sum / items.length);
    }
    var hues = {};
    items.forEach(function (it) { if (!it.isBun) hues[it.ing.hue] = true; });
    var concept = judgeConcept(items, side);
    return {
      avgRich: avg("rich"),
      avgFresh: avg("fresh"),
      avgFat: avg("fat"),
      avgRarity: avg("rarity"),
      volume: volumeTotal(items, side),
      kcal: kcalTotal(items, side),
      colors: Object.keys(hues).length,
      price: burger.price,
      cost: typeof burger.totalCost === "number" ? burger.totalCost : totalCost(burger),
      conceptId: concept ? concept.id : null,
      conceptName: concept ? concept.name : "なし"
    };
  }

  function getCombo(id) {
    for (var i = 0; i < COMBOS.length; i++) if (COMBOS[i].id === id) return COMBOS[i];
    return null;
  }

  window.BurgerScoring = {
    WEIGHTS: WEIGHTS,
    ITEMS: ITEMS,
    COMBOS: COMBOS,
    COMBO_BONUS_POINTS: COMBO_BONUS_POINTS,
    COMBO_DISCOVERY_MONEY: COMBO_DISCOVERY_MONEY,
    COOKING_EFFECTS: COOKING_EFFECTS,
    HARMONY: HARMONY,
    cookedStats: cookedStats,
    totalCost: totalCost,
    defaultPrice: defaultPrice,
    suggestName: suggestName,
    findCombos: findCombos,
    getCombo: getCombo,
    evaluate: evaluate,
    metrics: metrics,
    ratingOf: ratingOf
  };
})();
