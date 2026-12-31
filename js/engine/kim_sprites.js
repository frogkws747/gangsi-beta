/**
 * 주인공 김이단 그림(캐릭터 시트에서 잘라낸 것) — 순수 Canvas 2D
 * 마을(map_renderer)과 예전 부적 모드(stage_renderer)가 쓴다.
 * 그림을 받는 중이면 아무것도 안 그리고(발밑 그림자만), 받기에 실패했을 때만 draw() 가 false → 부르는 쪽이 예전 네모 그림을 그린다.
 *   front 앞 · back 뒤 · left 왼쪽 · right 오른쪽 · cast 부적 던지기 · portrait 얼굴 · full 전신
 *   walk_right_0~16 오른쪽 걷기 두 걸음 고리(17장, 왼쪽은 뒤집어 씀)
 * 알바생 고달배도 같은 방식으로 불러 마을 NPC 로 그린다 (M.engine.goSprites, M.engine.drawSpriteNpc).
 *   고달배: front back left right snap(폰 찍기) panic(당황해서 뛰기) portrait full
 *   백도사(라이벌) · 모산리 주민 9명(박영감 민우 지수 한사장 강반장 순자할매 철수삼촌 하린 태호)
 *   미미(첫 앨범 보상 펫, mimi_pet.js 가 움직임): front back left right dance sleepy portrait full
 */
