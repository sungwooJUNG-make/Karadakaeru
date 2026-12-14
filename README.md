# カラダカエル（KaradaKaeru）

**家族の体で、家を歩く。** ／ 가족의 몸으로, 집을 걷는다. ／ Walk your home in your family's body.

**AI HACK 2026**（2026年12月11〜13日・東京）に提出した作品です。1分ピッチと展示に参加しました。
企画・3Dデモ開発・発表資料・動画・ブース印刷物まで、**JUNG SUNGWOO が1人で2日間**で制作しました。

▶ **デモ（ブラウザで動きます）: https://sungwoojung-make.github.io/karadakaeru/**

![だれの体で歩くかを選ぶ](images/hero_select2.jpg)

---

## 日本語

### 課題
日本は超高齢社会（65歳以上が約3割）。転倒・転落による死亡は年11,784人（2023）、交通事故の約4倍です。5歳以下の窒息・誤飲事故の9割以上は「住宅」で起きています。家の危険は、大人の目線では見えません。

### アイデア
家の動画から部屋を3Dにし、**80歳の親・はいはいする赤ちゃん・犬**の体で歩きます。その体にしか見えない危険を赤い点で示し、押すと直し方と費用が出ます。

| 80歳 | 赤ちゃん | 犬 |
|---|---|---|
| ![](images/t_old.jpg) | ![](images/t_baby.jpg) | ![](images/t_dog.jpg) |
| 視野が狭く黄色く、敷居でつまずく | 目線30cm。コンセント・こたつの中 | 目線25cm。すべる床、落ちたチョコ |

### 動画 → 3Dの部屋
| 元の部屋 | 3Dの部屋 |
|---|---|
| ![](images/orig_oba.jpg) | ![](images/k_oba.jpg) |

家の動画をClaudeが読み、寸法・家具から3Dの部屋をつくります（試作済み）。デモの3部屋（和室・北欧風リビング・おばあちゃんの家）はAIを使って例として作ったものです。

### 危ない場所 → 直し方と費用
![](images/k_plan.jpg)

例：おばあちゃんの家・80歳で危険8か所。段差解消など介護保険を使うと自己負担 ¥3,000。

### AI活用
- **家をつくる**：動画からClaudeが寸法・家具を読み、3Dの部屋に
- **危険を見つける**：体ごと（持病9つ・目線の高さ）の危険をClaudeが分析
- **直し方**：介護保険の費用を計算し、安全グッズと工事につなぐ

### ビジネスモデル
- メイン：介護リフォーム会社への紹介手数料・月額
- B2B：保険・介護事業者の予防ツール
- サブ：楽天アフィリエイト（安全グッズ）

---

## 한국어

**AI HACK 2026**(2026년 12월 11~13일, 도쿄)에 제출한 작품입니다. 1분 피치와 전시에 참가했습니다. 기획·3D 데모 개발·발표자료·영상·부스 인쇄물까지 혼자서 2일 만에 만들었습니다.

- **문제**: 일본은 초고령사회(65세 이상 약 30%). 넘어짐·추락 사망이 연 11,784명(2023)으로 교통사고의 약 4배. 5세 이하 질식·삼킴 사고의 90% 이상이 집에서 일어남.
- **아이디어**: 집 동영상으로 방을 3D로 만들고, 80세 부모님·기어다니는 아기·강아지의 몸으로 걸어 봄. 그 몸에만 보이는 위험을 빨간 점으로 보여 주고, 누르면 고치는 법과 비용이 나옴.
- **AI 활용**: 동영상에서 Claude가 치수·가구를 읽어 3D 방을 만들고(시제작 완료), 몸별 위험을 Claude가 분석. 데모의 방 3개는 AI를 써서 예시로 만든 것.
- **비즈니스 모델**: 개호 리폼 업체 소개 수수료·월 구독(메인), 보험·개호 사업자 B2B, 라쿠텐 어필리에이트(보조).

## English (short)

Built solo in two days and submitted to **AI HACK 2026** (Tokyo, Dec 11–13, 2026). Upload a video of a home, Claude turns it into a 3D room, and you walk it as an 80-year-old, a crawling baby, or a dog. Hazards only that body would hit show up as red dots, with fixes and costs (Japanese long-term care insurance, safety goods). The three demo rooms were made with AI as examples.

---

## ファイル / 파일

| | |
|---|---|
| `index.html` | 3Dデモ（1ファイル、Three.js） |
| `docs/KaradaKaeru_portfolio_ja.pdf` / `_ko.pdf` | ポートフォリオ1枚 / 포트폴리오 1장 |
| `docs/Karadakaeru_presentation_FINAL.pdf` | 発表資料（提出版） |
| `docs/A4_Karadakaeru_FINAL.pdf` | A4説明資料（提出版） |
| `docs/KaradaKaeru_promo_60s.mp4` | 60秒プロモ動画 |
| `source/` | デモのソース（`src/main.js` を esbuild で1ファイルに） |

### デモの使い方
1. 部屋を選ぶ（STEP 1）
2. 体を選ぶ：1 = 80歳、2 = 赤ちゃん、3 = 犬（STEP 2）
3. 歩いて赤い点を押すと、直し方と費用

### ビルド
```sh
npx esbuild source/src/main.js --bundle --minify --format=iife \
  --loader:.jpg=dataurl --loader:.json=json --outfile=dist/kk.js
# source/src/index.html の <script>/*BUNDLE*/</script> を dist/kk.js の中身に置き換える
```

## Credits
Three.js（MIT）, Anthropic Claude API. 統計出典：厚生労働省 人口動態統計、総務省、東京消防庁。
