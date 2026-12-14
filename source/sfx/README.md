# カラダカエル 効果音 v2（実録音）
- sfx.js + sfx_data.js を src/ にコピーすれば今の sfx.js と差し替え可能（同じ API: step/alert/trip/stop/sit/stand/fix/pop/click/build/toggle/muted）。
- 追加: `SFX.setFloor('tatami'|'wood')`、または `SFX.step(body, 'tatami')` / `SFX.trip('tatami')`。和室に入ったら setFloor('tatami')。
- 音源: Kenney "Impact Sounds" 1.0 — CC0 1.0 (http://creativecommons.org/publicdomain/zero/1.0/)、www.kenney.nl。footstep_carpet/wood, impactWood_light(杖), impactSoft(手・体), impactWood_heavy/Punch_heavy(転倒), impactGlass_light(犬の爪), impactPlank(ソファのきしみ), impactGeneric_light(スイッチ)。mono 32kHz 64kbps mp3、base64埋め込み（約165KB）。
- 部屋の残響（短いコンボルバー）付き。UI音（チャイム・きらっ）だけ合成。
- 試聴: sfx_test.html
