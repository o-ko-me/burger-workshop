// 看板メニュー管理画面
(function () {
  "use strict";

  var S = window.BurgerSave;
  var V = window.BurgerView;
  var yen = V.yen;

  var el = {
    slots: document.getElementById("slots"),
    burgers: document.getElementById("burgers"),
    listNote: document.getElementById("listNote")
  };

  function info(b) {
    var p = document.createElement("span");
    p.className = "mb-info";
    p.textContent = (b.evaluation ? "評価 " + b.evaluation.rating : "未評価") +
      "／価格 " + yen(b.price) + "／合計原価 " + yen(b.totalCost);
    return p;
  }
  function nameEl(b) {
    var n = document.createElement("span");
    n.className = "mb-name";
    n.textContent = b.name;
    return n;
  }
  function button(label, cls, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn " + cls;
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    return btn;
  }

  // menu を変えて保存し、描き直す
  function apply(menu) {
    if (!S.setMenu(menu)) window.alert("看板メニューを保存できませんでした。");
    render();
  }

  function render() {
    var state = S.load();
    var menu = state.menu.slice();

    // 枠
    el.slots.textContent = "";
    for (var i = 0; i < S.MENU_SLOTS; i++) {
      var li = document.createElement("li");
      li.className = "slot";
      var num = document.createElement("span");
      num.className = "slot-num";
      num.textContent = "枠" + (i + 1);
      li.appendChild(num);
      var b = menu[i] ? S.findBurger(state, menu[i]) : null;
      var body = document.createElement("div");
      body.className = "slot-body";
      if (b) {
        body.appendChild(nameEl(b));
        body.appendChild(info(b));
        var ssm = document.createElement("span");
        ssm.className = "mb-summary";
        ssm.textContent = V.summary(b);
        body.appendChild(ssm);
        li.appendChild(body);
        (function (id) {
          li.appendChild(button("はずす", "btn-sub slot-btn", function () {
            apply(menu.filter(function (x) { return x !== id; }));
          }));
        })(b.id);
      } else {
        li.classList.add("is-empty");
        body.textContent = "（空き）";
        li.appendChild(body);
      }
      el.slots.appendChild(li);
    }

    // バーガー一覧（新しい順）
    el.burgers.textContent = "";
    var list = state.burgers.slice().reverse();
    el.listNote.textContent = list.length
      ? "評価済みのバーガーを登録できます。枠が埋まっている時は、入れ替える枠を選んでください。"
      : "まだバーガーがありません。まずバーガーを作ってね。";
    list.forEach(function (b) {
      var li = document.createElement("li");
      li.className = "mb";
      li.appendChild(nameEl(b));
      li.appendChild(info(b));
      var sm = document.createElement("span");
      sm.className = "mb-summary";
      sm.textContent = V.summary(b); // 具材の概要（料理名）
      li.appendChild(sm);
      var actions = document.createElement("div");
      actions.className = "mb-actions";
      var at = menu.indexOf(b.id);
      if (at >= 0) {
        var on = document.createElement("span");
        on.className = "mb-on";
        on.textContent = "枠" + (at + 1) + "に登録中";
        actions.appendChild(on);
      } else if (!b.evaluation) {
        var no = document.createElement("span");
        no.className = "mb-off";
        no.textContent = "まず評価してね（未評価のバーガーは登録できません）";
        actions.appendChild(no);
      } else if (menu.length < S.MENU_SLOTS) {
        actions.appendChild(button("看板に登録", "btn-primary", function () {
          apply(menu.concat([b.id]));
        }));
      } else {
        for (var i = 0; i < menu.length; i++) {
          (function (slot) {
            actions.appendChild(button("枠" + (slot + 1) + "と入れ替え", "btn-sub", function () {
              var next = menu.slice();
              next[slot] = b.id;
              apply(next);
            }));
          })(i);
        }
      }
      li.appendChild(actions);
      el.burgers.appendChild(li);
    });
  }

  render();
})();