(function () {
  var M = window.Moshan || (window.Moshan = {});
  M.engine = M.engine || {};
  var V = "?v=1";
  // 마을의 바라보는 방향 → 그림
  var BY_FACING = { down: "front", up: "back", left: "left", right: "right" };

  // 그림 받기: 화면이 찾는 그림은 바로, 나머지는 첫 화면이 다 뜬 뒤에 넷씩 조용히 (예전엔 270장을 한꺼번에 받아 첫 화면이 늦었음)
  var waiting = [], busy = 0, open = false;
  function pump() { while (open && busy < 4 && waiting.length) { if (waiting.shift()(done)) busy++; } }
  function done() { busy--; pump(); }
  function later() { setTimeout(function () { open = true; pump(); }, 500); }
  if (document.readyState === "complete") later(); else window.addEventListener("load", later);

  function makeSet(prefix, names, ver) {
    var img = {}, asked = {}, lost = {};
    function ask(n, cb) {
      if (asked[n] || names.indexOf(n) < 0) return false;
      asked[n] = true; var im = new Image();
      im.onload = function () { img[n] = im; if (cb) cb(); }; im.onerror = function () { lost[n] = true; if (cb) cb(); };
      im.src = "./assets/chars/" + prefix + n + ".webp" + (ver || V); return true;
    }
    names.forEach(function (n) { waiting.push(function (cb) { return ask(n, cb); }); }); pump();
    return {
    has: function (name) { if (!img[name]) ask(name); return !!img[name]; },
    image: function (name) { if (!img[name]) ask(name); return img[name] || null; },
    byFacing: function (facing) { return BY_FACING[facing] || "front"; },
    // (x, footY) = 발 밑 가운데. height = 그릴 키(논리 픽셀).
    draw: function (ctx, name, x, footY, height, opt) {
      var im = img[name];
      if (!im) { ask(name); return names.indexOf(name) >= 0 && !lost[name]; }
      opt = opt || {};
      var D = M.engine.dots, dot = D && opt.dot !== false ? D.person(im, height) : null; // 마을은 점 그림으로 (map_dots.js)
      var h = dot ? dot.height : height;
      var w = dot ? dot.width : (im.width / im.height) * h;
      var sy = dot ? 1 : opt.squash || 1; // 걸을 때 살짝 눌렸다 펴짐 (점 그림은 늘리면 점이 깨져서 그대로)
      ctx.save();
      ctx.translate(Math.round(x), Math.round(footY));
      if (opt.tilt) ctx.rotate(opt.tilt);
      if (opt.flip) ctx.scale(-1, 1); // 오른쪽 그림을 뒤집어 왼쪽으로
      ctx.scale(2 - sy, sy);
      if (dot) D.put(ctx, dot, opt); else { ctx.imageSmoothingEnabled = true; ctx.drawImage(im, -w / 2, -h, w, h); }
      ctx.restore();
      return true;
    }
    };
  }

  var KIM_WALK_FRAMES = 17;
  M.engine.kimSprites = makeSet("kim_idan_", ["front", "back", "left", "right", "cast", "portrait", "full"].concat(
    // 오른쪽 걷기 17장(두 걸음 고리). 받은 걷기 GIF 에서 tools/gif_walk/extract_gif.py 로 잘라 냄.
    Array.apply(null, Array(KIM_WALK_FRAMES)).map(function (_, i) { return "walk_right_" + i; })));
  M.engine.kimSprites.walkFrames = KIM_WALK_FRAMES;
  ["front", "right", "left", "back"].forEach(M.engine.kimSprites.has); // 주인공은 맨 먼저


  M.engine.goSprites = makeSet("go_dalbae_", ["front", "back", "left", "right", "snap", "panic", "portrait", "full"]);

  // 그림으로 그리는 마을 NPC (npc.sprite === "go" 면 고달배).
  // 가까이 오면 폰을 들고 찰칵(snap), 평소엔 바라보는 방향 그림으로 숨쉬듯 살짝 들썩인다.
  M.engine.mimiSprites = makeSet("mimi_", ["front", "back", "left", "right", "dance", "sleepy", "portrait", "full"]);
  M.engine.mimiGoldSprites = makeSet("mimi_gold_", ["front", "back", "left", "right", "dance", "sleepy", "portrait", "full"]); // S랭크 황금 옷
  M.engine.mimiSprites.has("front");
  M.engine.mimiSitSprites = makeSet("mimi_sit_", ["front", "breath", "blink", "action"]); // 당산나무 아래 무릎 안고 앉은 아기 미미 (도트 · pet_quest.js)
  var SETS = { go: "goSprites", mimi: "mimiSprites", mimi_gold: "mimiGoldSprites", mimi_sit: "mimiSitSprites", baek: "baekSprites" };
  // 라이벌 백도사: front back left right slash(목검) cast(부적) portrait full
  M.engine.baekSprites = makeSet("baek_", ["front", "back", "left", "right", "slash", "cast", "portrait", "full"]);
  // 모산리 주민 9명: front back left right action(가까이 가면 하는 동작) portrait full
  ["park", "minwoo", "jisoo", "han", "kang", "soonja", "chulsoo", "harin", "taeho", "nabi", "riri", "sora", "sora_q", "hwarang", "pangpang"].forEach(function (id) {
    var key = "res_" + id;
    M.engine[key] = makeSet(id + "_", ["front", "back", "left", "right", "action", "portrait"], id === "sora_q" ? "?v=4" : id === "sora" || id === "hwarang" || id === "pangpang" ? "?v=2" : V); // 소라: 새 그림 (sora_q = 보드 찾기 전, 보드 없는 그림)
    SETS[id] = key;
  });
  // 밤산 중턱 사람들(map_hikers.js): 스님 · 산 관리자 · 등산 커플(여·남) · 심마니 · 열혈 등산객
  //   front back left right action(동작1) action2(동작2) portrait
  ["monk", "ranger", "couple_f", "couple_m", "simmani", "hiker"].forEach(function (id) {
    var key = "field_" + id;
    M.engine[key] = makeSet(id + "_", ["front", "back", "left", "right", "action", "action2", "portrait"]);
    SETS[id] = key;
  });
  // 중앙역 도심 주민 21명(mosan_city_map.js npcs): 정면 그림 한 장씩, 모두 같은 키(h 92)로 그린다
  // sanit · fire 는 달빛동 재개발구역(mosan_moon_map.js)에 섬
  // 자리가 없어 뺀 7명(npc_waiting.js)을 새 마을에 쓸 때 여기에 다시 적는다: chef florist rider fitness mechanic police2 emt
  ["baker", "barista", "guide", "police", "mail", "books", "musician", "store", "barber", "pharma", "yoga",
   "tkd", "groomer", "dev", "office", "cleaner", "busker", "skater", "influencer", "dogwalker", "tourist",
   "sanit", "fire"].forEach(function (id) {
    var key = "city_" + id;
    M.engine[key] = makeSet(key + "_", ["front"]);
    SETS[key] = key;
  });
  // 나중에 생기는 그림 세트(정화한 원귀 펫 등)를 그때그때 불러오기
  M.engine.addSpriteSet = function (key, prefix, names) {
    if (SETS[key]) return;
    M.engine["set_" + key] = makeSet(prefix, names);
    SETS[key] = "set_" + key;
  };
  M.engine.drawSpriteNpc = function (ctx, sx, sy, npc) {
    var set = M.engine[SETS[npc.sprite]];
    if (!set) return false;
    var t = performance.now() / 1000;
    var D = M.engine.dots, idle = D && !npc.pose && !npc.near && npc.lift == null ? D.idle(npc, t) : null; // 가만히 서 있을 때 (map_dots.js)
    var name = npc.pose && set.has(npc.pose) ? npc.pose : npc.near && set.has("snap") ? "snap" : npc.near && set.has("action") ? "action" : idle && idle.pose && set.has(idle.pose) ? idle.pose : set.byFacing(npc.facing);
    var bob = npc.lift != null ? npc.lift : npc.near ? Math.abs(Math.sin(t * 9)) * 2 : Math.sin(t * 2.1 + npc.col) * 0.8;
    if (npc.fade != null) { ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, npc.fade)); } // 스르르 나타나기·사라지기 (map_haunt.js)
    if (idle) bob = 0; // 발은 땅에 붙이고 윗몸만 숨쉬게
    var ok = set.draw(ctx, name, sx, sy + 4 - bob, (npc.h || (npc.near && !D ? 100 : 98)) * (D ? D.tall(npc.sprite, name) : 1),
      { squash: npc.squash || 1 + Math.sin(t * 2.1) * 0.006, tilt: npc.tilt || 0, breath: idle ? idle.breath : 0, turn: idle ? idle.turn : 0, neck: /^city_/.test(npc.sprite) ? 0.36 : 0.46 });
    if (npc.fade != null) ctx.restore();
    if (ok && npc.near && npc.sprite === "go") { // 찰칵 플래시
      var f = (t * 1.3) % 1;
      if (f < 0.12) {
        ctx.save();
        ctx.globalAlpha = (0.12 - f) / 0.12 * 0.8;
        ctx.fillStyle = "#fff8d0";
        ctx.beginPath(); ctx.arc(sx - 24, sy - 62, 10 + f * 120, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    if (ok && npc.zzz) { // 졸 때 z 가 둥실
      ctx.save();
      ctx.font = "bold 13px sans-serif";
      ctx.fillStyle = "#e8f0ff";
      for (var z = 0; z < 2; z++) {
        var k = (t * 0.6 + z * 0.5) % 1;
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9;
        ctx.fillText("z", sx + 14 + k * 12, sy - (npc.h || 98) - 2 - k * 20);
      }
      ctx.restore();
    }
    return ok;
  };
})();
