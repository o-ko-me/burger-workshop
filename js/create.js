// バーガー作成画面
(function () {
  "use strict";

  var D = window.BurgerData;
  var S = window.BurgerSave;

  // 作成中のバーガー
  var bunId = null;   // 選んだバンズのID
  var layers = [];    // 積んだ段のID（下から順）

  var el = {
    totalCost: document.getElementById("totalCost"),
    layerCount: document.getElementById("layerCount"),
    stack: document.getElementById("stack"),
    stageHint: document.getElementById("stageHint"),
    undoBtn: document.getElementById("undoBtn"),
    resetBtn: document.getElementById("resetBtn"),
    bunList: document.getElementById("bunList"),
    layerLists: document.getElementById("layerLists"),
    layerNote: document.getElementById("layerNote"),
    nameInput: document.getElementById("burgerName"),
    finishNote: document.getElementById("finishNote"),
    finishBtn: document.getElementById("finishBtn")
  };

  var bunButtons = [];
  var layerButtons = [];

  function yen(n) {
    return n.toLocaleString("ja-JP") + "円";
  }

  // 背景色に対して読みやすい文字色を返す
  function textColorFor(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    if (!m) return "#fff";
    var r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.6 ? "#3a2414" : "#fffaf0";
  }

  function calcTotalCost() {
    var total = 0;
    var bun = bunId ? D.getById(bunId) : null;
    if (bun) total += bun.cost;
    layers.forEach(function (id) {
      var ing = D.getById(id);
      if (ing) total += ing.cost;
    });
    return total;
  }

  // 食材ボタンを1つ作る（名前・原価・一言説明）
  function makeIngButton(ing, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ing-btn";
    btn.dataset.id = ing.id;

    var swatch = document.createElement("span");
    swatch.className = "ing-swatch ing-swatch-" + ing.category;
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

    var desc = document.createElement("span");
    desc.className = "ing-desc";
    desc.textContent = ing.desc;

    body.appendChild(name);
    body.appendChild(cost);
    body.appendChild(desc);
    btn.appendChild(swatch);
    btn.appendChild(body);
    btn.addEventListener("click", function () { onClick(ing); });
    return btn;
  }

  function buildLists() {
    D.getByCategory("bun").forEach(function (ing) {
      var btn = makeIngButton(ing, selectBun);
      bunButtons.push(btn);
      el.bunList.appendChild(btn);
    });

    D.CATEGORIES.forEach(function (cat) {
      if (cat.id === "bun") return;
      var h = document.createElement("h3");
      h.className = "cat-title";
      h.textContent = cat.label;
      var grid = document.createElement("div");
      grid.className = "ing-grid";
      D.getByCategory(cat.id).forEach(function (ing) {
        var btn = makeIngButton(ing, addLayer);
        layerButtons.push(btn);
        grid.appendChild(btn);
      });
      el.layerLists.appendChild(h);
      el.layerLists.appendChild(grid);
    });
  }

  // ---- 操作 ----
  function selectBun(ing) {
    // 具材は残したまま、バンズだけ差し替える
    bunId = ing.id;
    render();
  }

  function addLayer(ing) {
    if (!bunId) return;
    if (layers.length >= D.MAX_LAYERS) return;
    layers.push(ing.id);
    render();
  }

  function undo() {
    if (layers.length === 0) return;
    layers.pop();
    render();
  }

  function resetAll() {
    if (!bunId && layers.length === 0) return;
    if (!window.confirm("バンズも具材も全て取り消して、最初からやり直しますか？")) return;
    bunId = null;
    layers = [];
    render();
  }

  function finish() {
    var name = el.nameInput.value.trim();
    if (!canFinish()) { render(); return; }
    var state = S.load();
    var ok = S.addBurger({
      name: name,
      bunId: bunId,
      layerIds: layers.slice(),
      totalCost: calcTotalCost(),
      week: state.week
    });
    if (!ok) {
      window.alert("保存できませんでした。ブラウザの設定（プライベートモード等）を確認してください。");
      return;
    }
    window.location.href = "index.html";
  }

  function canFinish() {
    return !!bunId && layers.length >= 1 && el.nameInput.value.trim() !== "";
  }

  // ---- 表示 ----
  function makeBunEl(bun, isTop) {
    var div = document.createElement("div");
    div.className = "layer bun " + (isTop ? "bun-top" : "bun-bottom") + (bun.id === "bun_sesame" ? " bun-seeds" : "");
    div.style.setProperty("--c", bun.color);
    var label = document.createElement("span");
    label.className = "layer-label";
    label.style.color = textColorFor(bun.color);
    label.textContent = bun.name;
    if (isTop) div.appendChild(label); // 名前は上のバンズにだけ表示
    return div;
  }

  function renderStack() {
    el.stack.textContent = "";
    var bun = bunId ? D.getById(bunId) : null;
    if (!bun) {
      var empty = document.createElement("div");
      empty.className = "stack-empty";
      empty.textContent = "お皿の上はまだ空っぽです";
      el.stack.appendChild(empty);
      return;
    }

    // 上から順にDOMへ並べる（上のバンズ → 最後に積んだ段 … 最初に積んだ段 → 下のバンズ）
    el.stack.appendChild(makeBunEl(bun, true));
    for (var i = layers.length - 1; i >= 0; i--) {
      var ing = D.getById(layers[i]);
      if (!ing) continue;
      var div = document.createElement("div");
      div.className = "layer layer-" + ing.category + " ing-" + ing.id;
      div.style.setProperty("--c", ing.color);
      var label = document.createElement("span");
      label.className = "layer-label";
      label.style.color = textColorFor(ing.color);
      label.textContent = (i + 1) + "段目　" + ing.name;
      div.appendChild(label);
      el.stack.appendChild(div);
    }
    el.stack.appendChild(makeBunEl(bun, false));
  }

  // バーガーが常に枠内に全部見えるよう、高すぎる時だけ縮小する
  function fitStack() {
    var stage = el.stack.parentNode;
    var cs = window.getComputedStyle(stage);
    var avail = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var h = el.stack.offsetHeight;
    var scale = h > avail && h > 0 ? avail / h : 1;
    el.stack.style.transform = scale < 1 ? "scale(" + scale.toFixed(3) + ")" : "";
  }

  function render() {
    var full = layers.length >= D.MAX_LAYERS;

    el.totalCost.textContent = yen(calcTotalCost());
    el.layerCount.textContent = layers.length + " / " + D.MAX_LAYERS;
    el.layerCount.classList.toggle("is-full", full);

    renderStack();
    fitStack();

    bunButtons.forEach(function (btn) {
      var sel = btn.dataset.id === bunId;
      btn.classList.toggle("is-selected", sel);
      btn.setAttribute("aria-pressed", sel ? "true" : "false");
    });
    layerButtons.forEach(function (btn) {
      btn.disabled = !bunId || full;
    });

    if (!bunId) {
      el.layerNote.textContent = "バンズを選ぶと具材を積めるようになります";
      el.stageHint.textContent = "まずはバンズを選んでください";
    } else if (full) {
      el.layerNote.textContent = "上限の " + D.MAX_LAYERS + " 段に達しました（「1段戻す」で減らせます）";
      el.stageHint.textContent = "上限まで積みました";
    } else {
      el.layerNote.textContent = "タップで1段ずつ積みます。あと " + (D.MAX_LAYERS - layers.length) + " 段積めます（同じ食材も重ねられます）";
      el.stageHint.textContent = layers.length === 0 ? "具材・ソースをタップして積みましょう" : "";
    }

    el.undoBtn.disabled = layers.length === 0;
    el.resetBtn.disabled = !bunId && layers.length === 0;

    var missing = [];
    if (!bunId) missing.push("バンズ");
    if (layers.length === 0) missing.push("具材かソース1段以上");
    if (el.nameInput.value.trim() === "") missing.push("名前");
    el.finishNote.textContent = missing.length ? "完成には " + missing.join("・") + " が必要です" : "準備OK！「完成」で保存してホームに戻ります";
    el.finishBtn.disabled = !canFinish();
  }

  buildLists();
  el.undoBtn.addEventListener("click", undo);
  el.resetBtn.addEventListener("click", resetAll);
  el.finishBtn.addEventListener("click", finish);
  el.nameInput.addEventListener("input", render);
  window.addEventListener("resize", fitStack);
  render();
})();
