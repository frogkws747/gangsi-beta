/**
 * 부적 대전 — 원귀 상대 (battle_spirits)
 * - 배틀마다 원귀·악귀 1마리가 상대 대장으로 나온다 (js/data/spirits.js 순서대로, 주소 ?spirit=id 로 고르기)
 * - 난이도: 그 원귀의 음원이 아직 없으면 쉬움, 음원이 나와서 그 곡으로 싸우면 익스퍼트
 * - 부하: 하급 원귀 3명이 상대 부대로 나온다 (이기면 그중 1명도 정화돼서 동료)
 * - 동료 = 마을에서 따라오고 배틀에도 나감 (하나로 합침). 대장은 이기면 바로, 하급은 이길 때마다 4%
 * - 상대 대장 그림: 평소엔 좌/우 그림, 공격할 때마다 기술 그림 2개를 번갈아 + 기술 이름
 * battle_rules.js 뒤, battle_field.js 앞에 불러온다 (field 가 동료 그림을 미리 불러오므로)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var B = S.battle;
  var G = window.GangsiSpirits;
  if (!G) return;

  // 정화한 원귀 = 그림 동료
  G.won().forEach(function (id) {
    var sp = G.byId(id), own = sp.song && L.rewards && L.rewards.has("pet_" + id); // 기억을 되찾아 주면 자기 곡이 시너지 곡
    B.UNITS[id] = { name: sp.name, tag: "정화한 원귀", atk: 5, theme: own ? sp.song : "ga", kind: "sprite", spr: "ev_" + id, icon: G.img(id, "portrait") };
  });

  // 하급 원귀 = 그림 동료 (상대 부하로도 나오고, 정화하면 내 파티에도 넣을 수 있음)
  G.LOWER.forEach(function (l) {
    B.UNITS["lw_" + l.id] = { name: l.name, tag: "하급 원귀", atk: 5, theme: "ga", kind: "sprite", spr: "lw_" + l.id, icon: G.lowImg(l.id, "portrait") };
  });

  var params = new URLSearchParams(window.location.search);
  if (params.get("from") === "village") return; // 마을 라이벌전은 백도사
  // 밤에 마을·산에서 만난 하급 원귀(?low=id)면 그 원귀 본인이 상대 (부하는 떠돌이 원귀들)
  var low = G.lowById(params.get("low"));
  var sp = low ? { id: low.id, name: low.name, color: low.color, feel: "burn", skills: low.skills, low: true }
    : G.byId(params.get("spirit")) || G.next();
  sp.img = function (pose) { return sp.low ? G.lowImg(sp.id, pose) : G.img(sp.id, pose); };
  // 익스퍼트: 이미 정화해서 곡까지 얻은 대장과, 그 대장의 곡으로 다시 싸울 때만 (첫 만남은 늘 쉬움)
  function songNow() { // battle_main.js 와 같은 순서: 주소 ?song= → 고른 메인 음악
    if (params.get("song")) return S.SONG && S.SONG.id;
    try { var sv = JSON.parse(window.localStorage.getItem("gangsi_battle_setup_v2") || "null"), tr = sv && sv.main && B.track(sv.main); if (tr && tr.song) return tr.song; } catch (e) {}
    return S.SONG && S.SONG.id;
  }
  var expert = !low && G.expert(sp) && G.isWon(sp.id) && !!(L.rewards && L.rewards.has("pet_" + sp.id)) && songNow() === sp.song;
  B.spirit = sp;
  if (low) B.spiritLow = "lw_" + low.id; // 내 파티에 있으면 빼고 다른 동료로
  // 하급 원귀전 = 1대1 (그림 없는 떠돌이 원귀 부하는 안 나옴). 대장 본인만 공격
  if (low) {
    B.UNITS.spirit_solo = { name: low.name, atk: 0, theme: "ga", kind: "solo", icon: G.lowImg(low.id, "portrait"), solo: true,
      get role() { return B.role ? B.role("lw_" + low.id) : "mag"; } }; // 공격형·마법형은 원래 원귀를 따름
    B.spiritSolo = "spirit_solo";
  }
  else B.spiritMinions = G.minions().map(function (l) { return "lw_" + l.id; }); // 대장전: 하급 원귀 3명이 부하
  B.spiritExpert = expert;

  var EASY = [["PERFECT", 0.12], ["GREAT", 0.28], ["GOOD", 0.32], ["MISS", 0.28]];
  var HARD = [["PERFECT", 0.55], ["GREAT", 0.33], ["GOOD", 0.08], ["MISS", 0.04]];
  // first = 아직 한 번도 못 이김(첫 배틀) → 누구나 통과
  B.spiritRule = function (first) {
    if (expert) return { myHp: 300, aiHp: 520, heavy: 28, odds: HARD };
    if (first) return { myHp: 250, aiHp: 45, heavy: 8, odds: EASY };
    if (low) return { myHp: 300, aiHp: 90, heavy: 10, odds: EASY };
    return { myHp: 300, aiHp: 140, heavy: 14, odds: EASY };
  };

  var IMG = {};
  ["left", "right", "action", "action2"].forEach(function (p) {
    var im = new Image();
    im.src = sp.img(p);
    IMG[p] = im;
  });
  function ok(i) { return i && i.complete && i.naturalWidth; }

  // 시작 화면: 오늘의 상대
  function $(id) { return document.getElementById(id); }
  if ($("battle-title")) {
    $("battle-title").innerHTML = '<img src="' + sp.img("portrait") + '" alt="" style="width:64px;height:64px;vertical-align:middle;' +
      'border-radius:50%;border:2px solid ' + sp.color + ';background:#1b1426;margin-right:8px">' + sp.name;
    $("battle-sub").textContent = (expert ? "익스퍼트 · " : "쉬움 · ") + (low ? "하급 원귀 · 이기면 정수, 낮은 확률로 동료" :
      "대장 원귀 · 이기면 정화돼서 동료 + 정수 (" + G.won().length + "/" + G.LIST.length + " 정화)");
  }

  var lastCmd = 0, count = 0, pose = "action";
  // 상대 대장 그리기. 그림이 아직이면 false → 원래 원귀 그림
  B.drawSpirit = function (ctx, ax, gy, ih, right, t, aiCmd) {
    if (aiCmd > lastCmd + 0.1) { // 새 공격
      count++;
      pose = count % 2 ? "action" : "action2";
      if (count % 3 === 1 && B.banner) B.banner(sp.name + " · " + sp.skills[count % 2 ? 0 : 1] + "!", sp.color);
    }
    lastCmd = aiCmd;
    var cast = aiCmd > 0;
    var im = cast && ok(IMG[pose]) ? IMG[pose] : IMG[right ? "right" : "left"];
    if (!ok(im)) return false;
    var h = ih * (cast ? 1.2 : 1.12), w = h * (im.naturalWidth / im.naturalHeight);
    var bob = Math.sin(t * 2) * ih * 0.02;
    ax += (right ? 1 : -1) * ih * 0.28; // 화면 끝에 잘리지 않게 안쪽으로
    ctx.save();
    // 발밑 기운
    var g = ctx.createRadialGradient(ax, gy - h * 0.1, 2, ax, gy - h * 0.1, h * 0.55);
    g.addColorStop(0, hexA(sp.color, cast ? 0.45 : 0.25));
    g.addColorStop(1, hexA(sp.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(ax - h * 0.6, gy - h * 0.7, h * 1.2, h * 0.8);
    ctx.globalAlpha = B.ai.hurt > 0 && Math.floor(t * 30) % 2 === 0 ? 0.4 : 1;
    ctx.translate(ax, 0);
    if (cast && !right) ctx.scale(-1, 1); // 기술 그림은 오른쪽으로 공격 → 상대가 오른쪽에 있으면 뒤집기
    ctx.drawImage(im, -w / 2, gy - h + bob + (cast ? Math.sin(t * 14) * 2 : 0), w, h);
    ctx.restore();
    return true;
  };

  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
})();
