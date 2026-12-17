// 食材データ（フェーズ1：食材25種＋サイド3種。指示文03で解放式の食材6種を追加）
// 各食材のプロパティ：
//   id       … 食材ID（保存データでも使う。変更しないこと）
//   name     … 名前
//   category … 分類（bun=バンズ / main=メイン / topping=野菜・その他 / sauce=ソース）
//   cost     … 原価（円）
//   color    … 色（積み上げ表示の段の色）
//   desc     … 一言説明
//   --- 指示文02で追加（評価に使う数値。0〜5、kcal だけはカロリー） ---
//   rich=濃さ / fat=脂 / fresh=さっぱり / spicy=辛さ / sweet=甘さ / sour=酸味 / volume=ボリューム / kcal=カロリー
//   hue         … 色（彩りの判定に使う色の種類：茶・黒・黄・赤・白・緑）
//   rarity      … 珍しさ
//   tags        … タグ
//   methods     … 選べる調理法（raw=そのまま / grill=焼く / fry=揚げる / simmer=煮る）
//   recommended … 推奨の調理法（調理の適合の判定に使う）
//   unlockCost  … （解放式の食材だけ）解放にかかる資金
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
    { id: "bun_plain",    name: "通常バンズ",           category: "bun", cost: 30, color: "#d9a05b", desc: "ふんわり定番の丸パン",
      rich: 1, fat: 1, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 150, hue: "茶", rarity: 0, tags: ["洋風"], methods: ["raw","grill"], recommended: "grill" },
    { id: "bun_rye",      name: "ライ麦バンズ",         category: "bun", cost: 40, color: "#9b6a3f", desc: "香ばしく少し酸味のある生地",
      rich: 1, fat: 1, fresh: 0, spicy: 0, sweet: 0, sour: 1, volume: 1, kcal: 140, hue: "茶", rarity: 1, tags: ["洋風"], methods: ["raw","grill"], recommended: "grill" },
    { id: "bun_sesame",   name: "黒ごまバンズ",         category: "bun", cost: 45, color: "#5a4a42", desc: "黒ごまを練り込んだ香り高いパン",
      rich: 2, fat: 1, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 160, hue: "黒", rarity: 2, tags: ["洋風"], methods: ["raw","grill"], recommended: "grill" },
    { id: "bun_brioche",  name: "ブリオッシュ風バンズ", category: "bun", cost: 60, color: "#e8b45a", desc: "バターが香る甘めのリッチな生地",
      rich: 2, fat: 2, fresh: 0, spicy: 0, sweet: 2, sour: 0, volume: 1, kcal: 200, hue: "黄", rarity: 2, tags: ["洋風","甘い系"], methods: ["raw","grill"], recommended: "grill" },

    // メイン（6）
    { id: "main_beef",    name: "牛パティ",   category: "main", cost: 180, color: "#6b3a26", desc: "肉汁あふれる王道のパティ",
      rich: 4, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 250, hue: "茶", rarity: 0, tags: ["肉系","洋風"], methods: ["grill"], recommended: "grill" },
    { id: "main_chicken", name: "鶏もも",     category: "main", cost: 140, color: "#c98b4e", desc: "皮はパリッと、身はジューシー",
      rich: 3, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 200, hue: "茶", rarity: 0, tags: ["肉系"], methods: ["grill","fry"], recommended: "grill" },
    { id: "main_katsu",   name: "豚カツ",     category: "main", cost: 160, color: "#c7863a", desc: "サクサク衣の厚切りカツ",
      rich: 4, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 280, hue: "茶", rarity: 1, tags: ["肉系","揚げ物"], methods: ["fry"], recommended: "fry" },
    { id: "main_fish",    name: "白身魚",     category: "main", cost: 150, color: "#efe3c8", desc: "淡泊でどんな味にも合わせやすい",
      rich: 2, fat: 1, fresh: 2, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 150, hue: "白", rarity: 1, tags: ["魚系"], methods: ["grill","fry"], recommended: "grill" },
    { id: "main_shrimp",  name: "えび",       category: "main", cost: 170, color: "#ec8a5e", desc: "プリッとした食感が楽しい",
      rich: 3, fat: 1, fresh: 1, spicy: 0, sweet: 1, sour: 0, volume: 2, kcal: 120, hue: "赤", rarity: 2, tags: ["魚系"], methods: ["grill","fry"], recommended: "grill" },
    { id: "main_atsuage", name: "厚揚げ",     category: "main", cost: 80,  color: "#c9974f", desc: "外は香ばしく中はふわっと。肉なしの主役",
      rich: 2, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 180, hue: "黄", rarity: 2, tags: ["和風"], methods: ["grill","simmer"], recommended: "grill" },

    // 野菜・その他（10）
    { id: "top_lettuce",   name: "レタス",       category: "topping", cost: 20, color: "#7cc35a", desc: "シャキシャキのみずみずしさ",
      rich: 0, fat: 0, fresh: 3, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 10, hue: "緑", rarity: 0, tags: ["野菜"], methods: ["raw"], recommended: "raw" },
    { id: "top_tomato",    name: "トマト",       category: "topping", cost: 30, color: "#e2412f", desc: "爽やかな酸味と鮮やかな赤",
      rich: 1, fat: 0, fresh: 2, spicy: 0, sweet: 1, sour: 2, volume: 1, kcal: 20, hue: "赤", rarity: 0, tags: ["野菜"], methods: ["raw"], recommended: "raw" },
    { id: "top_onion",     name: "玉ねぎ",       category: "topping", cost: 20, color: "#efe6f0", desc: "辛味と甘みのアクセント",
      rich: 1, fat: 0, fresh: 1, spicy: 0, sweet: 1, sour: 1, volume: 1, kcal: 30, hue: "白", rarity: 0, tags: ["野菜"], methods: ["raw"], recommended: "raw" },
    { id: "top_pickles",   name: "ピクルス",     category: "topping", cost: 25, color: "#8a9a3b", desc: "キリッと酸っぱい口直し",
      rich: 1, fat: 0, fresh: 2, spicy: 0, sweet: 0, sour: 3, volume: 0, kcal: 15, hue: "緑", rarity: 1, tags: ["野菜","洋風"], methods: ["raw"], recommended: "raw" },
    { id: "top_avocado",   name: "アボカド",     category: "topping", cost: 90, color: "#a8c256", desc: "まろやかでクリーミー",
      rich: 2, fat: 3, fresh: 1, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 160, hue: "緑", rarity: 2, tags: ["野菜"], methods: ["raw"], recommended: "raw" },
    { id: "top_yakisoba",  name: "焼きそば",     category: "topping", cost: 70, color: "#b87a3c", desc: "ボリュームたっぷりの変わりダネ",
      rich: 3, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 250, hue: "茶", rarity: 3, tags: ["和風"], methods: ["grill"], recommended: "grill" },
    { id: "top_egg",       name: "卵",           category: "topping", cost: 50, color: "#f6d044", desc: "とろっと黄身がからむ目玉焼き",
      rich: 2, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 90, hue: "黄", rarity: 0, tags: ["洋風"], methods: ["grill","simmer"], recommended: "grill" },
    { id: "top_cheese",    name: "チーズ",       category: "topping", cost: 45, color: "#f4b62d", desc: "とろけるコクの名脇役",
      rich: 3, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 110, hue: "黄", rarity: 0, tags: ["洋風"], methods: ["raw","grill"], recommended: "raw" },
    { id: "top_bacon",     name: "ベーコン",     category: "topping", cost: 80, color: "#b4483c", desc: "カリッと香ばしい塩気",
      rich: 3, fat: 3, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 120, hue: "赤", rarity: 1, tags: ["肉系","洋風"], methods: ["grill"], recommended: "grill" },
    { id: "top_pineapple", name: "パイナップル", category: "topping", cost: 40, color: "#f2c94c", desc: "甘酸っぱい南国の一枚",
      rich: 1, fat: 0, fresh: 2, spicy: 0, sweet: 4, sour: 1, volume: 1, kcal: 50, hue: "黄", rarity: 3, tags: ["甘い系"], methods: ["raw"], recommended: "raw" },

    // ソース（5）
    { id: "sauce_ketchup",  name: "ケチャップ",       category: "sauce", cost: 15, color: "#c8261c", desc: "みんな大好きトマトの甘酸っぱさ",
      rich: 2, fat: 0, fresh: 0, spicy: 0, sweet: 2, sour: 2, volume: 0, kcal: 20, hue: "赤", rarity: 0, tags: ["洋風","甘い系"], methods: ["raw"], recommended: "raw" },
    { id: "sauce_mayo",     name: "マヨネーズ",       category: "sauce", cost: 15, color: "#f6efc9", desc: "コクとまろやかさをプラス",
      rich: 2, fat: 4, fresh: 0, spicy: 0, sweet: 0, sour: 1, volume: 0, kcal: 90, hue: "白", rarity: 0, tags: ["洋風"], methods: ["raw"], recommended: "raw" },
    { id: "sauce_teriyaki", name: "てりやきソース",   category: "sauce", cost: 20, color: "#5c2f17", desc: "甘辛い和風のてり",
      rich: 3, fat: 0, fresh: 0, spicy: 0, sweet: 3, sour: 0, volume: 0, kcal: 40, hue: "茶", rarity: 0, tags: ["和風","甘い系"], methods: ["raw"], recommended: "raw" },
    { id: "sauce_chili",    name: "チリソース",       category: "sauce", cost: 20, color: "#d94a1e", desc: "ピリッと刺激的な辛さ",
      rich: 2, fat: 0, fresh: 0, spicy: 5, sweet: 0, sour: 1, volume: 0, kcal: 25, hue: "赤", rarity: 1, tags: ["辛い系"], methods: ["raw"], recommended: "raw" },
    { id: "sauce_wasabi",   name: "わさびマヨ",       category: "sauce", cost: 25, color: "#c4d79a", desc: "ツンと香るさわやかな辛み",
      rich: 2, fat: 3, fresh: 1, spicy: 3, sweet: 0, sour: 0, volume: 0, kcal: 70, hue: "緑", rarity: 2, tags: ["和風","辛い系"], methods: ["raw"], recommended: "raw" },

    // ---- 指示文03で追加：最初は未解放。図鑑で資金を使って解放する（unlockCost＝解放にかかる資金） ----
    { id: "top_napolitan", name: "ナポリタン",       category: "topping", cost: 70, color: "#d9542f", desc: "ケチャップ炒めの懐かしい麺", unlockCost: 5000,
      rich: 3, fat: 2, fresh: 0, spicy: 0, sweet: 1, sour: 1, volume: 3, kcal: 260, hue: "赤", rarity: 3, tags: ["洋風"], methods: ["grill"], recommended: "grill" },
    { id: "top_kimchi",    name: "キムチ",           category: "topping", cost: 50, color: "#c9392a", desc: "ピリ辛で発酵のうまみ", unlockCost: 5000,
      rich: 2, fat: 0, fresh: 1, spicy: 4, sweet: 0, sour: 2, volume: 1, kcal: 40, hue: "赤", rarity: 3, tags: ["辛い系"], methods: ["raw"], recommended: "raw" },
    { id: "top_hashbrown", name: "ハッシュドポテト", category: "topping", cost: 60, color: "#e2ae4a", desc: "カリッと香ばしいじゃがいも", unlockCost: 8000,
      rich: 2, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 200, hue: "黄", rarity: 1, tags: ["洋風","揚げ物"], methods: ["fry"], recommended: "fry" },
    { id: "top_croquette", name: "コロッケ",         category: "topping", cost: 80, color: "#b77a3a", desc: "ほくほく具だくさんの揚げたて", unlockCost: 10000,
      rich: 3, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 240, hue: "茶", rarity: 1, tags: ["洋風","揚げ物"], methods: ["fry"], recommended: "fry" },
    { id: "sauce_curry",   name: "カレーソース",     category: "sauce",   cost: 30, color: "#d39a2c", desc: "スパイス香るとろみソース", unlockCost: 8000,
      rich: 3, fat: 1, fresh: 0, spicy: 3, sweet: 0, sour: 1, volume: 0, kcal: 50, hue: "黄", rarity: 2, tags: ["辛い系"], methods: ["raw"], recommended: "raw" },
    { id: "top_mabo",      name: "麻婆豆腐",         category: "topping", cost: 90, color: "#b8442b", desc: "しびれる辛さのとろとろ豆腐", unlockCost: 12000,
      rich: 3, fat: 2, fresh: 0, spicy: 4, sweet: 0, sour: 0, volume: 2, kcal: 180, hue: "赤", rarity: 3, tags: ["辛い系"], methods: ["simmer"], recommended: "simmer" }
  ];

  // サイドメニュー（段数には数えない。1つだけ選べる。選ばなくてもよい）
  // 評価ではボリュームとカロリーだけに加える
  var SIDES = [
    { id: "side_fries",  name: "ポテト",         cost: 80, volume: 3, kcal: 300, hue: "黄", tags: ["洋風", "揚げ物"], color: "#f2c14e", desc: "外カリッ中ホクッの定番" },
    { id: "side_rings",  name: "オニオンリング", cost: 90, volume: 3, kcal: 280, hue: "茶", tags: ["洋風", "揚げ物"], color: "#c98a3e", desc: "甘い玉ねぎをサクッと揚げて" },
    { id: "side_salad",  name: "サラダ",         cost: 70, volume: 1, kcal: 40,  hue: "緑", tags: ["野菜"],           color: "#7cc35a", desc: "シャキッと軽い口直し" }
  ];

  // 調理法（数値の変化は js/scoring.js にまとめてある）
  var METHODS = [
    { id: "raw",    label: "そのまま", short: "" },
    { id: "grill",  label: "焼く",     short: "焼き" },
    { id: "fry",    label: "揚げる",   short: "揚げ" },
    { id: "simmer", label: "煮る",     short: "煮" }
  ];

  var byId = {};
  INGREDIENTS.forEach(function (ing) { byId[ing.id] = ing; });
  var sideById = {};
  SIDES.forEach(function (s) { sideById[s.id] = s; });
  var methodById = {};
  METHODS.forEach(function (m) { methodById[m.id] = m; });

  window.BurgerData = {
    CATEGORIES: CATEGORIES,
    INGREDIENTS: INGREDIENTS,
    SIDES: SIDES,
    METHODS: METHODS,
    MAX_LAYERS: 5, // 積める段数の上限（具材＋ソース。バンズは数えない）
    getById: function (id) { return byId[id] || null; },
    getSideById: function (id) { return sideById[id] || null; },
    getMethod: function (id) { return methodById[id] || null; },
    getByCategory: function (cat) {
      return INGREDIENTS.filter(function (ing) { return ing.category === cat; });
    },
    // 初期の解放済み一覧（食材25種＋サイド3種＝28種。unlockCost のある食材は最初は未解放）
    initialUnlocked: function () {
      return INGREDIENTS.filter(function (i) { return !i.unlockCost; })
        .map(function (i) { return i.id; }).concat(SIDES.map(function (s) { return s.id; }));
    },
    // 資金で解放できる食材の一覧
    getUnlockable: function () {
      return INGREDIENTS.filter(function (i) { return !!i.unlockCost; });
    }
  };
})();
