// バーガー作成画面
(function () {
  "use strict";

  var D = window.BurgerData;
  var S = window.BurgerSave;
  var SC = window.BurgerScoring;
  var V = window.BurgerView;
  var yen = V.yen;

  var PRICE_MIN = 1;
  var PRICE_MAX = 99999;

  var state = S.load();
  var unlocked = state.unlocked;
  var maxLayers = state.maxLayers; // 段数上限（セーブの値。厨房拡張で増える）
  function isUnlocked(id) { return unlocked.indexOf(id) >= 0; }

  // 作成中のバーガー
  var bunId = null;        // 選んだバンズのID
  var bunMethod = "raw";   // バンズの調理法
  var layers = [];         // 積んだ段（下から順）{ id, method }
  var sideId = null;       // サイド（なしは null）
  var nameEdited = false;  // 名前を自分で書き換えたら自動提案で上書きしない
  var priceEdited = false; // 価格を自分で書き換えたら自動で上書きしない
  var lastStackSig = null;

  var el = {
    totalCost: document.getElementById("totalCost"),
    layerCount: document.getElementById("layerCount"),
    maxLabel: document.getElementById("maxLayersLabel"),
    stack: document.getElementById("stack"),
    stageHint: document.getElementById("stageHint"),
    sideChip: document.getElementById("sideChip"),
    undoBtn: document.getElementById("undoBtn"),
    resetBtn: document.getElementById("resetBtn"),
    bunList: document.getElementById("bunList"),
    layerLists: document.getElementById("layerLists"),
    layerNote: document.getElementById("layerNote"),
    sideList: document.getElementById("sideList"),
    nameInput: document.getElementById("burgerName"),
    priceInput: document.getElementById("burgerPrice"),
    sumCost: document.getElementById("sumCost"),
    sumPrice: document.getElementById("sumPrice"),
    sumProfit: document.getElementById("sumProfit"),
    priceWarning: document.getElementById("priceWarning"),
    finishNote: document.getElementById("finishNote"),
    finishBtn: document.getElementById("finishBtn"),
    sheet: document.getElementById("methodSheet"),
    sheetTitle: document.getElementById("methodTitle"),
    methodList: document.getElementById("methodList"),
    methodCancel: document.getElementById("methodCancel")
  };

  var bunButtons = [];
  var layerButtons = [];
  var sideButtons = [];

  function currentBurger() {
    return { bunId: bunId, bunMethod: bunMethod, layers: layers, sideId: sideId };
  }
  function calcTotalCost() {
    return SC.totalCost(currentBurger());
  }

  // 食材ボタンを1つ作る（名前・原価・調理法と料理名）
  function makeIngButton(ing, swatchClass, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ing-btn";
    btn.dataset.id = ing.id;

    var swatch = document.createElement("span");
    swatch.className = "ing-swatch " + swatchClass;
    swatch.style.setProperty("--c", ing.color);
    swatch.setAttribute("aria-hidden", "true");

    var body = document.createElement("span");
    body.className = "ing-body";

    var name = document.createElement("span");
    name.className = "ing-name";
    name.textContent = ing.name;

    var cost = document.createElement("span");
    cost.className = "ing-cost";
    cost.textContent = yen(ing.cost);

    body.appendChild(name);
    body.appendChild(cost);

    // 調理法と料理名（バンズは調理なしなので出さない）。2つ以上なら積む時に選ぶ
    if (ing.methods && ing.category !== "bun") {
      var cook = document.createElement("span");
      cook.className = "ing-cook";
      cook.textContent = ing.methods.map(function (m) {
        var dish = D.dishName(ing, m);
        return D.getMethod(m).label + (dish !== ing.name ? "→" + dish : "");
      }).join("／");
      body.appendChild(cook);
    }

    btn.appendChild(swatch);
    btn.appendChild(body);
    btn.addEventListener("click", function () { onClick(ing); });
    return btn;
  }

  function buildLists() {
    D.getByCategory("bun").forEach(function (ing) {
      if (!isUnlocked(ing.id)) return;
      var btn = makeIngButton(ing, "ing-swatch-bun", onBunTap);
      bunButtons.push(btn);
      el.bunList.appendChild(btn);
    });

    D.CATEGORIES.forEach(function (cat) {
      if (cat.id === "bun") return;
      var list = D.getByCategory(cat.id).filter(function (ing) { return isUnlocked(ing.id); });
      if (!list.length) return;
      var h = document.createElement("h3");
      h.className = "cat-title";
      h.textContent = cat.label;
      var grid = document.createElement("div");
      grid.className = "ing-grid";
      list.forEach(function (ing) {
        var btn = makeIngButton(ing, "ing-swatch-" + ing.category, onLayerTap);
        layerButtons.push(btn);
        grid.appendChild(btn);
      });
      el.layerLists.appendChild(h);
      el.layerLists.appendChild(grid);
    });

    D.SIDES.forEach(function (side) {
      if (!isUnlocked(side.id)) return;
      var btn = makeIngButton(side, "ing-swatch-side", toggleSide);
      var vol = document.createElement("span");
      vol.className = "ing-cook";
      vol.textContent = "ボリューム+" + side.volume + "・" + side.kcal + "kcal";
      btn.querySelector(".ing-body").appendChild(vol);
      sideButtons.push(btn);
      el.sideList.appendChild(btn);
    });
  }

  // ---- 調理法の選択 ----
  var STAT_LABELS = { rich: "濃さ", fat: "脂", fresh: "さっぱり", spicy: "辛さ", sweet: "甘さ", sour: "酸味", volume: "ボリューム", kcal: "カロリー" };
  function effectText(methodId) {
    var eff = SC.COOKING_EFFECTS[methodId] || {};
    var parts = Object.keys(eff).map(function (k) {
      return STAT_LABELS[k] + (eff[k] > 0 ? "+" : "−") + Math.abs(eff[k]);
    });
    if (methodId === "simmer") parts.push("味のまとまり+" + SC.HARMONY.simmerBonus);
    return parts.length ? parts.join("・") : "変化なし";
  }

  var pendingPick = null;
  var lastFocus = null;

  function chooseMethod(ing, onPick) {
    if (!ing.methods || ing.methods.length < 2) {
      onPick(ing.methods && ing.methods[0] ? ing.methods[0] : "raw");
      return;
    }
    pendingPick = onPick;
    lastFocus = document.activeElement;
    el.sheetTitle.textContent = ing.name + "の調理法を選ぶ";
    el.methodList.textContent = "";
    ing.methods.forEach(function (mid) {
      var m = D.getMethod(mid);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "method-btn";
      var name = document.createElement("span");
      name.className = "method-name";
      var dish = D.dishName(ing, mid);
      name.textContent = m.label + (dish !== ing.name ? "　→　" + dish : "");
      if (mid === ing.recommended) {
        var rec = document.createElement("span");
        rec.className = "method-rec";
        rec.textContent = "おすすめ";
        name.appendChild(rec);
      }
      var eff = document.createElement("span");
      eff.className = "method-effect";
      eff.textContent = effectText(mid);
      btn.appendChild(name);
      btn.appendChild(eff);
      btn.addEventListener("click", function () {
        var cb = pendingPick;
        closeSheet();
        if (cb) cb(mid);
      });
      el.methodList.appendChild(btn);
    });
    el.sheet.hidden = false;
    var first = el.methodList.querySelector("button");
    if (first) first.focus();
  }

  function closeSheet() {
    pendingPick = null;
    el.sheet.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---- 操作 ----
  function onBunTap(ing) {
    chooseMethod(ing, function (method) {
      // 具材は残したまま、バンズだけ差し替える
      bunId = ing.id;
      bunMethod = method;
      render();
    });
  }

  function onLayerTap(ing) {
    if (!bunId || layers.length >= maxLayers) return;
    chooseMethod(ing, function (method) {
      if (!bunId || layers.length >= maxLayers) return;
      layers.push({ id: ing.id, method: method });
      render();
    });
  }

  function toggleSide(side) {
    sideId = sideId === side.id ? null : side.id; // もう一度タップで「なし」に戻す
    render();
  }

  function undo() {
    if (layers.length === 0) return;
    layers.pop();
    render();
  }

  function resetAll() {
    if (!bunId && layers.length === 0 && !sideId) return;
    if (!window.confirm("バンズも具材もサイドも全て取り消して、最初からやり直しますか？")) return;
    bunId = null;
    bunMethod = "raw";
    layers = [];
    sideId = null;
    render();
  }

  // ---- 価格 ----
  function readPrice() {
    var raw = el.priceInput.value.trim();
    if (!/^\d+$/.test(raw)) return null;
    var n = parseInt(raw, 10);
    if (n < PRICE_MIN || n > PRICE_MAX) return null;
    return n;
  }

  function finish() {
    if (!canFinish()) { render(); return; }
    var saved = S.addBurger({
      name: el.nameInput.value.trim(),
      bunId: bunId,
      bunMethod: bunMethod,
      layers: layers.map(function (l) { return { id: l.id, method: l.method }; }),
      sideId: sideId,
      price: readPrice(),
      totalCost: calcTotalCost()
    });
    if (!saved) {
      window.alert("保存できませんでした。ブラウザの設定（プライベートモード等）を確認してください。");
      return;
    }
    window.location.href = "evaluate.html?id=" + encodeURIComponent(saved.id);
  }

  function canFinish() {
    return !!bunId && layers.length >= 1 && el.nameInput.value.trim() !== "" && readPrice() !== null;
  }

  // ---- 表示 ----
  function render() {
    var full = layers.length >= maxLayers;
    var cost = calcTotalCost();

    el.totalCost.textContent = yen(cost);
    el.layerCount.textContent = layers.length + " / " + maxLayers;
    el.maxLabel.textContent = "段数（最大" + maxLayers + "段）";
    el.layerCount.classList.toggle("is-full", full);

    // 積み上げが変わった時だけ描き直す（名前・価格の入力のたびに落下演出が出ないように）
    var sig = JSON.stringify([bunId, bunMethod, layers]);
    if (sig !== lastStackSig) {
      lastStackSig = sig;
      V.renderStack(el.stack, { bunId: bunId, bunMethod: bunMethod, layers: layers });
      V.fitStack(el.stack);
    }

    var side = sideId ? D.getSideById(sideId) : null;
    el.sideChip.hidden = !side;
    el.sideChip.textContent = side ? "＋" + side.name : "";

    bunButtons.forEach(function (btn) {
      var sel = btn.dataset.id === bunId;
      btn.classList.toggle("is-selected", sel);
      btn.setAttribute("aria-pressed", sel ? "true" : "false");
    });
    layerButtons.forEach(function (btn) {
      btn.disabled = !bunId || full;
    });
    sideButtons.forEach(function (btn) {
      var sel = btn.dataset.id === sideId;
      btn.classList.toggle("is-selected", sel);
      btn.setAttribute("aria-pressed", sel ? "true" : "false");
    });

    if (!bunId) {
      el.layerNote.textContent = "バンズを選ぶと具材を積めるようになります";
      el.stageHint.textContent = "まずはバンズを選んでください";
    } else if (full) {
      el.layerNote.textContent = "上限の " + maxLayers + " 段に達しました（「1段戻す」で減らせます）";
      el.stageHint.textContent = "上限まで積みました";
    } else {
      el.layerNote.textContent = "タップで1段ずつ積みます。あと " + (maxLayers - layers.length) + " 段積めます（同じ食材も重ねられます）";
      el.stageHint.textContent = layers.length === 0 ? "具材・ソースをタップして積みましょう" : "";
    }

    el.undoBtn.disabled = layers.length === 0;
    el.resetBtn.disabled = !bunId && layers.length === 0 && !sideId;

    // 名前と価格の自動提案（自分で書き換えた後は上書きしない）
    if (!nameEdited) el.nameInput.value = SC.suggestName(layers);
    if (!priceEdited) el.priceInput.value = bunId ? String(SC.defaultPrice(cost)) : "";

    var price = readPrice();
    el.sumCost.textContent = yen(cost);
    el.sumPrice.textContent = price === null ? "-" : yen(price);
    if (price === null) {
      el.sumProfit.textContent = "-";
      el.sumProfit.className = "";
    } else {
      var profit = price - cost;
      el.sumProfit.textContent = (profit < 0 ? "−" : "") + yen(Math.abs(profit));
      el.sumProfit.className = profit < 0 ? "is-minus" : "";
    }
    if (bunId && price !== null && price < cost) {
      el.priceWarning.hidden = false;
      el.priceWarning.textContent = "原価割れです！ 1個売るごとに " + yen(cost - price) + " の赤字になります";
    } else {
      el.priceWarning.hidden = true;
      el.priceWarning.textContent = "";
    }

    var missing = [];
    if (!bunId) missing.push("バンズ");
    if (layers.length === 0) missing.push("具材かソース1段以上");
    if (el.nameInput.value.trim() === "") missing.push("名前");
    if (price === null) missing.push("価格（" + PRICE_MIN + "〜" + PRICE_MAX.toLocaleString("ja-JP") + "円の整数）");
    el.finishNote.textContent = missing.length ? "完成には " + missing.join("・") + " が必要です" : "準備OK！「完成」で評価発表へ進みます";
    el.finishBtn.disabled = !canFinish();
  }

  // 「改良する」から開いた時（create.html?remake=バーガーID）：元のバンズ・段・調理法・サイドを入れる。
  // 名前は自動提案で入れ直し、価格は元の価格を最初に入れておく。完成したら新しいバーガーとして保存する
  function loadRemake() {
    var id = new URLSearchParams(window.location.search).get("remake");
    if (!id) return;
    var src = S.findBurger(state, id);
    if (!src) return;
    function usable(ingId, method) {
      var ing = D.getById(ingId);
      return !!ing && isUnlocked(ingId) && ing.methods.indexOf(method) >= 0;
    }
    if (usable(src.bunId, src.bunMethod) && D.getById(src.bunId).category === "bun") {
      bunId = src.bunId;
      bunMethod = src.bunMethod;
    }
    layers = src.layers.filter(function (l) { return usable(l.id, l.method); })
      .slice(0, maxLayers).map(function (l) { return { id: l.id, method: l.method }; });
    sideId = src.sideId && D.getSideById(src.sideId) && isUnlocked(src.sideId) ? src.sideId : null;
    el.priceInput.value = String(src.price);
    priceEdited = true;
    var title = document.querySelector(".create-title");
    if (title) title.textContent = "バーガーを改良";
    var note = document.getElementById("remakeNote");
    if (note) {
      note.hidden = false;
      note.textContent = "「" + src.name + "」をもとに作り直します（元のバーガーはそのまま残ります）";
    }
  }

  buildLists();
  loadRemake();
  el.undoBtn.addEventListener("click", undo);
  el.resetBtn.addEventListener("click", resetAll);
  el.finishBtn.addEventListener("click", finish);
  el.nameInput.addEventListener("input", function () { nameEdited = true; render(); });
  el.priceInput.addEventListener("input", function () { priceEdited = true; render(); });
  el.methodCancel.addEventListener("click", closeSheet);
  el.sheet.addEventListener("click", function (e) { if (e.target === el.sheet) closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !el.sheet.hidden) closeSheet(); });
  window.addEventListener("resize", function () { V.fitStack(el.stack); });
  render();
})();
