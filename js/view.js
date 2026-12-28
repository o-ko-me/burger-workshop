// バーガーの積み上げ表示（作成画面と評価発表画面で共通）
(function () {
  "use strict";

  var D = window.BurgerData;

  // 背景色に対して読みやすい文字色を返す
  function textColorFor(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    if (!m) return "#fff";
    var r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.6 ? "#3a2414" : "#fffaf0";
  }

  // 調理法で見た目の色を少し変える（焼く＝少し濃く、揚げる＝きつね色に濃く、煮る・茹でる＝少し淡く、炒める＝やや濃く）
  var COOK_SHADE = { grill: -0.12, fry: -0.25, simmer: 0.1, boil: 0.08, stirfry: -0.08 };
  function shade(hex, amt) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    if (!m || !amt) return hex;
    var out = "#";
    for (var i = 1; i <= 3; i++) {
      var v = parseInt(m[i], 16);
      v = amt < 0 ? v * (1 + amt) : v + (255 - v) * amt;
      // 揚げ物はきつね色に寄せる（赤を少し残す）
      if (amt === COOK_SHADE.fry && i === 1) v = Math.min(255, v + 24);
      out += ("0" + Math.round(v).toString(16)).slice(-2);
    }
    return out;
  }
  function cookedColor(ing, method) {
    return shade(ing.color, COOK_SHADE[method] || 0);
  }

  // 段の表示名（料理名。例：牛ミンチを焼いたら「牛パティ」）
  function layerName(id, method) {
    return D.dishName(D.getById(id), method);
  }

  // 具材の概要（バンズ＋各段の料理名、サイド）
  function summary(b) {
    var parts = [layerName(b.bunId, b.bunMethod)].concat(b.layers.map(function (l) { return layerName(l.id, l.method); }));
    var side = b.sideId ? D.getSideById(b.sideId) : null;
    return parts.join("＋") + (side ? "（サイド：" + side.name + "）" : "");
  }

  function makeBunEl(bun, method, isTop) {
    var div = document.createElement("div");
    var color = cookedColor(bun, method);
    div.className = "layer bun " + (isTop ? "bun-top" : "bun-bottom") +
      (bun.id === "bun_sesame" ? " bun-seeds" : "") + " cook-" + method;
    div.style.setProperty("--c", color);
    if (isTop) { // 名前は上のバンズにだけ表示
      var label = document.createElement("span");
      label.className = "layer-label";
      label.style.color = textColorFor(color);
      label.textContent = bun.name;
      div.appendChild(label);
    }
    return div;
  }

  // container に積み上げを描く。opts = { bunId, bunMethod, layers: [{id, method}], numbered }
  function renderStack(container, opts) {
    container.textContent = "";
    var bun = opts.bunId ? D.getById(opts.bunId) : null;
    if (!bun) {
      var empty = document.createElement("div");
      empty.className = "stack-empty";
      empty.textContent = "お皿の上はまだ空っぽです";
      container.appendChild(empty);
      return;
    }
    var bunMethod = opts.bunMethod || "raw";
    var layers = opts.layers || [];

    // 上から順にDOMへ並べる（上のバンズ → 最後に積んだ段 … 最初に積んだ段 → 下のバンズ）
    container.appendChild(makeBunEl(bun, bunMethod, true));
    for (var i = layers.length - 1; i >= 0; i--) {
      var ing = D.getById(layers[i].id);
      if (!ing) continue;
      var method = layers[i].method || "raw";
      var color = cookedColor(ing, method);
      var div = document.createElement("div");
      div.className = "layer layer-" + ing.category + " ing-" + ing.id + " cook-" + method;
      div.style.setProperty("--c", color);
      var label = document.createElement("span");
      label.className = "layer-label";
      label.style.color = textColorFor(color);
      label.textContent = (opts.numbered === false ? "" : (i + 1) + "段目　") + D.dishName(ing, method);
      div.appendChild(label);
      container.appendChild(div);
    }
    container.appendChild(makeBunEl(bun, bunMethod, false));
  }

  // バーガーが常に枠内に全部見えるよう、高すぎる時だけ縮小する
  function fitStack(stack) {
    var stage = stack.parentNode;
    var cs = window.getComputedStyle(stage);
    var avail = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var h = stack.offsetHeight;
    var scale = h > avail && h > 0 ? avail / h : 1;
    stack.style.transform = scale < 1 ? "scale(" + scale.toFixed(3) + ")" : "";
  }

  function yen(n) {
    return n.toLocaleString("ja-JP") + "円";
  }

  window.BurgerView = {
    textColorFor: textColorFor,
    renderStack: renderStack,
    fitStack: fitStack,
    layerName: layerName,
    summary: summary,
    yen: yen
  };
})();
