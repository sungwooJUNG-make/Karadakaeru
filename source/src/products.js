// 対策ごとのおすすめ商品（2026/12/12 楽天市場の検索結果から選んだもの。価格は掲載時の目安）
// 写真は楽天のサーバーから表示するだけ（保存・加工・3Dの質感には使わない）
const R = (name, price, shop, url, img, note) => ({ name, price, shop, url, img, note });
export const PRODUCTS = {
  corner: R('コーナーガード クッション（剥がせる・ベビー用）', 1120, 'HaiHai', 'https://item.rakuten.co.jp/high-high/guard01/', 'https://tshop.r10s.jp/high-high/cabinet/product/top/guard01-r.jpg?fitin=275:275', '1セットで角4か所'),
  slope: R('ゴム段差プレート 約5cm 幅60cm', 1380, 'YAMANGU', 'https://item.rakuten.co.jp/yamangu/jan4573558890776/', 'https://tshop.r10s.jp/yamangu/cabinet/h5a/bureto_5cm_set_01.jpg?fitin=275:275', '置くだけならこれ。工事なら介護保険'),
  tape: R('サンコー 安心すべり止めテープ', 880, 'ラグ・カーテン専門店 ゆうあい', 'https://item.rakuten.co.jp/auc-youai/snk-suberitape/', 'https://tshop.r10s.jp/auc-youai/cabinet/hukusizai/snk-suberitaper-ind.jpg?fitin=275:275'),
  'stairs:baby': R('ベビーゲート 階段上 突っ張り', 1640, 'HaiHai', 'https://item.rakuten.co.jp/high-high/baby-gate-003/', 'https://tshop.r10s.jp/high-high/cabinet/product/top/baby-gate-003-r.jpg?fitin=275:275'),
  'stairs:dog': R('unipaws ペットゲート 木製 折りたたみ', 8980, 'Unipaws', 'https://item.rakuten.co.jp/unipaws/0001/', 'https://tshop.r10s.jp/unipaws/cabinet/11964689/zhutu01.jpg?fitin=275:275'),
  'lock:other': R('窓用 補助錠 2個セット', 1180, '現代文化商店', 'https://item.rakuten.co.jp/modern-culture-store/sublock/', 'https://tshop.r10s.jp/modern-culture-store/cabinet/11154546/imgrc0106268757.jpg?fitin=275:275', '子どもの手が届かない高さに'),
  'lock:old': R('TRUSCO 衝突防止シール 丸型 24枚', 808, 'buckteeth shop', 'https://item.rakuten.co.jp/buckteeth/jan-4989999612813/', 'https://tshop.r10s.jp/buckteeth/cabinet/tru/0209/4989999612813.jpg?fitin=275:275'),
  pole: R('楽々健 床置き式手すり 縦型', 19800, '楽々健', 'https://item.rakuten.co.jp/asiaresource/ar-092-t/', 'https://tshop.r10s.jp/asiaresource/cabinet/ar_000/07847387/ar-092-t_01d.jpg?fitin=275:275', '介護保険のレンタルなら月数百円'),
  'mat:old': R('撥水吸着ロールマット 60cm幅 日本製', 6180, 'いつもショップ', 'https://item.rakuten.co.jp/wide/79379/', 'https://tshop.r10s.jp/wide/cabinet/guide/79379----.jpg?fitin=275:275'),
  'mat:dog': R('ペット用 吸着床保護マット 60×240cm', 7580, 'くらし家 Cdare', 'https://item.rakuten.co.jp/cdare/san-ymat240/', 'https://tshop.r10s.jp/cdare/cabinet/sanko1/san-ymat240-1-3.jpg?fitin=275:275'),
  cord: R('フロアコードカバー 木目', 500, 'Selectshop-one', 'https://item.rakuten.co.jp/selectshop-one/gg750/', 'https://tshop.r10s.jp/selectshop-one/cabinet/rank/gg750_rank.jpg?fitin=275:275'),
  belt: R('転倒防止ベルト（家具・家電）', 1366, 'lilyan', 'https://item.rakuten.co.jp/lilyan/ttbs-03/', 'https://tshop.r10s.jp/lilyan/cabinet/11167854/imgrc0090998159.jpg?fitin=275:275'),
  light: R('人感センサー フットライト コンセント式', 1480, '大江ESHOP', 'https://item.rakuten.co.jp/haidihaidi/wdl3743/', 'https://tshop.r10s.jp/haidihaidi/cabinet/09039535/wdl3743_01.jpg?fitin=275:275'),
};
export function productFor(kind, who) { return PRODUCTS[kind + ':' + who] || PRODUCTS[kind + ':' + (who === 'old' ? 'old' : 'other')] || PRODUCTS[kind] || null; }
PRODUCTS['edge:baby'] = PRODUCTS['stairs:baby']; PRODUCTS['edge:dog'] = PRODUCTS['stairs:dog'];
