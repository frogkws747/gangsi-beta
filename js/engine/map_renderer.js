/**
 * 모산리 시작 마을 도트 맵 렌더러 (방식 A: 통짜 베이스 + 동일 좌표 0px 오버레이) — v3
 * 렌더: base(.webp→.png 폴백) → riverRipples 도트 반짝임 → Y정렬 캐릭터/NPC(발바닥 Bottom-Center)
 *       → overlay(.webp→.png 폴백, 지붕·홍살문·당산나무 뒤 가림)
 * 카메라: 540×960 논리 해상도에서 김이단 추적 + 맵 경계(1530×2720) 클램핑
 * 이동: 탭 목적지 BFS 격자 이동 + 드래그 + 키보드 방향키, collisionGrid(1·3 차단 / 0·2·4 통과)
 */
(function () {
  var cfg = window.Moshan.config;
  var W = cfg.LOGICAL_WIDTH;
  var H = cfg.LOGICAL_HEIGHT;
  var TILE = 85;
  var STEP_SEC = 0.26;
  var REPEAT_SEC = 0.2;
  var VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var KEYMAP = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    w: "up", a: "left", s: "down", d: "right", W: "up", A: "left", S: "down", D: "right", KeyW: "up", KeyA: "left", KeyS: "down", KeyD: "right" // Key* = 한글 자판이어도 그 자리
  };
  // 장소·NPC 안내 대사 (탭/접촉 시 토스트)
  var LINES = {
    npc_neighbor_office: "동네 아주머니 · \"출장소 앞에서 또 서성이는구먼. 붓놀림보다 손맛이라더니, 이단이 네 손이 요즘 야무지더라?\"",
    npc_elder_road: "모산리 어르신 · \"당산나무 그늘엔 해 진 뒤에 함부로 들어가지 말게. 밤산에서 내려온 것들이 그 그늘을 좋아하거든.\"",
    npc_go_dalbae: "알바생 고달배 · \"찰칵! 사장님 부적 쓰는 거 찍어서 올리면 조회수 대박이에요. 수익은 반반, 아니 칠삼으로… 제가 칠이요.\"",
    npc_east_runner: "편의점 단골 · \"이 시간엔 24시 편의점 야식이 다 나가요. 새벽 조 출근이면 미리 사 두는 게 좋아요.\"",
    nightMountain: "밤산 출몰지 입구 · 안개가 자욱하다. (강시 출몰지는 다음 판에서 열린다)",
    moshanOffice: "모산파 출장소 · 정통파 도사들의 감시 거점. 문패 옆에 '이단 출입 금지' 팻말이 걸려 있다.",
    convStore: "24시 편의점 · 딩동. 계산대 너머로 졸린 눈의 알바생이 고개를 끄덕인다.",
    pawnShop: "전당포 · 유리창에 '부적·엽전 매입' 스티커가 붙어 있다.",
    hardwareShop: "철물점 · 붓과 먹, 횃불까지 다 있다. 주인은 보이지 않는다."
  };
  var map = null, hooks = {}, el = {};
  var baseImg = null, overlayImg = null, baseFail = false, overlayFail = false, lowImg = null; // lowImg: 1/10 크기 미리보기(몇 KB)
  var time = 0, gridOn = false, secretFound = false, secretTimer = 0, toastTimer = 0, bound = false;
  var cam = { x: 0, y: 0 };
  var player = null, follower = null, rival = null, npcs = [], trail = [];
  var keyDir = null, held = [], repeatWait = 0, drag = null, guide = null;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function tileX(col) { return col * TILE + TILE * 0.5; }
  function tileY(row) { return row * TILE + TILE * 0.62; }
  function inMap(c, r) { return c >= 0 && r >= 0 && c < map.cols && r < map.rows; }
  function cellAt(c, r) {
    if (!inMap(c, r)) return "1";
    return (map.collisionGrid[r] || "").charAt(c) || "1";
  }
  function walkable(c, r) {
    var t = cellAt(c, r);
    return t === "0" || t === "2" || t === "4";
  }
  function box(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  function bx(ctx, x, y, w, h, c) {
    ctx.fillStyle = c; ctx.fillRect(x, y, w, h);
    if (w > 7 && h > 7) { ctx.strokeStyle = "rgba(26,17,10,0.5)"; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
  }
  function doc(id) { return document.getElementById(id); }
  // ── 에셋 로딩 (webp 1순위, 실패 시 png 폴백, 둘 다 없으면 안전 렌더) ──
  function loadImage(path, ok, fail) {
    var img = new Image();
    img.onload = function () { ok(img); };
    img.onerror = function () { fail(); };
    img.src = path;
  }
  function loadLayers() {
    var a = map.assets || {};
    // 느린 회선: 큰 지도(약 900KB)가 오기 전에 작은 미리보기(○○_base_low.webp)를 먼저 흐릿하게 깐다
    var want = map;
    if (/_base\.webp/.test(a.baseImage || "")) loadImage(a.baseImage.replace(/_base\.webp(\?.*)?$/, "_base_low.webp?v=1"), function (img) { if (map === want) lowImg = img; }, function () {});
    // 늦게 온 그림은 그 지도일 때만 쓴다 (마을 그림이 산 정상으로 넘어간 뒤에 도착해 덮어쓰던 버그)
    function mine(f) { return function (img) { if (map === want) f(img); }; }
    var dot = window.Moshan.engine.dots.src; // 점 지도(assets/pixel/maps) 먼저, 못 받으면 원래 지도
    function first(path, ok, fail) { loadImage(dot(path || ""), ok, function () { loadImage(path, ok, fail); }); }
    first(a.baseImage, mine(function (img) { baseImg = img; }), mine(function () {
      if (!a.baseFallbackPng) { baseFail = true; return; }
      loadImage(a.baseFallbackPng, mine(function (img) { baseImg = img; }), mine(function () { baseFail = true; }));
    }));
    first(a.overlayImage, mine(function (img) { overlayImg = img; }), mine(function () {
      if (!a.overlayFallbackPng) { overlayFail = true; return; }
      loadImage(a.overlayFallbackPng, mine(function (img) { overlayImg = img; }), mine(function () { overlayFail = true; }));
    }));
  }

  // ── 초기화 / 리셋 ──
  function init(mapData, callbacks) {
    if (map) return;
    map = mapData;
    hooks = callbacks || {};
    var ids = { ui: "village-ui", exit: "village-exit", grid: "village-grid", toast: "village-toast",
      dialog: "village-dialog", dialogText: "village-dialog-text", fight: "village-fight",
      retreat: "village-retreat", secret: "village-secret" };
    for (var k in ids) el[k] = doc(ids[k]);
    bindDom();
    reset();
    loadLayers();
  }
  function reset() {
    var sp = map.spawns.player, st = map.spawns.starterJiangshi, rv = map.spawns.tutorialRival;
    player = { col: sp.col, row: sp.row, px: tileX(sp.col), py: tileY(sp.row),
      facing: sp.facing || "right", step: null, path: [], walk: 0 };
    follower = null; // 예전 '스타터 강시'는 뺐다 — 이제 펫 미미(mimi_pet.js)가 김이단을 따라온다 (st 는 안 씀)
    rival = { col: rv.col, row: rv.row, px: tileX(rv.col), py: tileY(rv.row),
      facing: rv.facing || "left", cleared: rivalBeaten(), alert: false, armed: true };
    npcs = (map.npcs || []).map(mkNpc);
    trail = [{ col: player.col, row: player.row }];
    secretFound = false;
    secretTimer = 0;
    stopKeys();
    drag = null;
    guide = null;
    setCamImmediate();
    closeDialog();
    hideToast();
    if (el.secret) el.secret.classList.add("hidden");
  }
  function mkNpc(n) { return { id: n.id, name: n.name, role: n.role, col: n.col, row: n.row, px: n.x || tileX(n.col), py: n.y || tileY(n.row), facing: n.facing || "down", near: false, sprite: n.sprite, line: n.line, h: n.h }; }
  // 다른 지도로 건너가기(map_travel 이 부른다): 지도마다 라이벌·NPC 상태를 기억해 두고 김이단·강시를 도착 칸에 세운다
  var saved = {};
  // 막힌 칸(벽·건물)에 서 있게 되면 가장 가까운 걸을 수 있는 칸으로 (어떤 이유로든 갇히지 않게)
  function nearestWalkable(c, r) {
    if (walkable(c, r)) return [c, r];
    var seen = {}, q = [[Math.max(0, Math.min(map.cols - 1, c)), Math.max(0, Math.min(map.rows - 1, r))]];
    seen[q[0][0] + "," + q[0][1]] = 1;
    for (var i = 0; i < q.length; i++) {
      var p = q[i];
      if (walkable(p[0], p[1])) return p;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var k = (p[0] + d[0]) + "," + (p[1] + d[1]);
        if (!seen[k] && inMap(p[0] + d[0], p[1] + d[1])) { seen[k] = 1; q.push([p[0] + d[0], p[1] + d[1]]); }
      });
    }
    var sp = (map.spawns && map.spawns.player) || { col: c, row: r };
    return [sp.col, sp.row];
  }
  function unstick() {
    var p = nearestWalkable(player.col, player.row);
    if (p[0] === player.col && p[1] === player.row) return;
    player.col = p[0]; player.row = p[1]; player.px = tileX(p[0]); player.py = tileY(p[1]); player.step = null; player.path = [];
    if (follower) { follower.col = p[0]; follower.row = p[1]; follower.px = player.px; follower.py = player.py; follower.step = null; }
    trail = [{ col: p[0], row: p[1] }, { col: p[0], row: p[1] }];
  }
  function travel(next, c, r, face) {
    saved[map.id] = { rival: rival, npcs: npcs, secret: secretFound };
    var sv = saved[next.id] || {}, fr = r + (face === "down" ? -1 : 1);
    map = next; rival = sv.rival || null; secretFound = !!sv.secret; npcs = sv.npcs || (map.npcs || []).map(mkNpc);
    var ok = nearestWalkable(c, r); c = ok[0]; r = ok[1]; fr = r + (face === "down" ? -1 : 1);
    baseImg = overlayImg = lowImg = null; baseFail = overlayFail = false; guide = null; stopKeys();
    player.col = c; player.row = r; player.px = tileX(c); player.py = tileY(r); player.step = null; player.path = []; player.facing = face || "up";
    if (!walkable(c, fr)) fr = r; if (follower) { follower.col = c; follower.row = fr; follower.px = tileX(c); follower.py = tileY(fr); follower.step = null; follower.facing = player.facing; }
    trail = [{ col: c, row: fr }, { col: c, row: r }]; setCamImmediate(); loadLayers(); showToast(map.enterLine || map.name);
  }
  function setCamImmediate() {
    cam.x = clamp(player.px - W / 2, 0, Math.max(0, map.width - W));
    cam.y = clamp(player.py - H * 0.58, 0, Math.max(0, map.height - H));
  }

  // ── 격자 이동 ──
  function startStep(obj, dc, dr) {
    if (!obj || obj.step || Math.abs(dc) + Math.abs(dr) !== 1) return false;
    var nc = obj.col + dc, nr = obj.row + dr;
    obj.facing = dc > 0 ? "right" : dc < 0 ? "left" : dr > 0 ? "down" : "up";
    if (!walkable(nc, nr)) return false;
    obj.step = { tc: nc, tr: nr, fx: obj.px, fy: obj.py, tx: tileX(nc), ty: tileY(nr), t: 0 };
    return true;
  }
  function advance(obj, dt) {
    var s = obj.step;
    if (!s) return false;
    s.t = Math.min(1, s.t + dt / STEP_SEC);
    obj.px = s.fx + (s.tx - s.fx) * s.t;
    obj.py = s.fy + (s.ty - s.fy) * s.t;
    if (s.t < 1) return false;
    obj.col = s.tc;
    obj.row = s.tr;
    obj.px = s.tx;
    obj.py = s.ty;
    obj.step = null;
    return true;
  }
  function stopKeys() { keyDir = null; held = []; }
  function updatePlayer(dt) {
    if (!player.step && !walkable(player.col, player.row)) unstick();
    if (player.step) {
      var ox = player.px, oy = player.py;
      var arrived = advance(player, dt);
      player.walk += Math.abs(player.px - ox) + Math.abs(player.py - oy); // 걸은 거리 → 걸음 고리
      if (arrived) onArrive();
      return;
    }
    if (player.path.length) {
      var next = player.path[0];
      var man = Math.abs(next.col - player.col) + Math.abs(next.row - player.row);
      if (man === 0) { player.path.shift(); return; }
      if (man !== 1) { player.path.length = 0; return; }
      if (startStep(player, next.col - player.col, next.row - player.row)) player.path.shift();
      return;
    }
    if (keyDir && repeatWait <= 0 && !(window.GangsiNav && window.GangsiNav.open())) { // 창이 뜨면 누르고 있어도 멈춤
      startStep(player, VEC[keyDir][0], VEC[keyDir][1]);
      repeatWait = REPEAT_SEC;
    }
  }

  // 스타터 강시: 김이단이 방금 떠난 칸으로 깡총 따라온다
  function updateFollower(dt) {
    if (!follower) return;
    if (follower.step) {
      advance(follower, dt);
      follower.hop = follower.step ? follower.step.t : 1;
      return;
    }
    follower.hop = 0;
    var target = trail.length >= 2 ? trail[trail.length - 2] : null;
    if (!target || (follower.col === target.col && follower.row === target.row)) return;
    var dc = target.col - follower.col, dr = target.row - follower.row;
    if (Math.abs(dc) + Math.abs(dr) > 1) {
      if (Math.abs(dc) >= Math.abs(dr)) { dr = 0; dc = dc > 0 ? 1 : -1; }
      else { dc = 0; dr = dr > 0 ? 1 : -1; }
    }
    startStep(follower, dc, dr);
  }
  function onArrive() {
    trail.push({ col: player.col, row: player.row });
    if (trail.length > 40) trail.shift();
    guide = null;
    var portal = portalAt(player.col, player.row);
    var TR = window.Moshan.engine.mapTravel;
    if (portal && !(TR && TR.go(portal))) showToast(LINES[portal.id] || portal.name);
    updateNpcNear();
    checkSecret();
    checkRival();
  }

  // ── 상호작용 ──
  function portalAt(c, r) {
    var list = map.portals || [];
    for (var i = 0; i < list.length; i++) {
      var tiles = list[i].tiles || [];
      for (var j = 0; j < tiles.length; j++) if (tiles[j][0] === c && tiles[j][1] === r) return list[i];
    }
    return null;
  }
  function npcAt(x, y) { // 누른 자리가 주민 몸(발끝~머리)에 닿았나. 주민은 인도처럼 칸에서 벗어난 자리(x, y)에도 선다
    for (var i = 0; i < npcs.length; i++) if (Math.abs(npcs[i].px - x) < 36 && y < npcs[i].py + 16 && y > npcs[i].py - (npcs[i].h || 98)) return npcs[i];
    return null;
  }
  function updateNpcNear() {
    var near = null, best = 1e9; // 여럿이 나란히 서 있으면 가장 가까운 사람이 말한다
    for (var i = 0; i < npcs.length; i++) {
      var n = npcs[i], d = Math.abs(n.px - player.px) + Math.abs(n.py - player.py);
      if (Math.abs(n.col - player.col) <= 1 && Math.abs(n.row - player.row) <= 1 && d < best) { near = n; best = d; }
    }
    for (var k = 0; k < npcs.length; k++) {
      if (npcs[k] === near && !npcs[k].near) { npcs[k].near = true; showToast(npcs[k].line || LINES[npcs[k].id] || npcs[k].name); }
      if (npcs[k] !== near) npcs[k].near = false;
    }
  }
  function inTrigger(c, r) {
    var rv = map.spawns.tutorialRival;
    return (rv.triggerCols || []).indexOf(c) >= 0 && (rv.triggerRows || []).indexOf(r) >= 0;
  }
  function checkRival() {
    var Rw = window.GangsiLab && window.GangsiLab.rewards; // 첫 앨범(미미의 노래) 전엔 백도사가 길을 막지 않는다 — 처음엔 대결보다 첫 노래부터
    if (!rival || rival.cleared || (Rw && !Rw.has("mimi"))) return;
    if (!inTrigger(player.col, player.row)) { rival.armed = true; return; }
    if (!rival.armed || dialogOpen()) return;
    rival.armed = false;
    rival.alert = true;
    openDialog();
  }
  function checkSecret() {
    if (secretFound) return;
    var eggs = map.easterEggs || [];
    for (var i = 0; i < eggs.length; i++) {
      if (eggs[i].col === player.col && eggs[i].row === player.row) {
        secretFound = true;
        secretTimer = 4.2;
        if (el.secret) el.secret.classList.remove("hidden");
        if (hooks.onSecret) hooks.onSecret(eggs[i]);
        return;
      }
    }
  }
  function retreatOneStep() {
    var dc = player.col <= rival.col ? -1 : 1;
    if (startStep(player, dc, 0) || startStep(player, 0, 1)) return;
    startStep(player, 0, -1);
  }
  function finishRival(result) {
    if (!rival) return;
    rival.alert = false;
    if (result === "win") {
      rival.cleared = true;
      showToast("백도사를 이겼다! 이제 마을 길이 열렸다.");
    } else {
      rival.cleared = false;
      rival.armed = false;
      retreatOneStep();
      showToast("백도사에게 졌다… 한 걸음 물러났다. 다시 다가가면 또 붙을 수 있다.");
    }
  }

  // ── BFS 경로 탐색 (막힌 칸을 탭하면 3×3 안의 걸을 수 있는 칸을 목적지로) ──
  function findPath(sc, sr, gc, gr) { return window.Moshan.engine.mapPath(map.cols, walkable, sc, sr, gc, gr); } // map_path.js
  function updateCamera(dt) {
    var k = Math.min(1, dt * 9);
    cam.x += (clamp(player.px - W / 2, 0, Math.max(0, map.width - W)) - cam.x) * k;
    cam.y += (clamp(player.py - H * 0.58, 0, Math.max(0, map.height - H)) - cam.y) * k;
  }

  // ── 도트 캐릭터 (발바닥 Bottom-Center 앵커 + 은은한 타원 그림자) ──
  function drawShadow(ctx, sx, sy, rx) {
    ctx.fillStyle = "rgba(0,0,0,0.26)";
    ctx.beginPath();
    ctx.ellipse(sx, sy - 2, rx, rx * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  var WALK_CYCLE_PX = 85; // 걷기 그림 한 바퀴(두 걸음)에 걷는 거리(논리 픽셀) = 한 칸. 보폭에 맞춰 발이 덜 미끄러지게
  function drawKim(ctx, sx, sy, facing, moving) {
    if (window.Moshan.engine.dots.idan(ctx, sx, sy + 5, facing, moving, (player.walk / WALK_CYCLE_PX) % 1)) return; // 명상수련의 도트 이단
    var KS = window.Moshan.engine.kimSprites;
    if (KS && moving && (facing === "right" || facing === "left")) {
      var n = KS.walkFrames;
      var wf = "walk_right_" + (Math.floor(player.walk / WALK_CYCLE_PX * n) % n);
      if (KS.has(wf) && KS.draw(ctx, wf, sx, sy + 4, 104, { flip: facing === "left" })) return;
    }
    if (KS) {
      var ph = time * 13;
      var hop = moving ? Math.abs(Math.sin(ph)) * 4 : Math.sin(time * 2.2) * 0.8; // 걸음 통통 / 서 있으면 숨쉬기
      var opt = { squash: moving ? 1 - Math.abs(Math.cos(ph)) * 0.03 : 1, tilt: moving ? Math.sin(ph) * 0.03 : 0 };
      if (KS.draw(ctx, KS.byFacing(facing), sx, sy + 4 - hop, 104, opt)) return;
    }
    var sw = moving ? Math.sin(time * 13) * 4 : 0;
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    if (facing === "left") ctx.scale(-1, 1);
    bx(ctx, -13 + sw * 0.6, -6, 11, 6, "#241c14"); bx(ctx, 2 - sw * 0.6, -6, 11, 6, "#241c14");
    bx(ctx, -12 + sw * 0.6, -27, 10, 22, "#22467c"); bx(ctx, 2 - sw * 0.6, -27, 10, 22, "#22467c");
    bx(ctx, -15, -58, 30, 33, "#f4f2ec");
    bx(ctx, -22, -56, 8, 27, "#e8bc35"); bx(ctx, 14, -56, 8, 27, "#e8bc35");
    bx(ctx, -15, -33, 30, 5, "#c62b22");
    bx(ctx, -13, -84, 26, 27, "#f1c7a4");
    bx(ctx, -14, -93, 28, 12, "#231c18");
    bx(ctx, -16, -85, 4, 15, "#231c18"); bx(ctx, 12, -85, 4, 15, "#231c18");
    bx(ctx, -8, -74, 5, 5, "#241a12"); bx(ctx, 3, -74, 5, 5, "#241a12");
    bx(ctx, -11, -65, 5, 3, "rgba(214,110,90,0.5)"); bx(ctx, 6, -65, 5, 3, "rgba(214,110,90,0.5)");
    ctx.restore();
  }
  function drawStarterJiangshi(ctx, sx, sy, facing, hop) {
    var lift = hop > 0 ? Math.abs(Math.sin(hop * Math.PI)) * 15 : 0;
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy - lift));
    if (facing === "left") ctx.scale(-1, 1);
    if (hop > 0) ctx.rotate(Math.sin(hop * Math.PI * 2) * 0.06);
    bx(ctx, -12, -6, 10, 6, "#2b2018"); bx(ctx, 2, -6, 10, 6, "#2b2018");
    bx(ctx, -15, -46, 30, 36, "#3e6b5a");
    bx(ctx, -26, -44, 12, 9, "#3e6b5a");
    bx(ctx, 14, -44, 12, 9, "#3e6b5a");
    bx(ctx, -15, -28, 30, 5, "#e3b948");
    bx(ctx, -12, -70, 24, 25, "#dfe6d2");
    bx(ctx, -7, -75, 14, 20, "#f3c84c");
    ctx.strokeStyle = "#b92820";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-7, -75, 14, 20);
    bx(ctx, -2, -68, 4, 9, "#c62b22");
    bx(ctx, -8, -62, 4, 4, "#1d1a16");
    bx(ctx, 4, -62, 4, 4, "#1d1a16");
    bx(ctx, -14, -80, 28, 6, "#2f4a63");
    ctx.restore();
  }
  function drawRival(ctx, sx, sy, facing) {
    var E = window.Moshan.engine; if (E.drawSpriteNpc && E.drawSpriteNpc(ctx, sx, sy, { sprite: "baek", facing: facing, col: 3, h: 104, pose: rival.alert ? "cast" : null })) return; ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    if (facing === "left") ctx.scale(-1, 1);
    bx(ctx, -14, -7, 12, 7, "#221a18");
    bx(ctx, 3, -7, 12, 7, "#221a18");
    bx(ctx, -17, -62, 34, 55, "#3b2a4c");
    bx(ctx, -24, -60, 9, 30, "#5a3a6e");
    bx(ctx, 15, -60, 9, 30, "#5a3a6e");
    bx(ctx, -17, -38, 34, 6, "#c8332a");
    bx(ctx, -3, -62, 6, 24, "#c8332a");
    bx(ctx, -13, -88, 26, 27, "#efd9c4");
    bx(ctx, -14, -95, 28, 9, "#1b1410");
    bx(ctx, -30, -93, 60, 6, "#1b1410");
    bx(ctx, -30, -87, 60, 4, "#c8332a");
    bx(ctx, -9, -78, 6, 4, "#241a12"); bx(ctx, 4, -78, 6, 4, "#241a12");
    bx(ctx, -8, -66, 17, 3, "#c8332a");
    ctx.restore();
  }
  function drawNpc(ctx, sx, sy, npc) {
    if (npc.sprite && window.Moshan.engine.drawSpriteNpc && window.Moshan.engine.drawSpriteNpc(ctx, sx, sy, npc)) return;
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    if (npc.role === "lore") {
      bx(ctx, -15, -50, 30, 44, "#cfc7b4");
      bx(ctx, -15, -26, 30, 6, "#8d8574");
      bx(ctx, -11, -72, 22, 23, "#efd9c4");
      bx(ctx, -6, -56, 12, 16, "#d8d2c4");
      bx(ctx, -9, -62, 4, 3, "#3a332b"); bx(ctx, 5, -62, 4, 3, "#3a332b");
      bx(ctx, 13, -68, 4, 62, "#7a5230");
    } else if (npc.role === "side_request") {
      bx(ctx, -15, -48, 30, 42, "#2f4a72");
      bx(ctx, -15, -30, 30, 5, "#e6e2d4");
      bx(ctx, -11, -70, 22, 23, "#efd9c4");
      bx(ctx, -14, -74, 28, 8, "#1f2c44");
      bx(ctx, -18, -71, 36, 4, "#1f2c44");
      bx(ctx, -9, -60, 4, 3, "#243040");
      bx(ctx, 5, -60, 4, 3, "#243040");
      bx(ctx, 14, -36, 10, 14, "#b8452f");
    } else {
      bx(ctx, -15, -52, 30, 46, "#8c3a3a");
      bx(ctx, -17, -28, 34, 22, "#37543f");
      bx(ctx, -11, -72, 22, 21, "#efd9c4");
      bx(ctx, -12, -78, 24, 8, "#241a12");
      bx(ctx, -4, -90, 8, 12, "#241a12");
      bx(ctx, -8, -63, 4, 3, "#241a12");
      bx(ctx, 5, -63, 4, 3, "#241a12");
    }
    ctx.restore();
  }

  // ── 레이어 ──
  // 큰 지도가 오기 전 화면(흐린 미리보기 · 이름 · 스피너) → map_loading.js
  function loadState() { return { W: W, H: H, map: map, lowImg: lowImg, baseFail: baseFail, time: time }; }
  function drawLoadingGround(ctx, cx, cy) { window.Moshan.engine.mapLoading.ground(ctx, cx, cy, loadState()); }
  function drawLoadingLabel(ctx) { window.Moshan.engine.mapLoading.label(ctx, loadState()); }
  function drawRipples(ctx, cx, cy) {
    var list = map.riverRipples || [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var sx = p.x - cx, sy = p.y - cy;
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
      var a = Math.sin(time * 1.8 + p.phase);
      if (a < 0.15) continue;
      ctx.fillStyle = "rgba(220,246,255," + (a * 0.7).toFixed(3) + ")";
      var bx = Math.round(sx), by = Math.round(sy);
      ctx.fillRect(bx - 10, by, 7, 3);
      ctx.fillRect(bx + 3, by, 7, 3);
      ctx.fillRect(bx - 3, by - 5, 6, 3);
      ctx.fillRect(bx - 3, by + 5, 6, 3);
    }
  }
  function drawSecretSparkle(ctx, cx, cy) {
    if (!secretFound) return;
    var eggs = map.easterEggs || [];
    if (!eggs.length) return;
    var sx = tileX(eggs[0].col) - cx, sy = tileY(eggs[0].row) - cy;
    for (var i = 0; i < 6; i++) {
      var a = Math.max(0, Math.sin(time * 2.4 + i * 1.27));
      if (a < 0.12) continue;
      ctx.fillStyle = "rgba(255,226,120," + (a * 0.95).toFixed(2) + ")";
      ctx.fillRect(Math.round(sx + Math.cos(i * 1.9) * 30) - 2, Math.round(sy + Math.sin(i * 2.7) * 20) - 8, 4, 4);
    }
  }
  function drawAlertBubble(ctx, sx, sy) {
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy - Math.abs(Math.sin(time * 4.5)) * 6));
    ctx.fillStyle = "#d92f26";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-15, -40, 30, 34, 8);
    else ctx.rect(-15, -40, 30, 34);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -7);
    ctx.lineTo(6, -7);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff6e0";
    ctx.font = "900 26px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, -13);
    ctx.restore();
  }
  function drawGuide(ctx, cx, cy) {
    if (!guide) return;
    ctx.strokeStyle = "rgba(255,226,120,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(tileX(guide.col) - cx, tileY(guide.row) - cy - 6, 20, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  function drawGrid(ctx, cx, cy) {
    var c0 = Math.floor(cx / TILE), r0 = Math.floor(cy / TILE);
    var c1 = c0 + Math.ceil(W / TILE) + 1, r1 = r0 + Math.ceil(H / TILE) + 1;
    for (var r = r0; r < r1; r++) {
      for (var c = c0; c < c1; c++) {
        if (!inMap(c, r)) continue;
        var x = c * TILE - cx, y = r * TILE - cy, t = cellAt(c, r);
        if (t === "1") box(ctx, x, y, TILE, TILE, "rgba(255,64,64,0.26)");
        else if (t === "3") box(ctx, x, y, TILE, TILE, "rgba(64,120,255,0.30)");
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, TILE, TILE);
      }
    }
    box(ctx, player.col * TILE - cx, player.row * TILE - cy, TILE, TILE, "rgba(255,226,120,0.30)");
    ctx.strokeStyle = "rgba(255,226,120,0.95)";
    ctx.lineWidth = 2;
    ctx.strokeRect(player.col * TILE - cx + 1, player.row * TILE - cy + 1, TILE - 2, TILE - 2);
  }

  // ── 프레임 업데이트 + 렌더 ──
  function render(ctx, dt) {
    if (!map) return; W = cfg.VIEW_W || W; H = cfg.VIEW_H || H; // 가로 화면이면 넓어짐 (village_land.js)
    time += dt;
    repeatWait = Math.max(0, repeatWait - dt);
    if (toastTimer > 0 && (toastTimer -= dt) <= 0) hideToast();
    if (secretTimer > 0 && (secretTimer -= dt) <= 0 && el.secret) el.secret.classList.add("hidden");
    if (!dialogOpen()) updatePlayer(dt);
    updateFollower(dt);
    updateCamera(dt);

    var cx = Math.round(cam.x), cy = Math.round(cam.y);
    ctx.clearRect(0, 0, W, H);
    if (baseImg) window.Moshan.engine.dots.map(ctx, baseImg, cx, cy, W, H, map.width);
    else drawLoadingGround(ctx, cx, cy);

    drawRipples(ctx, cx, cy);
    drawSecretSparkle(ctx, cx, cy);

    var items = [{ kind: "player", y: player.py, obj: player }];
    if (follower) items.push({ kind: "follower", y: follower.py, obj: follower });
    if (rival) items.push({ kind: "rival", y: rival.py, obj: rival });
    for (var i = 0; i < npcs.length; i++) items.push({ kind: "npc", y: npcs[i].py, obj: npcs[i] });
    if (window.Moshan.engine.mapPet) window.Moshan.engine.mapPet.addItems(items, player, follower, dt);
    items.sort(function (a, b) { return a.y - b.y; });

    for (var k = 0; k < items.length; k++) {
      var it = items[k], sx = it.obj.px - cx, sy = it.obj.py - cy;
      if (sx < -70 || sx > W + 70 || sy < -140 || sy > H + 90) continue;
      drawShadow(ctx, sx, sy, it.kind === "player" ? 16 : 14);
      if (it.kind === "player") drawKim(ctx, sx, sy, player.facing, !!player.step);
      else if (it.kind === "follower") drawStarterJiangshi(ctx, sx, sy, follower.facing, follower.hop);
      else if (it.kind === "rival") drawRival(ctx, sx, sy, rival.facing);
      else drawNpc(ctx, sx, sy, it.obj);
    }

    if (overlayImg) window.Moshan.engine.dots.map(ctx, overlayImg, cx, cy, W, H, map.width);

    drawGuide(ctx, cx, cy);
    if (rival && rival.alert) drawAlertBubble(ctx, rival.px - cx, rival.py - cy - 120);
    if (gridOn) drawGrid(ctx, cx, cy);
    if (!baseImg) drawLoadingLabel(ctx);
  }

  // ── DOM UI (토스트 · 라이벌 대사창 · 비밀 알림 · DEV 격자) ──
  function showToast(text) { if (el.toast) { el.toast.textContent = text; el.toast.classList.remove("hidden"); toastTimer = 3.0; } }
  function hideToast() { if (el.toast) el.toast.classList.add("hidden"); toastTimer = 0; }
  function dialogOpen() { return !!(el.dialog && !el.dialog.classList.contains("hidden")); }
  function openDialog() {
    if (!el.dialog) return;
    if (el.dialogText) {
      el.dialogText.innerHTML = "어이, 파문당한 이단 놈. <b>부적 한 장 제대로 못 그으면서</b> 마을을 어슬렁거릴 셈이야?<br />" +
        "여기서 나랑 한 판. 이기면 이 길은 깔끔하게 비켜 주지.";
    }
    el.dialog.classList.remove("hidden");
  }
  function closeDialog() { if (el.dialog) el.dialog.classList.add("hidden"); }
  function setGrid(v) {
    gridOn = !!v;
    if (el.grid) {
      el.grid.classList.toggle("on", gridOn);
      el.grid.setAttribute("aria-pressed", gridOn ? "true" : "false");
    }
  }
  function bindDom() {
    if (bound) return;
    bound = true;
    if (el.exit) el.exit.addEventListener("click", function () {
      closeDialog();
      hideToast();
      if (hooks.onExit) hooks.onExit();
    });
    if (el.grid) el.grid.addEventListener("click", function () { setGrid(!gridOn); });
    if (el.fight) el.fight.addEventListener("click", function () {
      closeDialog();
      rival.alert = false;
      if (hooks.onRivalAccept) hooks.onRivalAccept();
    });
    if (el.retreat) el.retreat.addEventListener("click", function () {
      closeDialog();
      rival.alert = false;
      retreatOneStep();
      showToast("백도사를 피해 한 걸음 물러났다. 다시 다가가면 또 붙을 수 있다.");
    });
    bindCanvas();
    bindKeys();
  }

  // ── 입력: 탭(경로 이동) · 드래그(방향 이동) · 키보드 방향키 ──
  function toLogical(canvas, e) {
    var rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (W / Math.max(1, rect.width)), y: (e.clientY - rect.top) * (H / Math.max(1, rect.height)) };
  }
  function bindCanvas() {
    var canvas = doc("game-canvas");
    if (!canvas) return;
    canvas.addEventListener("pointerdown", function (e) {
      if (window.Moshan.state.phase !== "village") return;
      var pt = toLogical(canvas, e);
      drag = { lx: pt.x, ly: pt.y, moved: 0 };
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!drag || window.Moshan.state.phase !== "village") return;
      var pt = toLogical(canvas, e);
      var dx = pt.x - drag.lx, dy = pt.y - drag.ly, d = Math.hypot(dx, dy);
      if (d < 34) return;
      drag.moved += d;
      drag.lx = pt.x;
      drag.ly = pt.y;
      if (Math.abs(dx) > Math.abs(dy)) startStep(player, dx > 0 ? 1 : -1, 0);
      else startStep(player, 0, dy > 0 ? 1 : -1);
    });
    canvas.addEventListener("pointerup", function (e) {
      if (window.Moshan.state.phase !== "village" || !drag) { drag = null; return; }
      var moved = drag.moved;
      var pt = toLogical(canvas, e);
      drag = null;
      if (moved < 26) handleTap(pt.x, pt.y);
    });
    canvas.addEventListener("pointercancel", function () { drag = null; });
  }
  function handleTap(lx, ly) {
    if (dialogOpen()) return;
    var cx = Math.round(cam.x), cy = Math.round(cam.y);
    var col = Math.floor((cx + lx) / TILE), row = Math.floor((cy + ly) / TILE);
    if (!inMap(col, row)) return;
    var portal = portalAt(col, row);
    if (portal && !portal.to) { showToast(LINES[portal.id] || portal.name); return; }
    var npc = npcAt(cx + lx, cy + ly);
    if (npc) { npc.near = true; showToast(npc.line || LINES[npc.id] || npc.name); return; }
    if (rival && !rival.cleared && rival.col === col && rival.row === row) {
      showToast("라이벌 백도사 · \"정통 도사의 부적을 보여 주지. …겨우 그 정도 실력으로 온 거야?\"");
      return;
    }
    var path = findPath(player.col, player.row, col, row);
    if (path && path.length) {
      player.path = path;
      guide = { col: col, row: row };
    } else if (!walkable(col, row)) {
      showToast("그쪽으로는 지나갈 수 없다.");
    }
  }
  function nudge(dir) {
    if (dialogOpen()) return;
    player.path.length = 0;
    if (!player.step) startStep(player, VEC[dir][0], VEC[dir][1]);
  }
  function bindKeys() {
    window.addEventListener("keydown", function (e) {
      if (window.Moshan.state.phase !== "village") return;
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      var d = (KEYMAP[e.key] || KEYMAP[e.code]);
      if (!d) return;
      e.preventDefault();
      if (held.indexOf(d) < 0) held.unshift(d); // 누르고 있는 방향들 (나중에 누른 것이 앞)
      keyDir = held[0];
      if (e.repeat) return; // 누르고 있는 동안 계속 들어오는 신호: 걸음 간격을 되돌리지 않게
      repeatWait = player.step ? 0 : REPEAT_SEC;
      nudge(d); // 짧은 탭도 놓치지 않게 즉시 한 칸
    });
    window.addEventListener("keyup", function (e) {
      var d = (KEYMAP[e.key] || KEYMAP[e.code]);
      if (d) { held = held.filter(function (h) { return h !== d; }); keyDir = held[0] || null; }
    });
    window.addEventListener("blur", function () { stopKeys(); });
  }

  function rivalBeaten() { try { return window.localStorage.getItem("gangsi_rival_cleared") === "1"; } catch (e) { return false; } } // 한 번 이긴 백도사는 다시 도전 안 함
  window.Moshan.engine.mapRenderer = {
    init: init,
    reset: reset,
    render: render,
    show: function (visible) {
      if (!el.ui) return;
      el.ui.classList.toggle("hidden", !visible);
      if (visible) setCamImmediate();
      else { closeDialog(); hideToast(); }
      stopKeys();
      drag = null;
    },
    finishRival: finishRival, clearRival: function () { if (rival) { rival.cleared = true; rival.alert = false; } },
    travel: travel,
    toggleGrid: function () { setGrid(!gridOn); return gridOn; },
    toast: function (t) { showToast(t); }, // 다른 모듈(map_time 등)이 아래 안내 줄을 띄울 때
    getInfo: function () {
      return {
        col: player ? player.col : -1, row: player ? player.row : -1,
        px: player ? Math.round(player.px) : -1, py: player ? Math.round(player.py) : -1,
        facing: player ? player.facing : "", moving: !!(player && player.step),
        follower: follower ? { col: follower.col, row: follower.row, px: Math.round(follower.px) } : null,
        camX: Math.round(cam.x), camY: Math.round(cam.y), mapId: map ? map.id : "",
        baseLoaded: !!baseImg, overlayLoaded: !!overlayImg, baseFail: baseFail, overlayFail: overlayFail,
        gridOn: gridOn, dialogOpen: dialogOpen(),
        rivalAlert: !!(rival && rival.alert), rivalCleared: !!(rival && rival.cleared),
        secretFound: secretFound, trailLen: trail.length, pathLen: player ? player.path.length : 0
      };
    }
  };
})();
