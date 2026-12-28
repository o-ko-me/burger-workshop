// 図鑑・食材解放画面
(function () {
  "use strict";

  var D = window.BurgerData;
  var S = window.BurgerSave;
  var SC = window.BurgerScoring;
  var V = window.BurgerView;
  var yen = V.yen;

  function $(id) { return document.getElementById(id); }

  function swatch(color, cls) {
    var s = document.createElement("span");
    s.className = "ing-swatch " + (cls || "");
    s.style.setProperty("--c", color);
    s.setAttribute("aria-hidden", "true");
    return s;
  }

  function render() {
    var state = S.load();
    var debt = S.isDebt(state);
    var isUnlocked = function (id) { return state.unlocked.indexOf(id) >= 0; };
    // 伊藤ユキ（食材ハンター）雇用中は解放・厨房拡張の価格が割引
    var hunter = D.staffWith(state.staff, "unlockRate");
    var price = function (base) { return D.unlockPrice(base, state.staff); };
    function priceButton(btn, base, verb) {
      btn.textContent = yen(price(base)) + "で" + verb;
    }
    function oldPrice(parent, base) {
      if (!hunter) return;
      var o = document.createElement("span");
      o.className = "price-old";
      o.textContent = "通常 " + yen(base);
      parent.appendChild(o);
    }
    function discountNote(parent) {
      if (!hunter) return;
      var n = document.createElement("p");
      n.className = "discount-note";
      n.textContent = hunter.role + "（" + hunter.name + "）の効果で25%引き（100円単位で切り捨て）";
      parent.appendChild(n);
    }

    $("money").textContent = yen(state.money);
    $("money").classList.toggle("is-debt", debt);
    $("debtNote").hidden = !debt;

    // 厨房拡張
    var kb = $("kitchen");
    kb.textContent = "";
    var now = document.createElement("p");
    now.className = "kitchen-now";
    now.textContent = "いまの段数上限：最大" + state.maxLayers + "段";
    kb.appendChild(now);
    discountNote(kb);
    var up = D.nextKitchenUpgrade(state.maxLayers);
    if (!up) {
      var maxed = document.createElement("span");
      maxed.className = "mb-on";
      maxed.textContent = "今回はこれ以上拡張できません（最大" + D.LAYERS_CAP + "段）";
      kb.appendChild(maxed);
    } else {
      var row = document.createElement("div");
      row.className = "unlock kitchen-row";
      var kbody = document.createElement("div");
      kbody.className = "unlock-body";
      var kname = document.createElement("span");
      kname.className = "ing-name";
      kname.textContent = up.from + "段 → " + up.to + "段";
      kbody.appendChild(kname);
      var kact = document.createElement("div");
      kact.className = "unlock-act";
      var kbtn = document.createElement("button");
      kbtn.type = "button";
      kbtn.className = "btn btn-primary";
      priceButton(kbtn, up.cost, "拡張");
      var kshort = state.money < price(up.cost);
      kbtn.disabled = debt || kshort;
      kact.appendChild(kbtn);
      oldPrice(kact, up.cost);
      if (debt || kshort) {
        var kwhy = document.createElement("span");
        kwhy.className = "unlock-why";
        kwhy.textContent = debt ? "借金中" : "資金が足りない";
        kact.appendChild(kwhy);
      }
      kbtn.addEventListener("click", function () {
        if (!window.confirm("厨房を " + up.to + "段まで拡張しますか？（" + yen(price(up.cost)) + "）")) return;
        var res = S.buyKitchen();
        if (!res.ok) window.alert(res.reason);
        render();
      });
      row.appendChild(kbody);
      row.appendChild(kact);
      kb.appendChild(row);
    }

    // 解放できる食材
    var ul = $("unlockList");
    ul.textContent = "";
    var unote = document.getElementById("unlockDiscount");
    unote.textContent = "";
    discountNote(unote);
    D.getUnlockable().forEach(function (ing) {
      var li = document.createElement("li");
      li.className = "unlock";
      var isSide = !!D.getSideById(ing.id);
      li.appendChild(swatch(ing.color, "ing-swatch-" + (isSide ? "side" : ing.category)));
      var body = document.createElement("div");
      body.className = "unlock-body";
      var name = document.createElement("span");
      name.className = "ing-name";
      name.textContent = ing.name + (isSide ? "（サイド）" : "");
      var desc = document.createElement("span");
      desc.className = "ing-desc";
      var cat = D.CATEGORIES.filter(function (c) { return c.id === ing.category; })[0];
      var cooks = (ing.methods || []).map(function (m) {
        var dish = D.dishName(ing, m);
        return D.getMethod(m).label + (dish !== ing.name ? "→" + dish : "");
      }).join("／");
      desc.textContent = (cat ? cat.label + "／" : "") + "原価 " + yen(ing.cost) + (ing.category !== "bun" && cooks ? "／" + cooks : "");
      body.appendChild(name);
      body.appendChild(desc);
      li.appendChild(body);

      var act = document.createElement("div");
      act.className = "unlock-act";
      if (isUnlocked(ing.id)) {
        var done = document.createElement("span");
        done.className = "mb-on";
        done.textContent = "解放済み";
        act.appendChild(done);
      } else {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-primary";
        priceButton(btn, ing.unlockCost, "解放");
        var short = state.money < price(ing.unlockCost);
        btn.disabled = debt || short;
        act.appendChild(btn);
        oldPrice(act, ing.unlockCost);
        if (debt || short) {
          var why = document.createElement("span");
          why.className = "unlock-why";
          why.textContent = debt ? "借金中" : "資金が足りない";
          act.appendChild(why);
        }
        btn.addEventListener("click", function () {
          if (!window.confirm(ing.name + "を " + yen(price(ing.unlockCost)) + " で解放しますか？")) return;
          var res = S.unlock(ing.id);
          if (!res.ok) window.alert(res.reason);
          render();
        });
      }
      li.appendChild(act);
      ul.appendChild(li);
    });

    // 黄金コンビ
    var cl = $("comboList");
    cl.textContent = "";
    $("comboCount").textContent = state.discoveredCombos.length + " / " + SC.COMBOS.length;
    SC.COMBOS.forEach(function (c, i) {
      var li = document.createElement("li");
      var found = state.discoveredCombos.indexOf(c.id) >= 0;
      li.className = "combo" + (found ? " is-found" : "");
      var num = document.createElement("span");
      num.className = "combo-num";
      num.textContent = String(i + 1);
      var name = document.createElement("span");
      name.className = "combo-name";
      name.textContent = found ? c.name : "？？？（未発見）";
      li.appendChild(num);
      li.appendChild(name);
      cl.appendChild(li);
    });

    // 食材（解放済み／未解放）
    var il = $("ingList");
    il.textContent = "";
    var total = D.INGREDIENTS.length + D.SIDES.length;
    var opened = D.INGREDIENTS.concat(D.SIDES).filter(function (i) { return isUnlocked(i.id); }).length;
    $("ingCount").textContent = opened + " / " + total;
    D.CATEGORIES.concat([{ id: "side", label: "サイド" }]).forEach(function (cat) {
      var items = cat.id === "side" ? D.SIDES : D.getByCategory(cat.id);
      var h = document.createElement("h3");
      h.className = "cat-title";
      h.textContent = cat.label;
      var grid = document.createElement("ul");
      grid.className = "ing-chips";
      items.forEach(function (ing) {
        var li = document.createElement("li");
        var open = isUnlocked(ing.id);
        li.className = "ing-chip" + (open ? "" : " is-locked");
        li.appendChild(swatch(open ? ing.color : "#cfc3b4", "ing-swatch-" + (cat.id === "side" ? "side" : ing.category)));
        var t = document.createElement("span");
        t.textContent = open ? ing.name : ing.name + "（未解放）";
        li.appendChild(t);
        grid.appendChild(li);
      });
      il.appendChild(h);
      il.appendChild(grid);
    });
  }

  render();
})();
