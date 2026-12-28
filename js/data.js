// 食材データ（初期：食材25種＋サイド3種。指示文03で6種、指示文04で16種（サイド2種を含む）を解放式で追加。計50種）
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
//   unlockCost  … （解放式の食材・サイドだけ）解放にかかる資金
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
      rich: 3, fat: 2, fresh: 0, spicy: 4, sweet: 0, sour: 0, volume: 2, kcal: 180, hue: "赤", rarity: 3, tags: ["辛い系"], methods: ["simmer"], recommended: "simmer" },

    // ---- 指示文04で追加：最初は未解放（バンズ2・具材9・ソース3） ----
    { id: "bun_rice", name: "米粉バンズ", category: "bun", cost: 70, color: "#efe4cf", desc: "もちっと軽い米粉の生地", unlockCost: 8000,
      rich: 1, fat: 0, fresh: 1, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 140, hue: "白", rarity: 2, tags: ["和風"], methods: ["raw","grill"], recommended: "grill" },
    { id: "bun_cocoa", name: "ココアバンズ", category: "bun", cost: 80, color: "#5b3a2a", desc: "ほろ苦く甘いココア生地", unlockCost: 10000,
      rich: 2, fat: 2, fresh: 0, spicy: 0, sweet: 3, sour: 0, volume: 1, kcal: 190, hue: "茶", rarity: 3, tags: ["甘い系","洋風"], methods: ["raw","grill"], recommended: "raw" },
    { id: "main_karaage", name: "唐揚げ", category: "main", cost: 110, color: "#a8662c", desc: "じゅわっと肉汁の鶏の唐揚げ", unlockCost: 12000,
      rich: 4, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 260, hue: "茶", rarity: 1, tags: ["肉系","揚げ物"], methods: ["fry"], recommended: "fry" },
    { id: "main_menchi", name: "メンチカツ", category: "main", cost: 100, color: "#8f5a2c", desc: "ざくざく衣のひき肉カツ", unlockCost: 12000,
      rich: 4, fat: 4, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 3, kcal: 300, hue: "茶", rarity: 2, tags: ["肉系","揚げ物"], methods: ["fry"], recommended: "fry" },
    { id: "main_chashu", name: "チャーシュー", category: "main", cost: 120, color: "#9a4f35", desc: "甘辛く煮込んだ厚切り豚", unlockCost: 15000,
      rich: 4, fat: 3, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 2, kcal: 220, hue: "茶", rarity: 2, tags: ["肉系","和風"], methods: ["simmer","grill"], recommended: "simmer" },
    { id: "main_salmon", name: "サーモン", category: "main", cost: 130, color: "#f08a6a", desc: "脂ののったとろける身", unlockCost: 15000,
      rich: 3, fat: 2, fresh: 2, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 160, hue: "赤", rarity: 2, tags: ["魚系"], methods: ["grill","raw"], recommended: "grill" },
    { id: "main_tuna", name: "ツナ", category: "main", cost: 70, color: "#efe6d6", desc: "しっとりまろやかなツナ", unlockCost: 8000,
      rich: 3, fat: 2, fresh: 1, spicy: 0, sweet: 0, sour: 1, volume: 1, kcal: 140, hue: "白", rarity: 1, tags: ["魚系"], methods: ["raw"], recommended: "raw" },
    { id: "top_natto", name: "納豆", category: "topping", cost: 50, color: "#a77b3c", desc: "ねばりとうまみの発酵豆", unlockCost: 12000,
      rich: 3, fat: 1, fresh: 0, spicy: 0, sweet: 0, sour: 1, volume: 1, kcal: 100, hue: "茶", rarity: 4, tags: ["和風"], methods: ["raw"], recommended: "raw" },
    { id: "top_kinpira", name: "きんぴらごぼう", category: "topping", cost: 50, color: "#8a5f34", desc: "甘辛く炒めたごぼうとにんじん", unlockCost: 8000,
      rich: 2, fat: 1, fresh: 1, spicy: 1, sweet: 1, sour: 0, volume: 1, kcal: 60, hue: "茶", rarity: 3, tags: ["和風","野菜"], methods: ["simmer","grill"], recommended: "simmer" },
    { id: "top_shiitake", name: "しいたけ", category: "topping", cost: 60, color: "#7a5236", desc: "香り豊かな肉厚きのこ", unlockCost: 9000,
      rich: 2, fat: 0, fresh: 1, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 30, hue: "茶", rarity: 2, tags: ["和風","野菜"], methods: ["grill","simmer"], recommended: "grill" },
    { id: "top_anko", name: "あんこ", category: "topping", cost: 60, color: "#3c2228", desc: "ほっくり甘いつぶあん", unlockCost: 9000,
      rich: 2, fat: 0, fresh: 0, spicy: 0, sweet: 5, sour: 0, volume: 1, kcal: 120, hue: "黒", rarity: 3, tags: ["甘い系","和風"], methods: ["raw"], recommended: "raw" },
    { id: "sauce_tartar", name: "タルタルソース", category: "sauce", cost: 30, color: "#f3ecd2", desc: "刻みピクルス入りのまろやかソース", unlockCost: 6000,
      rich: 2, fat: 4, fresh: 1, spicy: 0, sweet: 1, sour: 2, volume: 0, kcal: 80, hue: "白", rarity: 1, tags: ["洋風"], methods: ["raw"], recommended: "raw" },
    { id: "sauce_bbq", name: "バーベキューソース", category: "sauce", cost: 30, color: "#6a2f1c", desc: "スモーキーで甘い濃厚ソース", unlockCost: 6000,
      rich: 3, fat: 0, fresh: 0, spicy: 1, sweet: 2, sour: 1, volume: 0, kcal: 45, hue: "茶", rarity: 1, tags: ["洋風","甘い系"], methods: ["raw"], recommended: "raw" },
    { id: "sauce_sweetchili", name: "スイートチリソース", category: "sauce", cost: 30, color: "#e0603a", desc: "甘くてピリッと後を引くソース", unlockCost: 7000,
      rich: 2, fat: 0, fresh: 0, spicy: 3, sweet: 3, sour: 1, volume: 0, kcal: 40, hue: "赤", rarity: 2, tags: ["辛い系","甘い系"], methods: ["raw"], recommended: "raw" }
  ];

  // サイドメニュー（段数には数えない。1つだけ選べる。選ばなくてもよい）
  // 評価ではボリュームとカロリーだけに加える
  var SIDES = [
    { id: "side_fries",  name: "ポテト",         cost: 80, volume: 3, kcal: 300, hue: "黄", tags: ["洋風", "揚げ物"], color: "#f2c14e", desc: "外カリッ中ホクッの定番" },
    { id: "side_rings",  name: "オニオンリング", cost: 90, volume: 3, kcal: 280, hue: "茶", tags: ["洋風", "揚げ物"], color: "#c98a3e", desc: "甘い玉ねぎをサクッと揚げて" },
    { id: "side_salad",  name: "サラダ",         cost: 70, volume: 1, kcal: 40,  hue: "緑", tags: ["野菜"],           color: "#7cc35a", desc: "シャキッと軽い口直し" },
    // ---- 指示文04で追加：最初は未解放 ----
    { id: "side_nuggets", name: "チキンナゲット", cost: 90, volume: 3, kcal: 260, hue: "茶", tags: ["肉系", "揚げ物"], color: "#c98a3e", desc: "ひと口サイズのサクサクチキン", unlockCost: 8000 },
    { id: "side_miso",    name: "味噌汁",         cost: 50, volume: 1, kcal: 40,  hue: "茶", tags: ["和風"],           color: "#a8763a", desc: "ほっとするだしの香り", unlockCost: 6000 }
  ];

  // 段数上限（具材＋ソース。バンズは数えない）。今の上限はセーブデータで管理する
  var LAYERS_INITIAL = 5;  // 初期値
  var LAYERS_CAP = 8;      // 厨房拡張で増やせる最大（9段以降は後日）
  // 厨房拡張の価格表（to＝拡張後の段数）
  var KITCHEN_UPGRADES = [
    { from: 5, to: 6, cost: 20000 },
    { from: 6, to: 7, cost: 35000 },
    { from: 7, to: 8, cost: 50000 }
  ];

  // 調理法（数値の変化は js/scoring.js にまとめてある）
  var METHODS = [
    { id: "raw",    label: "そのまま", short: "" },
    { id: "grill",  label: "焼く",     short: "焼き" },
    { id: "fry",    label: "揚げる",   short: "揚げ" },
    { id: "simmer", label: "煮る",     short: "煮" }
  ];

  // スタッフ（指示文05）。全員、最初は未雇用。同時に雇えるのは MAX_STAFF 人まで。
  // effect の数値は各計算（sales.js／requests.js／図鑑の価格）がこの表から読む
  //   costRate        … 1週間の原価合計に掛ける（1円単位で切り捨て）
  //   qtyRate         … 販売数（四捨五入する前）に掛ける
  //   affinityBonus   … 全ての客層の相性に足す（その後 0〜100 に収める）
  //   ratingCoefBonus … 評価係数に足す
  //   unlockRate / unlockUnit … 食材解放・厨房拡張の価格に掛け、unlockUnit 円単位で切り捨てる
  //   fixedCostCut    … 店の固定費から引く
  //   rewardRate      … お題の報酬に掛ける（1円未満は切り捨て）
  //   priceCoefUp     … 価格係数の表を1段良くする（表は sales.js）
  var MAX_STAFF = 3;
  var STAFF = [
    { id: "S1", name: "田中ミサキ", role: "仕入れ担当",   ability: "営業の原価合計が15%安くなる",             hireCost: 10000, wage: 1800, quote: "「安く仕入れるのが私の仕事です」", effect: { costRate: 0.85 } },
    { id: "S2", name: "佐藤ケン",   role: "接客担当",     ability: "販売数が15%増える",                       hireCost: 12000, wage: 2000, quote: "「笑顔で売ります！」",             effect: { qtyRate: 1.15 } },
    { id: "S3", name: "鈴木アオイ", role: "宣伝担当",     ability: "全ての客層の相性が+8される",              hireCost: 10000, wage: 1800, quote: "「SNSで拡散しますね」",            effect: { affinityBonus: 8 } },
    { id: "S4", name: "高橋ゴロウ", role: "料理人",       ability: "評価係数が+0.08される",                   hireCost: 15000, wage: 2500, quote: "「味は任せてください」",           effect: { ratingCoefBonus: 0.08 } },
    { id: "S5", name: "伊藤ユキ",   role: "食材ハンター", ability: "食材解放と厨房拡張の価格が25%安くなる",   hireCost: 8000,  wage: 1200, quote: "「珍しい食材、見つけてきます」",   effect: { unlockRate: 0.75, unlockUnit: 100 } },
    { id: "S6", name: "渡辺シゲ",   role: "倹約担当",     ability: "店の固定費が毎週2,000円安くなる",          hireCost: 6000,  wage: 1000, quote: "「無駄は敵です」",                 effect: { fixedCostCut: 2000 } },
    { id: "S7", name: "山本リン",   role: "交渉人",       ability: "お題の報酬が50%増える",                   hireCost: 8000,  wage: 1200, quote: "「報酬はきっちりもらいます」",     effect: { rewardRate: 1.5 } },
    { id: "S8", name: "中村タク",   role: "店長候補",     ability: "価格係数が1段良くなる",                   hireCost: 18000, wage: 3000, quote: "「値付けは私に任せて」",           effect: { priceCoefUp: true } }
  ];
  var staffById = {};
  STAFF.forEach(function (st) { staffById[st.id] = st; });

  // 雇用中のスタッフID一覧から、その能力（effect のキー）を持つスタッフを返す（いなければ null）
  function staffWith(staffIds, key) {
    for (var i = 0; i < (staffIds || []).length; i++) {
      var st = staffById[staffIds[i]];
      if (st && st.effect[key] !== undefined) return st;
    }
    return null;
  }

  // 食材解放・厨房拡張の価格（伊藤ユキ雇用中は25%引き、100円単位で切り捨て）
  function unlockPrice(base, staffIds) {
    var st = staffWith(staffIds, "unlockRate");
    if (!st) return base;
    var unit = st.effect.unlockUnit;
    return Math.floor(base * st.effect.unlockRate / unit) * unit;
  }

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
    STAFF: STAFF,
    MAX_STAFF: MAX_STAFF,
    getStaff: function (id) { return staffById[id] || null; },
    staffWith: staffWith,
    unlockPrice: unlockPrice,
    LAYERS_INITIAL: LAYERS_INITIAL,
    LAYERS_CAP: LAYERS_CAP,
    KITCHEN_UPGRADES: KITCHEN_UPGRADES,
    // 今の段数上限からの次の厨房拡張（もう拡張できなければ null）
    nextKitchenUpgrade: function (current) {
      for (var i = 0; i < KITCHEN_UPGRADES.length; i++) if (KITCHEN_UPGRADES[i].from === current) return KITCHEN_UPGRADES[i];
      return null;
    },
    getById: function (id) { return byId[id] || null; },
    getSideById: function (id) { return sideById[id] || null; },
    getMethod: function (id) { return methodById[id] || null; },
    getByCategory: function (cat) {
      return INGREDIENTS.filter(function (ing) { return ing.category === cat; });
    },
    // 初期の解放済み一覧（食材25種＋サイド3種＝28種。unlockCost のある食材は最初は未解放）
    initialUnlocked: function () {
      return INGREDIENTS.concat(SIDES).filter(function (i) { return !i.unlockCost; })
        .map(function (i) { return i.id; });
    },
    // 資金で解放できる食材・サイドの一覧（解放にかかる資金の安い順）
    getUnlockable: function () {
      return INGREDIENTS.concat(SIDES).filter(function (i) { return !!i.unlockCost; })
        .sort(function (a, b) { return a.unlockCost - b.unlockCost; });
    },
    // 食材・サイドのどちらでもIDから引く
    getAnyById: function (id) { return byId[id] || sideById[id] || null; }
  };
})();
