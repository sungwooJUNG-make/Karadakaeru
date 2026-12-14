// Claude（画像を読む）が写真から「部屋の設計図」を作る。キーはこの端末（localStorage）だけに保存
import Anthropic from '@anthropic-ai/sdk';
export const KEY = 'kk_claude_key';
export const hasKey = () => !!(SAMPLE.fn || localStorage.getItem(KEY));
// claude.ai のアーティファクトとして開いたときは、見ている人のClaudeにそのままつながる（キー不要）
export const SAMPLE = { fn: null, ready: null };
SAMPLE.ready = (async () => { try { if (window.claude && window.claude.use) { const s = await window.claude.use('sample'); if (s) { const lim = await s.limits().catch(() => null); if (lim && lim.images) SAMPLE.fn = s; } } } catch (e) {} return SAMPLE.fn; })();
const num = { type: 'number' }, str = { type: 'string' };
const obj = (props, req = Object.keys(props)) => ({ type: 'object', additionalProperties: false, required: req, properties: props });
export const TYPES = ['sofa', 'armchair', 'coffee_table', 'side_table', 'dining_table', 'desk', 'chair', 'stool', 'bookshelf', 'cabinet', 'tv_stand', 'tv', 'kitchen_counter', 'fridge', 'bed', 'floor_lamp', 'table_lamp', 'ceiling_light', 'pendant_lamp', 'rug', 'plant', 'tree', 'art', 'mirror', 'curtain', 'ac_unit', 'stairs', 'railing', 'niche', 'toilet', 'bathtub', 'fusuma', 'shoji', 'oshiire', 'tokonoma', 'chabudai', 'kotatsu', 'zabuton', 'box'];
const SCHEMA = obj({
  room: obj({ w: num, d: num, h: num, wall_color: str, floor_color: str, ceiling_color: str, floor_type: { type: 'string', enum: ['wood', 'tile', 'herringbone', 'carpet', 'tatami'] } }),
  camera: obj({ x: num, z: num, height: num, pitch_deg: num, look_x: num, look_z: num }),
  openings: { type: 'array', items: obj({ wall: { type: 'string', enum: ['n', 's', 'e', 'w'] }, kind: { type: 'string', enum: ['window', 'glass_door', 'door', 'opening'] }, center: num, width: num, height: num, sill: num, frame_color: str, outside: { type: 'string', enum: ['garden', 'pool', 'city', 'sky', 'hallway'] }, img_box: { type: 'array', items: num } }) },
  items: { type: 'array', items: obj({ type: { type: 'string', enum: TYPES }, x: num, z: num, w: num, d: num, h: num, y0: num, rot_deg: num, shape: { type: 'string', enum: ['rect', 'round'] }, color: str, color2: str, accent: str, img_box: { type: 'array', items: num } }) },
  hazards: { type: 'array', items: obj({ body: { type: 'string', enum: ['old', 'baby', 'dog'] }, x: num, z: num, title: str, why: str }) },
  summary: str,
});
const PROMPT = `あなたは写真から部屋を3Dで作り直す建築家です。添付の室内写真（複数なら同じ部屋の別アングル）を見て、部屋の設計図をJSONで返してください。3Dはこの数値だけで組み立てます。
座標：部屋の中心が原点、床が y=0、単位はm。x は東(写真の右)が+、z は南(写真の手前・撮影者側)が+、北(写真の奥の壁)が -z。
- room: 幅w(東西)・奥行きd(南北)・天井高h、壁・床・天井の色(#rrggbb、写真の実際の色)、床の種類
- camera: 撮影位置(x,z)・高さ・下向き角度・見ている点(look_x,look_z)。ロフトや階段の上から撮っていれば高さ3m以上
- openings: 窓・ガラス戸・ドア。wall=n/s/e/w、center=その壁に沿った中心位置(n/s壁はx座標、e/w壁はz座標)、width/height/sill、枠の色、外の様子、img_box=写真内で外の景色が見える範囲[x0,y0,x1,y1](0〜1)
- items: 見えている家具・照明・ラグ・植物・壁の絵・カーテン・エアコン・階段・手すりなどを全部。x,zは床の上の中心、w(幅)・d(奥行き)・h(高さ)は実寸の推定、rot_deg=正面が南(+z)なら0、西を向けば90、東なら-90、北なら180。壁に掛かる物は y0=下端の高さ。色は写真の実際の色。ソファのクッション色は color2、置いたクッションは accent。曲線ソファは短いソファを角度を変えて並べて表す。壁の絵は img_box に写真内の範囲
- hazards: 80歳の親(old)・はいはいの赤ちゃん(baby)・犬(dog)それぞれの体で危ない所を各2〜4個。写真で確かめられる物だけ。位置(x,z)、短い見出し(15字以内)、何が起きるか(40字以内)。段差・吹き抜けや階段の端・ガラス戸・プール・コード・家具のとがった角（転んだとき頭を打つ高さか）・誤飲しそうな小物・滑る床など
- summary: 3つの体で歩いたときの一言(40字以内)
和室なら床は tatami、襖は fusuma・障子は shoji・押入れは oshiire・床の間は tokonoma（どれも部屋の壁沿いに置き、壁のない部屋の真ん中には置かない。隣の部屋が見えていても、境の襖・障子はこの部屋の壁として扱う）、ちゃぶ台は chabudai、こたつは kotatsu、座布団は zabuton。
すべて日本語、数値は推定でかまいません。家具同士や壁と重ならないように配置してください。`;
async function toB64(img, long = 1024) {
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height; const s = Math.min(1, long / Math.max(W, H));
  const c = document.createElement('canvas'); c.width = Math.round(W * s); c.height = Math.round(H * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
const EXAMPLE = '{"room":{"w":5,"d":6,"h":2.5,"wall_color":"#f2f0eb","floor_color":"#c8b08e","ceiling_color":"#f7f6f3","floor_type":"wood"},"camera":{"x":0,"z":2.6,"height":1.4,"pitch_deg":10,"look_x":0,"look_z":-2},"openings":[{"wall":"n","kind":"window","center":-1,"width":1.8,"height":2,"sill":0.4,"frame_color":"#e6e4df","outside":"garden","img_box":[0.1,0.2,0.4,0.6]}],"items":[{"type":"sofa","x":0.5,"z":-1.8,"w":2.1,"d":0.9,"h":0.8,"y0":0,"rot_deg":0,"shape":"rect","color":"#e9e4dc","color2":"#f0ebe3","accent":"#8b5a3c","img_box":[]}],"hazards":[{"body":"old","x":0.5,"z":-1.8,"title":"低いソファ","why":"立ち上がりで後ろに倒れる"}],"summary":"…"}';
async function toBlob(img, long = 1280) { const W = img.naturalWidth, H = img.naturalHeight; const s = Math.min(1, long / Math.max(W, H)); const c = document.createElement('canvas'); c.width = Math.round(W * s); c.height = Math.round(H * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88)); }
export async function readSpec(imgs) {
  await SAMPLE.ready;
  if (SAMPLE.fn) { // claude.ai のアカウントのClaudeで読む
    const blobs = []; for (const im of imgs.slice(0, 4)) blobs.push(await toBlob(im));
    const spec = await SAMPLE.fn.json(PROMPT + '\n\nJSONオブジェクト1つだけを返してください（説明文なし）。形の例（値は写真に合わせて全部書き換え、itemsは見えている物を全部）：\n' + EXAMPLE, { images: blobs, modelTier: 'default', effort: 'low', cache: false });
    if (!spec || !spec.room || !Array.isArray(spec.items)) throw new Error('部屋の設計図を読み取れませんでした');
    spec.openings = spec.openings || []; spec.hazards = spec.hazards || []; return spec;
  }
  const apiKey = localStorage.getItem(KEY); if (!apiKey) return null;
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const content = []; for (const im of imgs.slice(0, 4)) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await toB64(im) } });
  content.push({ type: 'text', text: PROMPT });
  const res = await client.messages.create({ model: 'claude-opus-5-5', max_tokens: 12000, output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } }, messages: [{ role: 'user', content }] });
  if (res.stop_reason === 'refusal') throw new Error('Claudeが読み取りを断りました');
  const t = res.content.find(b => b.type === 'text'); if (!t) throw new Error('応答が空でした');
  return JSON.parse(t.text);
}
