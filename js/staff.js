// スタッフ雇用画面
(function () {
  "use strict";

  var D = window.BurgerData;
  var S = window.BurgerSave;
  var V = window.BurgerView;
  var yen = V.yen;

  function $(id) { return document.getElementById(id); }
  function span(cls, text) {
    var e = document.createElement("span");
    e.className = cls;
    e.textContent = text;
    return e;
  }

  function render() {
    var state = S.load();
    var debt = S.isDebt(state);
    var full = state.staff.length >= D.MAX_STAFF;
    var wageTotal = 0;
    state.staff.forEach(function (id) { var st = D.getStaff(id); if (st) wageTotal += st.wage; });

    $("count").textContent = state.staff.length + "/" + D.MAX_STAFF + "人";
    $("wageTotal").textContent = yen(wageTotal);
    $("money").textContent = yen(state.money);
    $("money").classList.toggle("is-debt", debt);
    $("debtBadge").hidden = !debt;

    var list = $("list");
    list.textContent = "";
    D.STAFF.forEach(function (st) {
      var hired = state.staff.indexOf(st.id) >= 0;
      var li = document.createElement("li");
      li.className = "staff" + (hired ? " is-hired" : "");

      var head = document.createElement("div");
      head.className = "staff-head";
      head.appendChild(span("staff-role", st.role));
      head.appendChild(span("staff-name", st.name));
      if (hired) head.appendChild(span("staff-on", "雇用中"));
      li.appendChild(head);

      li.appendChild(span("staff-quote", st.quote));
      li.appendChild(span("staff-ability", "能力：" + st.ability));
      li.appendChild(span("staff-cost", "雇用費 " + yen(st.hireCost) + "／給料 " + yen(st.wage) + "（週）"));

      var act = document.createElement("div");
      act.className = "staff-act";
      var btn = document.createElement("button");
      btn.type = "button";
      if (hired) {
        btn.className = "btn btn-sub";
        btn.textContent = "解雇する";
        btn.addEventListener("click", function () {
          if (!window.confirm(st.name + "（" + st.role + "）を解雇しますか？\n次の営業から給料はかからなくなります。もう一度雇う時は雇用費が再度かかります。")) return;
          var res = S.fireStaff(st.id);
          if (!res.ok) window.alert(res.reason);
          render();
        });
        act.appendChild(btn);
      } else {
        btn.className = "btn btn-primary";
        btn.textContent = yen(st.hireCost) + "で雇う";
        var why = debt ? "借金中は雇えません"
          : full ? "既に" + D.MAX_STAFF + "人雇用中です"
          : state.money < st.hireCost ? "資金が足りない" : "";
        btn.disabled = !!why;
        btn.addEventListener("click", function () {
          if (!window.confirm(st.name + "（" + st.role + "）を " + yen(st.hireCost) + " で雇いますか？（給料 " + yen(st.wage) + "／週）")) return;
          var res = S.hireStaff(st.id);
          if (!res.ok) window.alert(res.reason);
          render();
        });
        act.appendChild(btn);
        if (why) act.appendChild(span("unlock-why", why));
      }
      li.appendChild(act);
      list.appendChild(li);
    });
  }

  render();
})();
