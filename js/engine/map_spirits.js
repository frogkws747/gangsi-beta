/**
 * 밤에 출몰하는 원귀 (map_spirits) — 대장 원귀·하급 원귀가 밤에만 지도에 나타난다.
 *   마을: 오른쪽 아래 논 근처 → 하급 원귀 3명
 *   밤산 중턱: 하급 원귀 2명 + 대장 원귀 1명
 *   밤산 정상: 대장 원귀 2명
 *   달빛동 재개발구역: 대장 1 · 하급 2명이 번갈아 (map_haunt.js)
 * 가까이 가면(1칸 안) "⚔️ 싸우기" 창이 뜨고 → 부적 대전(battle.html)으로.
 *   대장: battle.html?spirit=<id>   하급: battle.html?low=<id> (그 하급 원귀가 부하로 나오는 판)
 * 배틀이 끝나고 "마을로 돌아가기"를 누르면 원래 지도·자리·밤 시각으로 돌아온다 (localStorage "gangsi_spirit_return").
 * 정화한 대장 원귀, 펫이 된 하급 원귀는 더 나오지 않는다. 누가 나올지는 그날(날짜)마다 바뀐다.
 * 그림은 kim_sprites.js 의 addSpriteSet 으로 그때그때 불러온다. map_hikers.js 뒤에 불러온다.
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  var Pet = M && M.engine && M.engine.mapPet;
  var G = window.GangsiSpirits;
  if (!R || !Pet || !G) return;
  var TILE = 85, RKEY = "gangsi_spirit_return";

  // 지도마다 나타나는 자리(걸을 수 있는 칸)와 나오는 수
  var SPOTS = {
    mosanVillage: { low: 3, boss: 0, at: [[11, 23], [13, 25], [15, 25], [16, 26], [12, 26]] },
    mountainMid: { low: 2, boss: 1, at: [[5, 15], [9, 17], [15, 20], [3, 23], [14, 24], [8, 27]] },
    mountainTop: { low: 0, boss: 2, at: [[6, 14], [11, 16], [14, 12], [7, 19], [12, 19]] },
    mosanEdge: { low: 2, boss: 0, at: [[4, 13], [2, 25], [13, 28], [5, 11]] },
    mosanCity: { low: 3, boss: 1, at: [[6, 4], [1, 25], [12, 20], [8, 28], [15, 22]] },
    mosanTown: { low: 2, boss: 1, at: [[15, 24], [12, 27], [14, 6], [4, 4], [13, 28]] } // 기찻길 아래 공터는 리리 자리(pet_quest.js)
    , mosanShop: { low: 2, boss: 1, at: [[3, 6], [14, 6], [15, 24], [2, 24], [14, 15]] }
    , mosanFactory: { low: 2, boss: 1, at: [[3, 6], [14, 6], [2, 13], [11, 18], [13, 23], [3, 25]] }
  };

  // 날짜로 정해지는 섞기 (그날 밤엔 같은 원귀가 같은 자리에)
  var seed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, "")) || 1;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function mix(a) { return a.map(function (v) { return [rnd(), v]; }).sort(function (p, q) { return p[0] - q[0]; }).map(function (p) { return p[1]; }); }

  // 오늘 밤 이긴 원귀 (battle_main.js 가 적음) → 그 자리는 비워 둠 (날짜가 바뀌면 다시)
  var today = new Date().toISOString().slice(0, 10), beaten = [];
  try {
    var bt = JSON.parse(window.localStorage.getItem("gangsi_spirit_beaten") || "null");
    if (bt && bt.d === today) beaten = bt.keys || [];
  } catch (e) {}
  function gone(key) { return beaten.indexOf(key) >= 0; }

  var cast = {}; // mapId → [obj]
  function make(kind, d, at) { // 지도에 설 원귀 하나 (map_haunt.js 도 씀)
    var key = (kind === "boss" ? "ev_" : "lw_") + d.id;
    if (M.engine.addSpriteSet) M.engine.addSpriteSet(key, key + "_", ["front", "left", "right", "action"]);
    return { id: "spirit_" + key, kind: kind, sid: d.id, name: d.name, color: d.color, sprite: key, col: at[0], row: at[1],
      px: at[0] * TILE + TILE / 2, py: at[1] * TILE + TILE * 0.62, facing: "down", near: false, h: kind === "boss" ? 104 : 90, pose: null };
  }
  function build() {
    // 오늘 이긴 원귀는 목록에 남겨 두되(자리 유지) 세우지는 않음 → 다른 원귀가 대신 튀어나오지 않게
    var lows = mix(G.LOWER.filter(function (l) { return G.lowWon().indexOf(l.id) < 0 || gone("lw_" + l.id); }));
    var bosses = mix(G.LIST.filter(function (b) { return !G.isWon(b.id) || gone("ev_" + b.id); }));
    Object.keys(SPOTS).forEach(function (m) {
      var sp = SPOTS[m], spots = mix(sp.at.slice()), list = [];
      function put(kind, d) {
        var at = spots.shift();
        if (!d || !at) return;
        var key = (kind === "boss" ? "ev_" : "lw_") + d.id;
        if (gone(key)) return;
        list.push(make(kind, d, at));
      }
      for (var i = 0; i < sp.low; i++) put("low", lows.shift());
      for (var j = 0; j < sp.boss; j++) put("boss", bosses.shift());
      cast[m] = list;
    });
  }
  build();

  function isNight() { var T = M.engine.mapTime; return T ? T.isNight() : false; }
  function here(info) { return isNight() ? cast[info.mapId] || [] : []; }

  // 지도에 세우기
  var baseAdd = Pet.addItems;
  // 밤에는 사람(마을 주민)이 집에 들어가고 귀신만 돌아다닌다: 주민 NPC 를 숨기고 말도 안 걸리게 칸 밖으로 치움
  // (펫·나비 퀘스트 강시·라이벌은 그대로)
  var hidden = [];
  function person(o) { return !/^(spirit_|pet_)/.test(String(o.id || "")); }
  Pet.addItems = function (items, player, follower, dt) {
    baseAdd(items, player, follower, dt);
    var night = isNight();
    for (var n = items.length - 1; n >= 0; n--) {
      var it = items[n];
      if (it.kind !== "npc" || !person(it.obj)) continue;
      if (night) {
        if (it.obj._hc == null) { it.obj._hc = it.obj.col; it.obj._hr = it.obj.row; it.obj.col = it.obj.row = -99; hidden.push(it.obj); }
        items.splice(n, 1);
      }
    }
    if (!night && hidden.length) {
      hidden.forEach(function (o) { o.col = o._hc; o.row = o._hr; o._hc = o._hr = null; });
      hidden = [];
    }
    var info = R.getInfo(), t = performance.now() / 1000;
    here(info).forEach(function (o, i) {
      o.near = Math.abs(info.col - o.col) <= 1 && Math.abs(info.row - o.row) <= 1;
      // 가만히 서서 두리번 (가끔 좌우를 봄), 가까이 오면 기술 자세로 위협
      var look = Math.floor(t / 2.5 + i) % 3;
      o.pose = o.near ? "action" : look === 0 ? "left" : look === 1 ? "front" : "right";
      o.lift = Math.abs(Math.sin(t * 2 + i)) * 3;
      items.push({ kind: "npc", y: o.py, obj: o });
    });
  };

  // ---------- 싸우기 창 ----------
  var ui = null, nameEl = null, current = null;
  function buildUi() {
    ui = document.createElement("div");
    ui.className = "v-spirit"; // 꾸미기는 css/village_ink.css
    ui.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:60;background:rgba(18,12,28,.94);" +
      "border:2px solid #b48cff;border-radius:14px;padding:10px 14px;color:#fff;font:700 15px sans-serif;display:none;" +
      "align-items:center;gap:10px;box-shadow:0 6px 24px rgba(0,0,0,.5);max-width:92vw";
    nameEl = document.createElement("span");
    var go = document.createElement("button");
    go.textContent = "싸우기";
    go.className = "v-spirit-go";
    go.style.cssText = "background:#ff5a5a;color:#fff;border:0;border-radius:10px;padding:8px 12px;font:900 15px sans-serif";
    var no = document.createElement("button");
    no.textContent = "피하기";
    no.className = "v-spirit-no";
    no.style.cssText = "background:#3a3050;color:#ddd;border:0;border-radius:10px;padding:8px 10px;font:700 14px sans-serif";
    go.onclick = function () { if (current) fight(current); };
    no.onclick = function () { if (current) current.skip = true; show(null); };
    ui.appendChild(nameEl);
    ui.appendChild(go);
    ui.appendChild(no);
    document.body.appendChild(ui);
  }
  function show(o) {
    if (!ui) buildUi();
    current = o;
    ui.style.display = o ? "flex" : "none";
    if (o) {
      ui.style.borderColor = o.color;
      nameEl.innerHTML = (o.kind === "boss" ? "대장 원귀 " : "하급 원귀 ") + "<b style='color:" + o.color + "'>" + o.name + "</b> 출몰!";
    }
  }
  // 지금 자리(지도·칸·시각)를 남겨 둔다 — 배틀·곡 플레이 등 어떤 이유로 마을을 떠나도 돌아오면 그 자리에서
  function saveSpot() {
    var info = R.getInfo();
    if (!restored || !info || !info.mapId || info.col < 0) return; // 아직 이전 자리로 돌아가기 전이면 덮어쓰지 않음
    try {
      window.localStorage.setItem(RKEY, JSON.stringify({ map: info.mapId, col: info.col, row: info.row,
        time: M.engine.mapFx ? M.engine.mapFx.getTime() : null, at: Date.now() }));
    } catch (e) {}
  }
  window.addEventListener("pagehide", saveSpot);
  function fight(o) {
    saveSpot();
    var mi = R.getInfo(); // 싸우는 곳(지도) → 배틀 배경 (도심 / 갈대밭)
    window.location.href = "./battle.html?from=field&" + (o.kind === "boss" ? "spirit=" : "low=") + encodeURIComponent(o.sid) + (mi && mi.mapId ? "&map=" + encodeURIComponent(mi.mapId) : "");
  }

  // 배틀에서 돌아오면 원래 지도·자리·시각으로
  var back = null;
  try { back = JSON.parse(window.localStorage.getItem(RKEY) || "null"); window.localStorage.removeItem(RKEY); } catch (e) {}
  // 예전엔 배틀(?village=1)에서 돌아올 때만 되살렸다 → 이제 곡 플레이·메뉴에서 돌아와도 (6시간 안에 남긴 자리면)
  var restored = !back || !back.map || (back.at && Date.now() - back.at > 6 * 3600 * 1000);

  function bubble(ctx, x, y, color, t) {
    y -= Math.abs(Math.sin(t * 5)) * 5;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = "#1a0f24";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 16, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = "900 15px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.fillText("!", x, y - 10);
    ctx.restore();
  }

  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    var TR = M.engine.mapTravel;
    if (!restored && TR && !TR.busy()) {
      restored = true;
      if (back.time != null && M.engine.mapFx) M.engine.mapFx.setTime(back.time);
      TR.jump(back.map, back.col, back.row, "down");
    }
    if (TR && TR.busy()) { show(null); return; }
    var info = R.getInfo(), t = performance.now() / 1000, near = null;
    here(info).forEach(function (o) {
      if (o.fade == null || o.fade > 0.6) bubble(ctx, o.px - info.camX, o.py - info.camY - o.h - 6, o.color, t);
      if (o.near && !o.skip) near = o;
      if (!o.near) o.skip = false;
    });
    var Q = M.engine.petQuest;
    if (Q && Q.talking()) near = null;
    if (near !== current) show(near);
  };

  M.engine.mapSpirits = { cast: cast, here: here, make: make, gone: gone };
})();
