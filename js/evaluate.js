// 評価発表画面
(function () {
  "use strict";

  var D = window.BurgerData;
  var S = window.BurgerSave;
  var SC = window.BurgerScoring;
  var V = window.BurgerView;
  var yen = V.yen;

  // 客の声（項目ごとに高い時／低い時。各2案からランダムで1案）
  // 食材名などを含む文言には when（そのバーガーに入っている時だけ使う条件）を付ける。
  // 条件なしの文言は食材名を含まない形にしておくこと。
  function hasLayer(b, id, method) {
    return b.layers.some(function (l) { return l.id === id && (!method || l.method === method); });
  }
  function hasSauce(b) {
    return b.layers.some(function (l) { var ing = D.getById(l.id); return ing && ing.category === "sauce"; });
  }
  function hasFried(b) {
    return b.layers.some(function (l) {
      var ing = D.getById(l.id);
      return l.method === "fry" || (ing && ing.tags.indexOf("揚げ物") >= 0);
    });
  }
  var VOICES = {
    harmony:  { high: [{ text: "チーズと焼いたパティの相性が最高", when: function (b) { return hasLayer(b, "top_cheese") && hasLayer(b, "main_beef_mince", "grill"); } },
                       { text: "全体のバランスがよくまとまってる" }],
                low:  [{ text: "組み合わせがちぐはぐかも" }, { text: "何味かよく分からなかった" }] },
    strength: { high: [{ text: "味がしっかりしてて満足" }, { text: "ソースの効かせ方がうまい", when: hasSauce }],
                low:  [{ text: "ちょっと味が薄いかも" }, { text: "味が濃すぎて後半きつい" }] },
    volume:   { high: [{ text: "食べごたえがすごい" }, { text: "これ1個でお腹いっぱい" }],
                low:  [{ text: "もう少しボリュームがほしい" }, { text: "軽すぎて物足りない" }] },
    color:    { high: [{ text: "見た目がカラフルで食欲そそる" }, { text: "写真に撮りたくなる見た目" }],
                low:  [{ text: "見た目がちょっと地味かも" }, { text: "色が少なくてさみしい" }] },
    value:    { high: [{ text: "この味でこの値段はお得" }, { text: "また買いたくなる値段" }],
                low:  [{ text: "値段のわりに物足りない" }, { text: "もう少し安いとうれしい" }] },
    edge:     { high: [{ text: "ここまで振り切った味は他にない" }, { text: "好きな人にはたまらない一品" }] },
    cooking:  { low:  [{ text: "焼き加減がもう一歩かも" }, { text: "揚げ物は揚げたてがよかった", when: hasFried }] }
  };
  var LOW_VOICE_RATIO = 0.7; // 達成率（得点÷配点）がこれ未満の時だけ「低」コメントを出す

  // 演出の速さ（ミリ秒）
  var STEP_MS = 230;  // 1つ上がる間隔
  var TAME_MS = 1100; // 最終評価の手前で止まる「ため」

  var el = {
    notFound: document.getElementById("notFound"),
    content: document.getElementById("content"),
    name: document.getElementById("burgerName"),
    summary: document.getElementById("burgerSummary"),
    stack: document.getElementById("stack"),
    sideChip: document.getElementById("sideChip"),
    ratingPanel: document.getElementById("ratingPanel"),
    caption: document.getElementById("ratingCaption"),
    number: document.getElementById("ratingNumber"),
    gauge: document.getElementById("ratingGauge"),
    total: document.getElementById("ratingTotal"),
    skipBtn: document.getElementById("skipBtn"),
    details: document.getElementById("details"),
    discoveries: document.getElementById("discoveries"),
    breakdown: document.getElementById("breakdown"),
    bonusNote: document.getElementById("bonusNote"),
    voices: document.getElementById("voices"),
    sumCost: document.getElementById("sumCost"),
    sumPrice: document.getElementById("sumPrice"),
    sumProfit: document.getElementById("sumProfit")
  };

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fmtPts(n) { return (Math.round(n * 10) / 10).toString(); }

  // 客の声を選ぶ（比べるのは 得点÷配点。同じ割合なら上の項目を優先）
  // - 1件目：一番高い項目の「高」
  // - 2件目：一番低い項目の「低」。ただし達成率7割未満の項目がある時だけ
  // - 3件目：2番目に高い項目の「高」
  //   （7割未満の項目が無い時は「低」を出さず、「高」を2件）
  // 案が無い組み合わせ（尖り・低／調理の適合・高）は次の項目に回す。
  function chooseVoices(scores, burger) {
    var list = SC.ITEMS.map(function (it, idx) {
      return { key: it.key, idx: idx, ratio: scores[it.key] / SC.WEIGHTS[it.key] };
    });
    var highOrder = list.slice().sort(function (a, b) { return b.ratio - a.ratio || a.idx - b.idx; })
      .filter(function (x) { return VOICES[x.key].high; });
    var lowOrder = list.slice().sort(function (a, b) { return a.ratio - b.ratio || a.idx - b.idx; })
      .filter(function (x) { return VOICES[x.key].low && x.ratio < LOW_VOICE_RATIO; });

    var used = {};
    var out = [];
    function take(order, kind) {
      for (var i = 0; i < order.length; i++) {
        if (used[order[i].key]) continue;
        var options = VOICES[order[i].key][kind].filter(function (v) { return !v.when || v.when(burger); });
        if (!options.length) continue;
        used[order[i].key] = true;
        out.push({ key: order[i].key, kind: kind, text: pick(options).text });
        return;
      }
    }
    take(highOrder, "high");
    if (lowOrder.length) take(lowOrder, "low");
    take(highOrder, "high");
    return out;
  }

  // ---- 表示 ----
  function buildGauge() {
    el.gauge.textContent = "";
    for (var i = 1; i <= 10; i++) {
      var seg = document.createElement("span");
      seg.className = "gauge-seg";
      el.gauge.appendChild(seg);
    }
  }
  function setRating(n) {
    el.number.textContent = String(n);
    var segs = el.gauge.children;
    for (var i = 0; i < segs.length; i++) segs[i].classList.toggle("is-on", i < n);
  }

  function renderBreakdown(ev) {
    el.breakdown.textContent = "";
    SC.ITEMS.forEach(function (it) {
      var max = SC.WEIGHTS[it.key];
      var pts = ev.scores[it.key];
      var row = document.createElement("div");
      row.className = "bd-row";

      var label = document.createElement("div");
      label.className = "bd-label";
      label.textContent = it.label;
      if (it.key === "edge" && ev.concept) {
        var tag = document.createElement("span");
        tag.className = "bd-concept";
        tag.textContent = ev.concept.name;
        label.appendChild(tag);
      }

      var bar = document.createElement("div");
      bar.className = "bd-bar";
      var fill = document.createElement("span");
      fill.className = "bd-fill";
      fill.style.width = "0%";
      bar.appendChild(fill);

      var val = document.createElement("div");
      val.className = "bd-value";
      val.textContent = fmtPts(pts) + " / " + max;

      row.appendChild(label);
      row.appendChild(bar);
      row.appendChild(val);
      el.breakdown.appendChild(row);

      // 少し遅らせて棒を伸ばす
      window.setTimeout(function () {
        fill.style.width = Math.max(0, Math.min(100, pts / max * 100)) + "%";
      }, 60);
    });

    if (ev.bonus > 0) {
      el.bonusNote.hidden = false;
      el.bonusNote.textContent = "黄金コンビ ボーナス：+" + ev.bonus + "点（発見済みコンビ " + (ev.bonus / SC.COMBO_BONUS_POINTS) + "組）";
    }
  }

  function renderDiscoveries(burger) {
    el.discoveries.textContent = "";
    burger.discoveredCombos.forEach(function (id) {
      var combo = SC.getCombo(id);
      if (!combo) return;
      var box = document.createElement("section");
      box.className = "panel discovery";
      var big = document.createElement("p");
      big.className = "discovery-title";
      big.textContent = "黄金コンビ 発見！";
      var nm = document.createElement("p");
      nm.className = "discovery-name";
      nm.textContent = "「" + combo.name + "」";
      var money = document.createElement("p");
      money.className = "discovery-money";
      money.textContent = "ボーナス資金 +" + yen(SC.COMBO_DISCOVERY_MONEY) + "（図鑑に登録しました）";
      box.appendChild(big);
      box.appendChild(nm);
      box.appendChild(money);
      el.discoveries.appendChild(box);
    });
  }

  // お題の達成（評価が終わった時に判定済み。報酬は保存時に資金へ加えてある）
  function renderAchieved(burger) {
    (burger.achievedRequests || []).forEach(function (a) {
      var box = document.createElement("section");
      box.className = "panel discovery request-done";
      var big = document.createElement("p");
      big.className = "discovery-title";
      big.textContent = "お題 達成！";
      var nm = document.createElement("p");
      nm.className = "discovery-name";
      nm.textContent = a.text;
      var money = document.createElement("p");
      money.className = "discovery-money";
      money.textContent = "報酬 +" + yen(a.reward) +
        (a.baseReward && a.reward !== a.baseReward ? "（交渉人の効果で" + yen(a.baseReward) + "→" + yen(a.reward) + "）" : "") +
        "。新しいお題と入れ替わりました";
      box.appendChild(big);
      box.appendChild(nm);
      box.appendChild(money);
      el.discoveries.appendChild(box);
    });
  }

  function renderVoices(scores, burger) {
    el.voices.textContent = "";
    chooseVoices(scores, burger).forEach(function (v) {
      var li = document.createElement("li");
      li.className = "voice voice-" + v.kind;
      li.textContent = "「" + v.text + "」";
      el.voices.appendChild(li);
    });
  }

  function renderPrice(burger) {
    el.sumCost.textContent = yen(burger.totalCost);
    el.sumPrice.textContent = yen(burger.price);
    var profit = burger.price - burger.totalCost;
    el.sumProfit.textContent = (profit < 0 ? "−" : "") + yen(Math.abs(profit));
    el.sumProfit.className = profit < 0 ? "is-minus" : "";
  }

  // ---- 演出 ----
  function playRating(burger) {
    var ev = burger.evaluation;
    var final = ev.rating;
    var timer = null;
    var done = false;
    var current = 1;
    var tamed = false;

    function finish() {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      el.ratingPanel.classList.remove("is-tame");
      el.ratingPanel.classList.add("is-final");
      el.caption.textContent = "評価";
      setRating(final);
      el.total.textContent = "合計 " + fmtPts(ev.total) + " 点 / 100";
      el.skipBtn.hidden = true;
      el.details.hidden = false;
      renderDiscoveries(burger);
      renderAchieved(burger);
      renderBreakdown(ev);
      renderVoices(ev.scores, burger);
      renderPrice(burger);
    }

    function step() {
      if (done) return;
      setRating(current);
      // 最終評価の1つ手前（最終が1なら1の時点）で「ため」
      var tameAt = Math.max(1, final - 1);
      if (!tamed && current === tameAt) {
        tamed = true;
        el.ratingPanel.classList.add("is-tame");
        el.caption.textContent = "評価は……！？";
        timer = window.setTimeout(function () { current = final; step(); }, TAME_MS);
        return;
      }
      if (current >= final) { finish(); return; }
      current += 1;
      timer = window.setTimeout(step, STEP_MS);
    }

    el.skipBtn.addEventListener("click", finish);
    el.ratingPanel.addEventListener("click", function (e) { if (e.target !== el.skipBtn) finish(); });

    buildGauge();
    timer = window.setTimeout(step, 400);
  }

  function showUnrated(burger) {
    el.caption.textContent = "評価";
    el.number.textContent = "未評価";
    el.number.classList.add("is-unrated");
    el.skipBtn.hidden = true;
    el.details.hidden = false;
    renderPrice(burger);
  }

  // ---- 開始 ----
  var params = new URLSearchParams(window.location.search);
  var state = S.load();
  var burger = S.findBurger(state, params.get("id") || "");
  if (!burger) {
    el.notFound.hidden = false;
    return;
  }
  el.content.hidden = false;
  el.name.textContent = burger.name;
  el.summary.textContent = V.summary(burger); // 具材の概要（料理名）
  V.renderStack(el.stack, { bunId: burger.bunId, bunMethod: burger.bunMethod, layers: burger.layers, numbered: false });
  V.fitStack(el.stack);
  var side = burger.sideId ? D.getSideById(burger.sideId) : null;
  el.sideChip.hidden = !side;
  el.sideChip.textContent = side ? "＋" + side.name : "";

  if (burger.evaluation) playRating(burger);
  else showUnrated(burger);
})();
