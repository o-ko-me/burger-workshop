// 食材データ（指示文06で全面見直し：食材56種＋サイド4種）
//
// ■ 食材を追加する時は INGREDIENTS に1行足すだけでよい
//   order       … 並び順。分類ごとにこの順で表示する。10刻みで振り、間に割り込む時は 15 のように使う
//   id          … 食材ID（分類が分かる形：bun_／main_／veg_／top_／deli_／sauce_ ＋ 名前）。保存データでも使う
//   category    … 分類（CATEGORIES の id）
//   name        … 食材名
//   cost        … 原価（円）
//   unlockCost  … 初期から使える食材は null。追加の食材は解放にかかる資金（今は仮に図鑑で資金を使って解放）
//   color       … 積み上げ表示の段の色
//   rich=濃さ / fat=脂 / fresh=さっぱり / spicy=辛さ / sweet=甘さ / sour=酸味 / volume=ボリューム（0〜5）、kcal=カロリー
//   hue         … 色（彩りの判定に使う色の種類：茶・黒・黄・赤・白・緑）
//   rarity      … 珍しさ（0〜5）
//   tags        … タグ
//   cook        … 選べる調理法 → 料理名（null なら食材名のまま表示）。書いた順にボタンを並べる
//   recommended … 推奨の調理法（調理の適合の判定に使う）
// バンズは「パンは焼かれている」前提で cook は「そのまま」だけ（作成画面で調理法の選択を出さない）
(function () {
  "use strict";

  var CATEGORIES = [
    { id: "bun", label: "バンズ" },
    { id: "main", label: "メイン" },
    { id: "veg", label: "野菜" },
    { id: "topping", label: "トッピング" },
    { id: "deli", label: "惣菜" },
    { id: "sauce", label: "ソース" }
  ];

  var INGREDIENTS = [
    // ---- bun ----
    { order: 10, id: "bun_plain", category: "bun", name: "通常バンズ", cost: 30, unlockCost: null, color: "#d9a05b",
      rich: 1, fat: 1, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 150, hue: "茶", rarity: 0,
      tags: ["洋風"], cook: { raw: null }, recommended: "raw" },
    { order: 20, id: "bun_sesame", category: "bun", name: "セサミバンズ", cost: 40, unlockCost: null, color: "#c98f4e",
      rich: 2, fat: 1, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 160, hue: "茶", rarity: 1,
      tags: ["洋風"], cook: { raw: null }, recommended: "raw" },
    { order: 30, id: "bun_wholewheat", category: "bun", name: "全粒粉バンズ", cost: 45, unlockCost: null, color: "#a8794a",
      rich: 1, fat: 1, fresh: 1, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 140, hue: "茶", rarity: 1,
      tags: ["洋風", "ヘルシー"], cook: { raw: null }, recommended: "raw" },
    { order: 40, id: "bun_brioche", category: "bun", name: "ブリオッシュバンズ", cost: 70, unlockCost: null, color: "#e8b45a",
      rich: 2, fat: 2, fresh: 0, spicy: 0, sweet: 2, sour: 0, volume: 1, kcal: 200, hue: "黄", rarity: 2,
      tags: ["洋風", "甘い系"], cook: { raw: null }, recommended: "raw" },
    { order: 50, id: "bun_muffin", category: "bun", name: "マフィン", cost: 50, unlockCost: 12000, color: "#efe2c4",
      rich: 1, fat: 1, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 150, hue: "白", rarity: 2,
      tags: ["洋風"], cook: { raw: null }, recommended: "raw" },
    { order: 60, id: "bun_focaccia", category: "bun", name: "フォカッチャ", cost: 60, unlockCost: 12000, color: "#c99a5a",
      rich: 2, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 190, hue: "茶", rarity: 2,
      tags: ["洋風"], cook: { raw: null }, recommended: "raw" },
    { order: 70, id: "bun_rice", category: "bun", name: "ライスバーガー", cost: 60, unlockCost: 14000, color: "#f3eee2",
      rich: 1, fat: 0, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 2, kcal: 220, hue: "白", rarity: 3,
      tags: ["和風"], cook: { raw: null }, recommended: "raw" },
    { order: 80, id: "bun_bread", category: "bun", name: "食パン", cost: 25, unlockCost: 12000, color: "#f1e2bf",
      rich: 1, fat: 1, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 130, hue: "白", rarity: 2,
      tags: ["洋風"], cook: { raw: null }, recommended: "raw" },

    // ---- main ----
    { order: 90, id: "main_beef_mince", category: "main", name: "牛ミンチ", cost: 120, unlockCost: null, color: "#6b3a26",
      rich: 4, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 250, hue: "茶", rarity: 0,
      tags: ["肉系", "洋風"], cook: { grill: "牛パティ", fry: "ミンチカツ" }, recommended: "grill" },
    { order: 100, id: "main_beef_belly", category: "main", name: "牛バラ肉", cost: 150, unlockCost: 16000, color: "#7a3f2c",
      rich: 4, fat: 4, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 3, kcal: 300, hue: "茶", rarity: 2,
      tags: ["肉系", "和風"], cook: { grill: "焼き肉", simmer: "しぐれ煮" }, recommended: "grill" },
    { order: 110, id: "main_beef_fillet", category: "main", name: "牛ヒレ肉", cost: 260, unlockCost: 18000, color: "#5e2f22",
      rich: 4, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 220, hue: "茶", rarity: 3,
      tags: ["肉系", "洋風"], cook: { grill: "ステーキ", fry: "牛カツ" }, recommended: "grill" },
    { order: 120, id: "main_chicken_breast", category: "main", name: "鶏むね肉", cost: 80, unlockCost: null, color: "#efe0cf",
      rich: 2, fat: 1, fresh: 2, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 160, hue: "白", rarity: 0,
      tags: ["肉系", "ヘルシー"], cook: { boil: "鶏ハム", fry: "チキンカツ" }, recommended: "boil" },
    { order: 130, id: "main_chicken_thigh", category: "main", name: "鶏もも肉", cost: 110, unlockCost: 14000, color: "#c98b4e",
      rich: 3, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 220, hue: "茶", rarity: 1,
      tags: ["肉系"], cook: { grill: "鶏ステーキ", fry: "唐揚げ" }, recommended: "grill" },
    { order: 140, id: "main_pork_loin", category: "main", name: "豚肩ロース肉", cost: 120, unlockCost: null, color: "#b07a52",
      rich: 4, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 260, hue: "茶", rarity: 0,
      tags: ["肉系"], cook: { grill: "トンテキ", fry: "豚カツ" }, recommended: "grill" },
    { order: 150, id: "main_pork_belly", category: "main", name: "豚バラ肉", cost: 130, unlockCost: 16000, color: "#c08a6a",
      rich: 4, fat: 4, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 3, kcal: 320, hue: "茶", rarity: 2,
      tags: ["肉系", "和風"], cook: { boil: "豚しゃぶ", simmer: "チャーシュー" }, recommended: "simmer" },
    { order: 160, id: "main_cod", category: "main", name: "タラ", cost: 110, unlockCost: null, color: "#efe6d6",
      rich: 2, fat: 1, fresh: 2, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 140, hue: "白", rarity: 1,
      tags: ["魚系", "洋風"], cook: { grill: "ムニエル", fry: "タラフライ" }, recommended: "grill" },
    { order: 170, id: "main_mackerel", category: "main", name: "サバ", cost: 100, unlockCost: 16000, color: "#8a7a6a",
      rich: 3, fat: 3, fresh: 1, spicy: 0, sweet: 0, sour: 1, volume: 2, kcal: 200, hue: "茶", rarity: 2,
      tags: ["魚系", "和風"], cook: { raw: "しめサバ", grill: "焼きサバ" }, recommended: "grill" },
    { order: 180, id: "main_salmon", category: "main", name: "鮭", cost: 140, unlockCost: 16000, color: "#f08a6a",
      rich: 3, fat: 2, fresh: 2, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 170, hue: "赤", rarity: 2,
      tags: ["魚系"], cook: { raw: "スモークサーモン", fry: "鮭フライ" }, recommended: "fry" },
    { order: 190, id: "main_tuna", category: "main", name: "マグロ", cost: 160, unlockCost: 18000, color: "#c2453a",
      rich: 3, fat: 1, fresh: 2, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 150, hue: "赤", rarity: 3,
      tags: ["魚系"], cook: { grill: "マグロステーキ", simmer: "シーチキン" }, recommended: "grill" },
    { order: 200, id: "main_shrimp", category: "main", name: "エビ", cost: 120, unlockCost: null, color: "#ec8a5e",
      rich: 3, fat: 1, fresh: 1, spicy: 0, sweet: 1, sour: 0, volume: 2, kcal: 120, hue: "赤", rarity: 2,
      tags: ["魚系"], cook: { stirfry: "ガーリックシュリンプ", fry: "エビフライ" }, recommended: "stirfry" },
    { order: 210, id: "main_oyster", category: "main", name: "牡蠣", cost: 170, unlockCost: 18000, color: "#d9d2c2",
      rich: 3, fat: 2, fresh: 1, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 110, hue: "白", rarity: 3,
      tags: ["魚系"], cook: { stirfry: "牡蠣バター", fry: "カキフライ" }, recommended: "stirfry" },

    // ---- veg ----
    { order: 220, id: "veg_lettuce", category: "veg", name: "レタス", cost: 15, unlockCost: null, color: "#7cc35a",
      rich: 0, fat: 0, fresh: 3, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 10, hue: "緑", rarity: 0,
      tags: ["野菜"], cook: { raw: null }, recommended: "raw" },
    { order: 230, id: "veg_cabbage", category: "veg", name: "キャベツ", cost: 15, unlockCost: 6000, color: "#a7d47a",
      rich: 0, fat: 0, fresh: 2, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 15, hue: "緑", rarity: 0,
      tags: ["野菜"], cook: { raw: "千切りキャベツ" }, recommended: "raw" },
    { order: 240, id: "veg_tomato", category: "veg", name: "トマト", cost: 30, unlockCost: null, color: "#e2412f",
      rich: 1, fat: 0, fresh: 2, spicy: 0, sweet: 1, sour: 2, volume: 1, kcal: 20, hue: "赤", rarity: 0,
      tags: ["野菜"], cook: { raw: "輪切りトマト" }, recommended: "raw" },
    { order: 250, id: "veg_onion", category: "veg", name: "玉ねぎ", cost: 20, unlockCost: null, color: "#efe6f0",
      rich: 1, fat: 0, fresh: 1, spicy: 0, sweet: 1, sour: 1, volume: 1, kcal: 30, hue: "白", rarity: 0,
      tags: ["野菜"], cook: { raw: "玉ねぎみじん切り", fry: "オニオンリング" }, recommended: "raw" },
    { order: 260, id: "veg_potato", category: "veg", name: "じゃがいも", cost: 40, unlockCost: 8000, color: "#e6c46a",
      rich: 1, fat: 0, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 2, kcal: 120, hue: "黄", rarity: 1,
      tags: ["野菜"], cook: { boil: "ポテトサラダ", fry: "コロッケ" }, recommended: "fry" },
    { order: 270, id: "veg_eryngii", category: "veg", name: "エリンギ", cost: 50, unlockCost: null, color: "#efe4cc",
      rich: 2, fat: 0, fresh: 1, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 30, hue: "白", rarity: 2,
      tags: ["野菜"], cook: { stirfry: "エリンギ炒め", fry: "エリンギフライ" }, recommended: "stirfry" },
    { order: 280, id: "veg_matsutake", category: "veg", name: "松茸", cost: 300, unlockCost: 30000, color: "#9a6a3e",
      rich: 3, fat: 0, fresh: 1, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 40, hue: "茶", rarity: 5,
      tags: ["野菜", "和風"], cook: { grill: "焼き松茸", fry: "松茸天ぷら" }, recommended: "grill" },

    // ---- topping ----
    { order: 290, id: "top_egg", category: "topping", name: "卵", cost: 40, unlockCost: null, color: "#f6d044",
      rich: 2, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 90, hue: "黄", rarity: 0,
      tags: ["洋風"], cook: { grill: "目玉焼き", stirfry: "スクランブルエッグ" }, recommended: "grill" },
    { order: 300, id: "top_cheese", category: "topping", name: "チーズ", cost: 40, unlockCost: null, color: "#f4b62d",
      rich: 3, fat: 3, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 1, kcal: 110, hue: "黄", rarity: 0,
      tags: ["洋風"], cook: { raw: null, grill: "焼きチーズ" }, recommended: "raw" },
    { order: 310, id: "top_bacon", category: "topping", name: "ベーコン", cost: 60, unlockCost: null, color: "#b4483c",
      rich: 3, fat: 3, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 120, hue: "赤", rarity: 1,
      tags: ["肉系", "洋風"], cook: { grill: null }, recommended: "grill" },
    { order: 320, id: "top_pickles", category: "topping", name: "ピクルス", cost: 25, unlockCost: null, color: "#8a9a3b",
      rich: 1, fat: 0, fresh: 2, spicy: 0, sweet: 0, sour: 3, volume: 0, kcal: 15, hue: "緑", rarity: 1,
      tags: ["野菜", "洋風"], cook: { raw: null }, recommended: "raw" },
    { order: 330, id: "top_takuan", category: "topping", name: "たくあん", cost: 25, unlockCost: 12000, color: "#f2d34a",
      rich: 1, fat: 0, fresh: 1, spicy: 0, sweet: 1, sour: 2, volume: 0, kcal: 20, hue: "黄", rarity: 3,
      tags: ["和風"], cook: { raw: null }, recommended: "raw" },
    { order: 340, id: "top_kimchi", category: "topping", name: "キムチ", cost: 40, unlockCost: 12000, color: "#c9392a",
      rich: 2, fat: 0, fresh: 1, spicy: 4, sweet: 0, sour: 2, volume: 1, kcal: 40, hue: "赤", rarity: 3,
      tags: ["辛い系"], cook: { raw: null }, recommended: "raw" },
    { order: 350, id: "top_nori", category: "topping", name: "きざみ海苔", cost: 20, unlockCost: 12000, color: "#2a3326",
      rich: 1, fat: 0, fresh: 1, spicy: 0, sweet: 0, sour: 0, volume: 0, kcal: 10, hue: "黒", rarity: 3,
      tags: ["和風"], cook: { raw: null }, recommended: "raw" },
    { order: 360, id: "top_natto", category: "topping", name: "納豆", cost: 40, unlockCost: 14000, color: "#a77b3c",
      rich: 3, fat: 1, fresh: 0, spicy: 0, sweet: 0, sour: 1, volume: 1, kcal: 100, hue: "茶", rarity: 4,
      tags: ["和風"], cook: { raw: null }, recommended: "raw" },
    { order: 370, id: "top_tofu", category: "topping", name: "豆腐", cost: 40, unlockCost: 10000, color: "#f4f0e4",
      rich: 1, fat: 1, fresh: 2, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 80, hue: "白", rarity: 2,
      tags: ["和風", "ヘルシー"], cook: { stirfry: "白和え", fry: "厚揚げ" }, recommended: "fry" },

    // ---- deli ----
    { order: 380, id: "deli_hijiki", category: "deli", name: "ひじき煮", cost: 50, unlockCost: 16000, color: "#2e2622",
      rich: 2, fat: 0, fresh: 1, spicy: 0, sweet: 1, sour: 0, volume: 1, kcal: 60, hue: "黒", rarity: 3,
      tags: ["和風"], cook: { simmer: null }, recommended: "simmer" },
    { order: 390, id: "deli_kinpira", category: "deli", name: "きんぴらごぼう", cost: 50, unlockCost: 16000, color: "#8a5f34",
      rich: 2, fat: 1, fresh: 1, spicy: 1, sweet: 1, sour: 0, volume: 1, kcal: 60, hue: "茶", rarity: 3,
      tags: ["和風", "野菜"], cook: { simmer: null, stirfry: "きんぴら炒め" }, recommended: "simmer" },
    { order: 400, id: "deli_okonomiyaki", category: "deli", name: "お好み焼き", cost: 90, unlockCost: 16000, color: "#b9793a",
      rich: 3, fat: 2, fresh: 0, spicy: 0, sweet: 1, sour: 0, volume: 3, kcal: 300, hue: "茶", rarity: 3,
      tags: ["和風"], cook: { grill: null }, recommended: "grill" },
    { order: 410, id: "deli_yakisoba", category: "deli", name: "焼きそば", cost: 80, unlockCost: null, color: "#b87a3c",
      rich: 3, fat: 2, fresh: 0, spicy: 0, sweet: 0, sour: 0, volume: 3, kcal: 280, hue: "茶", rarity: 3,
      tags: ["和風"], cook: { stirfry: null }, recommended: "stirfry" },
    { order: 420, id: "deli_napolitan", category: "deli", name: "ナポリタン", cost: 80, unlockCost: 16000, color: "#d9542f",
      rich: 3, fat: 2, fresh: 0, spicy: 0, sweet: 1, sour: 1, volume: 3, kcal: 290, hue: "赤", rarity: 3,
      tags: ["洋風"], cook: { stirfry: null }, recommended: "stirfry" },
    { order: 430, id: "deli_mapo", category: "deli", name: "麻婆豆腐", cost: 90, unlockCost: 16000, color: "#b8442b",
      rich: 3, fat: 2, fresh: 0, spicy: 4, sweet: 0, sour: 0, volume: 2, kcal: 200, hue: "赤", rarity: 3,
      tags: ["辛い系"], cook: { simmer: null }, recommended: "simmer" },
    { order: 440, id: "deli_huiguorou", category: "deli", name: "回鍋肉", cost: 120, unlockCost: 16000, color: "#9a5a34",
      rich: 4, fat: 3, fresh: 0, spicy: 2, sweet: 1, sour: 0, volume: 3, kcal: 320, hue: "茶", rarity: 3,
      tags: ["肉系", "辛い系"], cook: { stirfry: null }, recommended: "stirfry" },
    { order: 450, id: "deli_qingjiao", category: "deli", name: "青椒肉絲", cost: 120, unlockCost: 16000, color: "#6a9a3e",
      rich: 3, fat: 2, fresh: 1, spicy: 0, sweet: 0, sour: 0, volume: 2, kcal: 260, hue: "緑", rarity: 3,
      tags: ["肉系", "野菜"], cook: { stirfry: null }, recommended: "stirfry" },

    // ---- sauce ----
    { order: 460, id: "sauce_ketchup", category: "sauce", name: "ケチャップ", cost: 10, unlockCost: null, color: "#c8261c",
      rich: 2, fat: 0, fresh: 0, spicy: 0, sweet: 2, sour: 2, volume: 0, kcal: 20, hue: "赤", rarity: 0,
      tags: ["洋風", "甘い系"], cook: { raw: null }, recommended: "raw" },
    { order: 470, id: "sauce_tomato", category: "sauce", name: "トマトソース", cost: 20, unlockCost: 8000, color: "#d8452c",
      rich: 2, fat: 0, fresh: 1, spicy: 0, sweet: 1, sour: 2, volume: 0, kcal: 30, hue: "赤", rarity: 1,
      tags: ["洋風"], cook: { raw: null }, recommended: "raw" },
    { order: 480, id: "sauce_mayo", category: "sauce", name: "マヨネーズ", cost: 10, unlockCost: null, color: "#f6efc9",
      rich: 2, fat: 4, fresh: 0, spicy: 0, sweet: 0, sour: 1, volume: 0, kcal: 90, hue: "白", rarity: 0,
      tags: ["洋風"], cook: { raw: null }, recommended: "raw" },
    { order: 490, id: "sauce_tartar", category: "sauce", name: "タルタルソース", cost: 20, unlockCost: 8000, color: "#f3ecd2",
      rich: 2, fat: 4, fresh: 1, spicy: 0, sweet: 1, sour: 2, volume: 0, kcal: 80, hue: "白", rarity: 1,
      tags: ["洋風"], cook: { raw: null }, recommended: "raw" },
    { order: 500, id: "sauce_teriyaki", category: "sauce", name: "てりやきソース", cost: 15, unlockCost: null, color: "#5c2f17",
      rich: 3, fat: 0, fresh: 0, spicy: 0, sweet: 3, sour: 0, volume: 0, kcal: 40, hue: "茶", rarity: 0,
      tags: ["和風", "甘い系"], cook: { raw: null }, recommended: "raw" },
    { order: 510, id: "sauce_ginger", category: "sauce", name: "生姜焼きタレ", cost: 15, unlockCost: 10000, color: "#8a5226",
      rich: 3, fat: 0, fresh: 1, spicy: 1, sweet: 1, sour: 0, volume: 0, kcal: 35, hue: "茶", rarity: 2,
      tags: ["和風"], cook: { raw: null }, recommended: "raw" },
    { order: 520, id: "sauce_curry", category: "sauce", name: "カレーソース", cost: 25, unlockCost: 10000, color: "#d39a2c",
      rich: 3, fat: 1, fresh: 0, spicy: 3, sweet: 0, sour: 1, volume: 0, kcal: 50, hue: "黄", rarity: 2,
      tags: ["辛い系"], cook: { raw: null }, recommended: "raw" },
    { order: 530, id: "sauce_chili", category: "sauce", name: "チリソース", cost: 20, unlockCost: 8000, color: "#d94a1e",
      rich: 2, fat: 0, fresh: 0, spicy: 5, sweet: 0, sour: 1, volume: 0, kcal: 25, hue: "赤", rarity: 1,
      tags: ["辛い系"], cook: { raw: null }, recommended: "raw" },
    { order: 540, id: "sauce_bbq", category: "sauce", name: "バーベキューソース", cost: 20, unlockCost: 8000, color: "#6a2f1c",
      rich: 3, fat: 0, fresh: 0, spicy: 1, sweet: 2, sour: 1, volume: 0, kcal: 45, hue: "茶", rarity: 1,
      tags: ["洋風", "甘い系"], cook: { raw: null }, recommended: "raw" },
    { order: 550, id: "sauce_wasabi", category: "sauce", name: "わさび", cost: 15, unlockCost: 10000, color: "#9cc46a",
      rich: 2, fat: 0, fresh: 1, spicy: 4, sweet: 0, sour: 0, volume: 0, kcal: 15, hue: "緑", rarity: 2,
      tags: ["和風", "辛い系"], cook: { raw: null }, recommended: "raw" },
    { order: 560, id: "sauce_mustard", category: "sauce", name: "からし", cost: 10, unlockCost: 10000, color: "#e8c23a",
      rich: 2, fat: 0, fresh: 0, spicy: 4, sweet: 0, sour: 1, volume: 0, kcal: 15, hue: "黄", rarity: 2,
      tags: ["和風", "辛い系"], cook: { raw: null }, recommended: "raw" }
  ];

  // サイドメニュー（段数には数えない。1つだけ選べる。選ばなくてもよい。全て初期から使える）
  // 評価ではボリュームとカロリーだけに加える
  var SIDES = [
    { order: 10, id: "side_fries", name: "ポテト", cost: 60, volume: 3, kcal: 300, hue: "黄", tags: ["洋風", "揚げ物"], color: "#f2c14e" },
    { order: 20, id: "side_nuggets", name: "チキンナゲット", cost: 70, volume: 3, kcal: 260, hue: "茶", tags: ["肉系", "揚げ物"], color: "#c98a3e" },
    { order: 30, id: "side_rings", name: "オニオンリング", cost: 50, volume: 2, kcal: 220, hue: "茶", tags: ["洋風", "揚げ物"], color: "#c98a3e" },
    { order: 40, id: "side_coleslaw", name: "コールスロー", cost: 40, volume: 1, kcal: 80, hue: "緑", tags: ["野菜", "ヘルシー"], color: "#b9dc8a" }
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
    { id: "raw",     label: "そのまま" },
    { id: "grill",   label: "焼く" },
    { id: "fry",     label: "揚げる" },
    { id: "simmer",  label: "煮る" },
    { id: "boil",    label: "茹でる" },
    { id: "stirfry", label: "炒める" }
  ];

  // 黄金コンビ（両方の食材が入っていれば成立。method があればその調理法で作った時だけ）
  var COMBOS = [
    { id: "combo01", name: "王道チーズ",           a: { id: "main_beef_mince", method: "grill" },     b: { id: "top_cheese" } },
    { id: "combo02", name: "カツてり",             a: { id: "main_pork_loin", method: "fry" },        b: { id: "sauce_teriyaki" } },
    { id: "combo03", name: "照り焼きチキン",       a: { id: "main_chicken_thigh", method: "grill" },  b: { id: "sauce_teriyaki" } },
    { id: "combo04", name: "本格フィッシュタルタル", a: { id: "main_cod", method: "fry" },            b: { id: "sauce_tartar" } },
    { id: "combo05", name: "チキン南蛮風",         a: { id: "main_chicken_thigh", method: "fry" },    b: { id: "sauce_tartar" } },
    { id: "combo06", name: "海老タルタル",         a: { id: "main_shrimp", method: "fry" },           b: { id: "sauce_tartar" } },
    { id: "combo07", name: "焼きそばパン風",       a: { id: "deli_yakisoba", method: "stirfry" },     b: { id: "sauce_mayo" } },
    { id: "combo08", name: "和風厚揚げ",           a: { id: "top_tofu", method: "fry" },              b: { id: "sauce_teriyaki" } },
    { id: "combo09", name: "ベーコンチーズ",       a: { id: "top_bacon", method: "grill" },           b: { id: "top_cheese" } },
    { id: "combo10", name: "納豆キムチ",           a: { id: "top_natto" },                            b: { id: "top_kimchi" } },
    { id: "combo11", name: "王道生姜焼き",         a: { id: "main_pork_loin", method: "grill" },      b: { id: "sauce_ginger" } },
    { id: "combo12", name: "鶏ハムわさび",         a: { id: "main_chicken_breast", method: "boil" },  b: { id: "sauce_wasabi" } },
    { id: "combo13", name: "焼き松茸わさび",       a: { id: "veg_matsutake", method: "grill" },       b: { id: "sauce_wasabi" } },
    { id: "combo14", name: "麻婆キムチ",           a: { id: "deli_mapo" },                            b: { id: "top_kimchi" } },
    { id: "combo15", name: "モダン焼き風",         a: { id: "deli_okonomiyaki" },                     b: { id: "deli_yakisoba" } }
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

  // 選べる調理法の一覧（cook に書いた順）
  INGREDIENTS.forEach(function (ing) { ing.methods = Object.keys(ing.cook); });

  var byOrder = function (a, b) { return a.order - b.order; };
  INGREDIENTS.sort(byOrder);
  SIDES.sort(byOrder);

  var byId = {};
  INGREDIENTS.forEach(function (ing) { byId[ing.id] = ing; });
  var sideById = {};
  SIDES.forEach(function (s) { sideById[s.id] = s; });
  var methodById = {};
  METHODS.forEach(function (m) { methodById[m.id] = m; });
  var comboById = {};
  COMBOS.forEach(function (c) { comboById[c.id] = c; });

  // 料理名（その調理法で作った時の表示名。決まっていなければ食材名）
  function dishName(ing, method) {
    if (!ing) return "？";
    var d = ing.cook && ing.cook[method];
    return d || ing.name;
  }

  window.BurgerData = {
    CATEGORIES: CATEGORIES,
    INGREDIENTS: INGREDIENTS,
    SIDES: SIDES,
    METHODS: METHODS,
    COMBOS: COMBOS,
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
    getCombo: function (id) { return comboById[id] || null; },
    dishName: dishName,
    // 分類ごとの食材（order の順）
    getByCategory: function (cat) {
      return INGREDIENTS.filter(function (ing) { return ing.category === cat; });
    },
    // 初期の解放済み一覧（unlockCost が null の食材と、サイド全て）
    initialUnlocked: function () {
      return INGREDIENTS.filter(function (i) { return i.unlockCost === null; }).map(function (i) { return i.id; })
        .concat(SIDES.map(function (s) { return s.id; }));
    },
    // 資金で解放できる食材の一覧（分類順・order の順）
    getUnlockable: function () {
      return INGREDIENTS.filter(function (i) { return i.unlockCost !== null; });
    },
    // 食材・サイドのどちらでもIDから引く
    getAnyById: function (id) { return byId[id] || sideById[id] || null; }
  };
})();
