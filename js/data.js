// 食材データ（フェーズ1：25種）
// 各食材のプロパティ：
//   id       … 食材ID（保存データでも使う。変更しないこと）
//   name     … 名前
//   category … 分類（bun=バンズ / main=メイン / topping=野菜・その他 / sauce=ソース）
//   cost     … 原価（円）
//   color    … 色（積み上げ表示の段の色）
//   desc     … 一言説明
(function () {
  "use strict";

  var CATEGORIES = [
    { id: "bun", label: "バンズ" },
    { id: "main", label: "メイン" },
    { id: "topping", label: "野菜・その他" },
    { id: "sauce", label: "ソース" }
  ];

  var INGREDIENTS = [
    // バンズ（4）
    { id: "bun_plain",    name: "通常バンズ",           category: "bun", cost: 30, color: "#d9a05b", desc: "ふんわり定番の丸パン" },
    { id: "bun_rye",      name: "ライ麦バンズ",         category: "bun", cost: 40, color: "#9b6a3f", desc: "香ばしく少し酸味のある生地" },
    { id: "bun_sesame",   name: "黒ごまバンズ",         category: "bun", cost: 45, color: "#5a4a42", desc: "黒ごまを練り込んだ香り高いパン" },
    { id: "bun_brioche",  name: "ブリオッシュ風バンズ", category: "bun", cost: 60, color: "#e8b45a", desc: "バターが香る甘めのリッチな生地" },

    // メイン（6）
    { id: "main_beef",    name: "牛パティ",   category: "main", cost: 180, color: "#6b3a26", desc: "肉汁あふれる王道のパティ" },
    { id: "main_chicken", name: "鶏もも",     category: "main", cost: 140, color: "#c98b4e", desc: "皮はパリッと、身はジューシー" },
    { id: "main_katsu",   name: "豚カツ",     category: "main", cost: 160, color: "#c7863a", desc: "サクサク衣の厚切りカツ" },
    { id: "main_fish",    name: "白身魚",     category: "main", cost: 150, color: "#efe3c8", desc: "淡泊でどんな味にも合わせやすい" },
    { id: "main_shrimp",  name: "えび",       category: "main", cost: 170, color: "#ec8a5e", desc: "プリッとした食感が楽しい" },
    { id: "main_atsuage", name: "厚揚げ",     category: "main", cost: 80,  color: "#c9974f", desc: "外は香ばしく中はふわっと。肉なしの主役" },

    // 野菜・その他（10）
    { id: "top_lettuce",   name: "レタス",       category: "topping", cost: 20, color: "#7cc35a", desc: "シャキシャキのみずみずしさ" },
    { id: "top_tomato",    name: "トマト",       category: "topping", cost: 30, color: "#e2412f", desc: "爽やかな酸味と鮮やかな赤" },
    { id: "top_onion",     name: "玉ねぎ",       category: "topping", cost: 20, color: "#efe6f0", desc: "辛味と甘みのアクセント" },
    { id: "top_pickles",   name: "ピクルス",     category: "topping", cost: 25, color: "#8a9a3b", desc: "キリッと酸っぱい口直し" },
    { id: "top_avocado",   name: "アボカド",     category: "topping", cost: 90, color: "#a8c256", desc: "まろやかでクリーミー" },
    { id: "top_yakisoba",  name: "焼きそば",     category: "topping", cost: 70, color: "#b87a3c", desc: "ボリュームたっぷりの変わりダネ" },
    { id: "top_egg",       name: "卵",           category: "topping", cost: 50, color: "#f6d044", desc: "とろっと黄身がからむ目玉焼き" },
    { id: "top_cheese",    name: "チーズ",       category: "topping", cost: 45, color: "#f4b62d", desc: "とろけるコクの名脇役" },
    { id: "top_bacon",     name: "ベーコン",     category: "topping", cost: 80, color: "#b4483c", desc: "カリッと香ばしい塩気" },
    { id: "top_pineapple", name: "パイナップル", category: "topping", cost: 40, color: "#f2c94c", desc: "甘酸っぱい南国の一枚" },

    // ソース（5）
    { id: "sauce_ketchup",  name: "ケチャップ",       category: "sauce", cost: 15, color: "#c8261c", desc: "みんな大好きトマトの甘酸っぱさ" },
    { id: "sauce_mayo",     name: "マヨネーズ",       category: "sauce", cost: 15, color: "#f6efc9", desc: "コクとまろやかさをプラス" },
    { id: "sauce_teriyaki", name: "てりやきソース",   category: "sauce", cost: 20, color: "#5c2f17", desc: "甘辛い和風のてり" },
    { id: "sauce_chili",    name: "チリソース",       category: "sauce", cost: 20, color: "#d94a1e", desc: "ピリッと刺激的な辛さ" },
    { id: "sauce_wasabi",   name: "わさびマヨ",       category: "sauce", cost: 25, color: "#c4d79a", desc: "ツンと香るさわやかな辛み" }
  ];

  var byId = {};
  INGREDIENTS.forEach(function (ing) { byId[ing.id] = ing; });

  window.BurgerData = {
    CATEGORIES: CATEGORIES,
    INGREDIENTS: INGREDIENTS,
    MAX_LAYERS: 5, // 積める段数の上限（具材＋ソース。バンズは数えない）
    getById: function (id) { return byId[id] || null; },
    getByCategory: function (cat) {
      return INGREDIENTS.filter(function (ing) { return ing.category === cat; });
    }
  };
})();
