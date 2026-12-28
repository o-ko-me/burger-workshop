// お題リクエスト（指示文03 §6）
// お題のプール・達成判定・入れ替えは、すべてこのファイルにまとめてある。
// 読み込み順：data.js → scoring.js → requests.js
(function () {
  "use strict";

  var D = window.BurgerData;
  var SC = window.BurgerScoring;

  var ACTIVE_COUNT = 3;        // 常時3件
  var DEADLINE_WEEKS = 3;      // 発行した週から3週間後まで
  var INITIAL_IDS = ["R1", "R2", "R3"];

  // check(b, m)：b＝バーガー（evaluation 付き）、m＝BurgerScoring.metrics(b)
  function rating(b) { return b.evaluation ? b.evaluation.rating : 0; }
  function conceptId(b) { return b.evaluation && b.evaluation.concept ? b.evaluation.concept.id : null; }
  function layerIngs(b) {
    return b.layers.map(function (l) { return { ing: D.getById(l.id), method: l.method }; })
      .filter(function (x) { return !!x.ing; });
  }

  var POOL = [
    { id: "R1", text: "価格500円以下で、評価8以上", reward: 3000,
      check: function (b) { return b.price <= 500 && rating(b) >= 8; } },
    { id: "R2", text: "揚げ物（揚げる調理法）を使わず、合計ボリューム10以上", reward: 3000,
      check: function (b, m) {
        var fried = b.layers.some(function (l) { return l.method === "fry"; });
        return !fried && m.volume >= 10;
      } },
    { id: "R3", text: "メインの具材に魚系タグが含まれ、評価7以上", reward: 4000,
      check: function (b) {
        var fish = layerIngs(b).some(function (x) { return x.ing.category === "main" && x.ing.tags.indexOf("魚系") >= 0; });
        return fish && rating(b) >= 7;
      } },
    { id: "R4", text: "色4色以上で、評価7以上", reward: 3000,
      check: function (b, m) { return m.colors >= 4 && rating(b) >= 7; } },
    { id: "R5", text: "野菜タグの具材3種以上で、評価7以上", reward: 4000,
      check: function (b) {
        var kinds = {};
        layerIngs(b).forEach(function (x) { if (x.ing.tags.indexOf("野菜") >= 0) kinds[x.ing.id] = true; });
        return Object.keys(kinds).length >= 3 && rating(b) >= 7;
      } },
    { id: "R6", text: "合計原価300円以下で、評価7以上", reward: 5000,
      check: function (b) { return b.totalCost <= 300 && rating(b) >= 7; } },
    { id: "R7", text: "コンセプトが激辛特化で、評価8以上", reward: 5000,
      check: function (b) { return conceptId(b) === "spicy" && rating(b) >= 8; } },
    { id: "R8", text: "コンセプトが和風特化で、評価8以上", reward: 5000,
      check: function (b) { return conceptId(b) === "wafu" && rating(b) >= 8; } },
    { id: "R9", text: "価格÷原価が2.0以上で、評価7以上", reward: 4000,
      check: function (b) { return b.totalCost > 0 && b.price >= b.totalCost * 2 && rating(b) >= 7; } },
    // ---- 指示文04で追加 ----
    { id: "R10", text: "6段以上積んで、評価8以上", reward: 5000,
      check: function (b) { return b.layers.length >= 6 && rating(b) >= 8; } }, // 段数はバンズを除く
    { id: "R11", text: "タルタルソースを使って、評価7以上", reward: 3000,
      check: function (b) {
        return b.layers.some(function (l) { return l.id === "sauce_tartar"; }) && rating(b) >= 7;
      } },
    // 指示文06で差し替え（甘党向け → 魚介特化）
    { id: "R12", text: "コンセプトが魚介特化で、評価8以上", reward: 5000,
      check: function (b) { return conceptId(b) === "seafood" && rating(b) >= 8; } }
  ];

  var byId = {};
  POOL.forEach(function (r) { byId[r.id] = r; });

  function get(id) { return byId[id] || null; }

  function initial(week) {
    return INITIAL_IDS.map(function (id) { return { id: id, issuedWeek: week }; });
  }

  // 期限（この週まで有効）
  function deadline(req) { return req.issuedWeek + DEADLINE_WEEKS; }
  function isExpired(req, week) { return week > deadline(req); }

  // プールから、exclude に含まれないものをランダムで1つ
  function pickNew(exclude, rand) {
    rand = rand || Math.random;
    var cand = POOL.filter(function (r) { return exclude.indexOf(r.id) < 0; });
    if (!cand.length) return null;
    return cand[Math.floor(rand() * cand.length)].id;
  }

  // 入れ替え：indexes の位置のお題を新しいものに替える。
  // 新しいお題は「入れ替え前に表示中だった3件」とも、今回新しく選んだものとも重ならない
  function replace(requests, indexes, week, rand) {
    var exclude = requests.map(function (r) { return r.id; });
    var out = requests.slice();
    var changes = [];
    indexes.forEach(function (i) {
      var id = pickNew(exclude, rand);
      if (!id) return;
      exclude.push(id);
      changes.push({ oldId: out[i].id, newId: id });
      out[i] = { id: id, issuedWeek: week };
    });
    return { requests: out, changes: changes };
  }

  // お題の報酬（山本リン雇用中は1.5倍。1円未満は切り捨て）
  function rewardOf(def, staffIds) {
    var st = window.BurgerData.staffWith(staffIds, "rewardRate");
    return st ? Math.floor(def.reward * st.effect.rewardRate) : def.reward;
  }

  // 評価が終わった直後のバーガー1つで達成判定する。staffIds は雇用中のスタッフID一覧
  // 戻り値：{ requests（入れ替え後）, achieved: [{ id, text, reward, newId }], reward（合計） }
  function checkBurger(burger, requests, week, rand, staffIds) {
    var m = SC.metrics(burger);
    var hit = [];
    requests.forEach(function (r, i) {
      var def = get(r.id);
      if (def && def.check(burger, m)) hit.push(i);
    });
    var rep = replace(requests, hit, week, rand);
    var achieved = rep.changes.map(function (c) {
      var def = get(c.oldId);
      return { id: def.id, text: def.text, reward: rewardOf(def, staffIds), baseReward: def.reward, newId: c.newId };
    });
    var reward = 0;
    achieved.forEach(function (a) { reward += a.reward; });
    return { requests: rep.requests, achieved: achieved, reward: reward };
  }

  // 期限切れのお題を入れ替える（営業後に使う。week は進んだ後の週）
  function replaceExpired(requests, week, rand) {
    var idx = [];
    requests.forEach(function (r, i) { if (isExpired(r, week)) idx.push(i); });
    return replace(requests, idx, week, rand);
  }

  // 保存データのお題を整える（足りなければ補充、重複・不明なIDは除く）
  function sanitize(list, week) {
    var out = [];
    if (Array.isArray(list)) {
      list.forEach(function (r) {
        if (!r || !get(r.id)) return;
        if (typeof r.issuedWeek !== "number" || Math.floor(r.issuedWeek) !== r.issuedWeek || r.issuedWeek < 1) return;
        if (out.some(function (x) { return x.id === r.id; })) return;
        if (out.length < ACTIVE_COUNT) out.push({ id: r.id, issuedWeek: r.issuedWeek });
      });
    }
    while (out.length < ACTIVE_COUNT) {
      var id = pickNew(out.map(function (x) { return x.id; }));
      if (!id) break;
      out.push({ id: id, issuedWeek: week });
    }
    return out;
  }

  window.BurgerRequests = {
    POOL: POOL,
    get: get,
    initial: initial,
    deadline: deadline,
    rewardOf: rewardOf,
    isExpired: isExpired,
    checkBurger: checkBurger,
    replaceExpired: replaceExpired,
    sanitize: sanitize
  };
})();
