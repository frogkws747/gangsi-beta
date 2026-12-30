/**
 * 태극 원반 리듬 (disc_game) — 부적판 자리에 놓는 얼굴 태극 원반 놀이 (frame_test.html 에서 다듬은 것)
 * - 박자마다 판 위 빈 칸(3×3)에 원반이 작게 생겨 커짐 → 박자에 맞춰 누르기 (바깥 고리가 테두리에 닿는 순간)
 * - 판정: PERFECT ±70ms · GREAT ±130ms · GOOD ±200ms(한 박의 40%까지) · 그 밖 · 놓침 = MISS (빈 곳을 건드린 건 괜찮음 · 키보드 · 패드로 없는 원반을 누르면 MISS)
 * - 색 = 점수: 파랑 100 · 초록 150 · 보라 200 · 빨강 300 · 금색 500 (빨강 · 금색 = 보너스, 콤보가 높을수록 자주: 5콤보 1% ~ 100콤보 25%)
 * - 보너스: 누르고 있으면 반 박자마다 한 칸씩 팡! 하며 그림(별 · 달 · 원 · ∞)을 그림 (disc_bonus.js)
 *   그리는 박자마다 판에 있는 원반을 전부 같은 판정으로 터뜨림 · 끝나면 남은 원반도 모두
 * - 키보드: 숫자패드 7~9 / 4~6 / 1~3 (또는 Q W E / A S D / Z X C)
 * - 게임패드: 원반마다 A · B · X · Y 중 하나가 붙음 (판에 원반은 많아야 4개) → 그 버튼으로 치기 · 보너스는 꾹
 * 쓰기: var g = GangsiDiscGame.create(canvas, host)
 *   host = { playing(), beatTime() (첫 박부터 초 · 지연 보정 뺀 것), bpm(), barBeats(), canSpawn(박 번호), every() (몇 박마다 생길지), half(박 번호) (없어도 됨: 그 박의 반 박 뒤에도 원반이 뜸), step (없으면 1 · 0.5 = 모든 고리가 반 박마다 함께 닫힘),
 *            faces() (구슬에 나올 강시 이름 목록), onHit(grade, errMs), onStep(grade), onMiss(), kick(p), burst(), missFx() }
 *   g.setBoard({x,y,w,h}) · g.update(dt) · g.draw(ctx, dt) · g.down(e) · g.reset() · g.results() · g.score()
 *   g.ready() · g.whenReady() → 그림을 다 받으면 풀리는 Promise (다 받기 전엔 어두운 판만 그림)
 * board_ripple.js · lp_fx.js · disc_bonus.js · disc_sfx.js 다음에 불러온다.
 */
(function () {
  window.GangsiDiscGame = { create: create };
  function create(cv, host) {
  var L = window.GangsiLab, A = L.audio, ctx = null;
  var rp = window.GangsiRipple.create(); // 테두리 세 겹(fr_static · fr_liquid · fr_wave)은 board_ripple.js 가 불러옴
  function img(src) { var im = new Image(); im.src = src; return im; }
  var DISC = makeDisc(256); // 그림이 뜨기 전까지 쓰는 코드 원반
  var DISC_ART = img("./assets/ui/disc_taeguk.webp?v=2"); // 먹물 태극 원반 그림 (사용자가 꾸민 것)
  // 태극 원반: 금빛 테두리 · 은빛 문양 고리 · 흑백 태극 (얼굴은 가운데에 따로 그림)
  function makeDisc(S) {
    var c = document.createElement("canvas"), g = c.getContext("2d"), R = S / 2, T = Math.PI * 2;
    c.width = c.height = S;
    g.translate(R, R);
    // 금빛 테두리
    var gold = g.createLinearGradient(-R, -R, R, R);
    gold.addColorStop(0, "#fff1c4"); gold.addColorStop(0.3, "#c9a04e"); gold.addColorStop(0.55, "#f6dc93"); gold.addColorStop(0.8, "#8a6526"); gold.addColorStop(1, "#d8b566");
    g.fillStyle = gold; g.beginPath(); g.arc(0, 0, R * 0.99, 0, T); g.fill();
    g.strokeStyle = "#3a2810"; g.lineWidth = R * 0.025; g.stroke();
    // 은빛 문양 고리 (번개무늬 느낌: 꺾인 선이 한 바퀴)
    var r1 = R * 0.91, r0 = R * 0.81;
    g.fillStyle = "#16121a"; g.beginPath(); g.arc(0, 0, r1, 0, T); g.arc(0, 0, r0, 0, T, true); g.fill();
    g.strokeStyle = "rgba(220,228,240,0.9)"; g.lineWidth = R * 0.018; g.lineJoin = "miter";
    var N = 20, rm = (r0 + r1) / 2, d = (r1 - r0) * 0.3;
    for (var i = 0; i < N; i++) {
      var a0 = i / N * T, a1 = (i + 0.5) / N * T, a2 = (i + 0.85) / N * T;
      g.beginPath();
      g.moveTo(Math.cos(a0) * (rm - d), Math.sin(a0) * (rm - d));
      g.lineTo(Math.cos(a0) * (rm + d), Math.sin(a0) * (rm + d));
      g.arc(0, 0, rm + d, a0, a1);
      g.lineTo(Math.cos(a1) * (rm - d * 0.2), Math.sin(a1) * (rm - d * 0.2));
      g.arc(0, 0, rm - d * 0.2, a1, a2);
      g.stroke();
    }
    g.strokeStyle = "rgba(201,164,90,0.9)"; g.lineWidth = R * 0.02;
    g.beginPath(); g.arc(0, 0, r0, 0, T); g.stroke();
    // 흑백 태극
    var ry = r0 * 0.97;
    g.save();
    g.beginPath(); g.arc(0, 0, ry, 0, T); g.clip();
    var wg = g.createRadialGradient(-ry * 0.3, -ry * 0.35, ry * 0.1, 0, 0, ry);
    wg.addColorStop(0, "#ffffff"); wg.addColorStop(1, "#cfc8bd");
    g.fillStyle = wg; g.fillRect(-ry, -ry, ry * 2, ry * 2);
    var bg = g.createRadialGradient(ry * 0.3, ry * 0.2, ry * 0.05, 0, 0, ry);
    bg.addColorStop(0, "#3a3440"); bg.addColorStop(1, "#0c0a10");
    g.fillStyle = bg;
    g.beginPath();
    g.arc(0, 0, ry, -Math.PI / 2, Math.PI / 2);          // 오른쪽 반 = 검정
    g.arc(0, ry / 2, ry / 2, Math.PI / 2, -Math.PI / 2, true);
    g.arc(0, -ry / 2, ry / 2, Math.PI / 2, -Math.PI / 2, false);
    g.fill();
    g.fillStyle = "#f4f1ea"; g.beginPath(); g.arc(0, ry / 2, ry * 0.11, 0, T); g.fill();   // 검정 쪽 흰 눈
    g.fillStyle = "#120e16"; g.beginPath(); g.arc(0, -ry / 2, ry * 0.11, 0, T); g.fill();  // 흰 쪽 검은 눈
    // 윤기
    var sh = g.createLinearGradient(-ry, -ry, ry * 0.2, ry * 0.2);
    sh.addColorStop(0, "rgba(255,255,255,0.35)"); sh.addColorStop(0.5, "rgba(255,255,255,0)");
    g.fillStyle = sh; g.fillRect(-ry, -ry, ry * 2, ry * 2);
    g.restore();
    return c;
  }
  // 혼구슬 얼굴 [얼굴 가운데 · 그림 비율, 그림 버전] — 누구 구슬이 나올지는 host.faces() 가 정함 (pet_bonus.js: 정화 중인 강시 · 데리고 다니는 강시). 없으면 미미
  var FACE_AT = { mimi: [0.45, 0.54, 1], nabi: [0.5, 0.5, 1], yuna: [0.5, 0.52, 1], riri: [0.52, 0.52, 2], sora: [0.44, 0.56, 2], hwarang: [0.5, 0.56, 2], pangpang: [0.5, 0.56, 2], ev_gaksital: [0.5, 0.5, 1] };
  var who = ((host.faces && host.faces()) || []).filter(function (id) { return FACE_AT[id]; });
  var FACES = (who.length ? who : ["mimi"]).map(function (id) {
    var r = FACE_AT[id];
    return { id: id, img: img("./assets/chars/" + id + "_portrait.webp?v=" + r[2]), fx: r[0], fy: r[1] };
  });
  var RECS = [], board = { x: 0, y: 0, w: 1, h: 1 }, MAX = 4, LIFE = 2.2;
  // 새 판: 다른 판과 안 겹치는 아무 자리 (판 안쪽 0.22~0.78)
  // 색 · 점수 · 나오는 비율
  var COLORS = [
    { id: "blue", c: "80,175,255", pts: 100, w: 34 },
    { id: "green", c: "90,235,130", pts: 150, w: 28 },
    { id: "purple", c: "190,110,255", pts: 200, w: 20 },
    { id: "red", c: "255,75,60", pts: 300, w: 11, bonus: true },
    { id: "gold", c: "255,205,70", pts: 500, w: 7, bonus: true }
  ];
  // 보너스(빨강 · 금색) 확률은 콤보에 따라: 5콤보 1% · 10콤보 2% · 20콤보 8% · 50콤보 20% · 100콤보 이상 25% · 그림 그리는 도중에 나오면 그 자리에 작은 그림(mini)을 저절로 그림, 한 번에 3개까지
  function bonusChance(c) { return c >= 100 ? 0.25 : c >= 50 ? 0.2 : c >= 20 ? 0.08 : c >= 10 ? 0.02 : c >= 5 ? 0.01 : 0; }
  function mainDraw() { return RECS.filter(function (r) { return r.st === "draw" && !r.mini; })[0]; } // 손으로 그리고 있는 큰 그림
  function pickColor() {
    var want = host.color && host.color(); // 연습판(tutorial)이 색을 정할 때만
    if (want) for (var k = 0; k < COLORS.length; k++) if (COLORS[k].id === want) return COLORS[k];
    var busy = RECS.filter(function (r) { return r.mini && r.st === "draw" || r.col.bonus && (r.st === "in" || r.st === "idle"); }).length;
    var bonus = busy < (mainDraw() ? 3 : 1) && Math.random() < bonusChance(combo);
    var list = COLORS.filter(function (c) { return !!c.bonus === bonus; });
    var tot = 0, i; for (i = 0; i < list.length; i++) tot += list[i].w;
    var r = Math.random() * tot; for (i = 0; i < list.length; i++) { r -= list[i].w; if (r < 0) return list[i]; }
    return list[0];
  }
  var score = 0, pops = [], bn = null, holdRec = null, holdKey = -1, holdPtr = -1, lastHalf = -1, lastBeat = -1;
  var shake = 0, combo = 0, judges = [], curBpm = 120, cuePh = 0, lastMs = 0, results = [], power = 1;
  var sfx = window.GangsiDiscSfx.create(function () { try { return A.getContext(); } catch (e) { return null; } });
  // 박자 판정: 지금이 가장 가까운 박자에서 몇 초 어긋났는지 (+ 늦음 / - 빠름)
  //   STEP = 0.5 (노래 HARD · EXPERT): 쿵(박자)과 따(반 박) 둘 다 — 원반마다 정해진 박이 없어 아무 원반이나 아무 때나
  var STEP = host.step || 1;
  function beatOff() { var sl = 60 / curBpm * STEP, q = host.beatTime() / sl; return (q - Math.round(q)) * sl; }
  var GRADES = [
    { name: "PERFECT", win: 0.07, mul: 1.5, c: "255,225,120" },
    { name: "GREAT", win: 0.13, mul: 1, c: "120,220,255" },
    { name: "GOOD", win: 0.2, mul: 0.6, c: "140,235,150" }
  ];
  // 빠른 곡에서도 박자 사이 한가운데만은 MISS 가 되게: 고리 간격의 40% 까지만 (반 박 고리는 간격이 짧아 PERFECT · GREAT 도 간격에 맞춰 좁힘)
  var CAP = STEP < 1 ? [0.22, 0.33, 0.4] : [0.4, 0.4, 0.4];
  function grade() { var e = Math.abs(beatOff()), sl = 60 / curBpm * STEP; for (var i = 0; i < GRADES.length; i++) if (e <= Math.min(GRADES[i].win, CAP[i] * sl)) return GRADES[i]; return null; }
  // 벽 가까이에서 뜬 글씨가 판 밖으로 잘리지 않게
  function inX(x, m) { return Math.max(board.x + board.w * m, Math.min(board.x + board.w * (1 - m), x)); }
  function judge(x, y, name, c) { x = inX(x, 0.34); judges.push({ x: x, y: y, name: name, c: c, t: 0 }); }
  function missAt(x, y) {
    combo = 0; judge(x, y, "MISS", "170,160,170"); sfx.miss(); host.missFx();
    results.push({ result: { grade: "MISS" } }); host.onMiss();
  }
  function pop(x, y, text, c, big) { x = inX(x, 0.17); pops.push({ x: x, y: y, text: text, c: c, t: 0, big: big }); }
  var KEYS = ["Q", "W", "E", "A", "S", "D", "Z", "X", "C"], NUM = ["7", "8", "9", "4", "5", "6", "1", "2", "3"], byNum = true; // byNum = 숫자패드로 치는 중 (글자 키로 치면 글자로 보여 줌)
  var PAD = ["Numpad7", "Numpad8", "Numpad9", "Numpad4", "Numpad5", "Numpad6", "Numpad1", "Numpad2", "Numpad3"];
  function rad() { return Math.min(board.w * 0.105, board.h * 0.118); } // 원반 반지름: 판 너비 기준, 판이 낮고 넓으면 높이 기준 (위아래 원반이 안 겹치게)
  var showKeys = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches; // 컴퓨터면 글자 보이기
  function cellUV(c) { return [0.16 + (c % 3 + 0.5) * 0.68 / 3, 0.15 + (Math.floor(c / 3) + 0.5) * 0.7 / 3]; }
  // 그림 그리는 동안 펫 레벨만큼 더 뜨는 일반 구슬 (2업마다 1개 · pet_growth.js) — 바로 다음 칸에 그림과 같은 판정으로 터지며 점수 · 콤보 +
  function spawnExtra(n) {
    var used = {}, free = [], c;
    RECS.forEach(function (r) { if (r.st === "in" || r.st === "idle" || r.mini) used[r.cell] = 1; });
    for (c = 0; c < 9; c++) if (!used[c]) free.push(c);
    while (n-- > 0 && free.length > 1) { // 한 칸은 원래 나오는 원반 자리로 남김
      c = free.splice(Math.floor(Math.random() * free.length), 1)[0];
      var uv = cellUV(c), x = board.x + uv[0] * board.w, y = board.y + uv[1] * board.h;
      RECS.push({ extra: 1, btn: -1, cell: c, u: uv[0], v: uv[1], x: x, y: y, face: FACES[Math.floor(Math.random() * FACES.length)], st: "in", t: 0, ang: Math.random() * 6.3, spin: 0, s: 0, a: 1, r: 0, col: pickColor() });
      fx.appear(x, y, rad());
    }
  }
  // 더 뜬 구슬이 한꺼번에 터질 때의 타격감: 개수만큼 흔들림 · 진동 · 쿵
  function slam(n, g) {
    if (!n) return;
    shake = Math.max(shake, 8 + n * 1.5); sfx.hit(g.name, Math.min(4, n)); rp.beat((1.4 + n * 0.12) * power);
    if (navigator.vibrate) try { navigator.vibrate(16 + n * 4); } catch (er) {}
  }
  function hitExtra(rc, g, mul) {
    var pts = Math.round(rc.col.pts * g.mul * (mul || 1) / 10) * 10;
    combo++; score += pts; rc.st = "hit"; rc.t = 0; rc.spin = 30;
    if (host.onExtra) host.onExtra();
    fx.hit(rc.x, rc.y, rc.r * 0.6, rc.col.c); pop(rc.x, rc.y + rc.r * 0.2, "+" + pts, rc.col.c);
    if (rc.col.bonus && mainDraw()) startMini(rc, g);
  }
  // 그림 그리는 도중에 나온 빨강 · 금색: 그 자리에서 제 그림을 작게 저절로 그림
  // 큰 그림에 남은 칸 수만큼 나눠 그려서 큰 그림과 똑같은 박자 · 똑같은 순간에 완성됨
  function startMini(rc, g) {
    var big = mainDraw(), left = bn.STEPS - big.bn.step, want = wantOf(rc);
    if (want.shape === "strings") { startStrings(want); rc.st = "hit"; rc.t = 0; rc.spin = 30; return; } // 인형 줄은 그림이 아니라 바로 시작
    want.steps = Math.max(1, left);
    rc.mini = 1; rc.grade = g; rc.from = big.bn.step;
    bn.start(rc, board.x + rc.u * board.w, board.y + rc.v * board.h, board.w * 0.1, want);
    if (left < 1) bn.step(rc, true, 1); // 마지막 칸에 터졌으면 큰 그림과 함께 바로 완성
  }
  // 인형 줄 (각시탈의 금색 · disc_strings.js): 5박자 동안 탭할 때마다 나머지 구슬이 그 판정 그대로 다 터짐
  var str = window.GangsiDiscStrings ? window.GangsiDiscStrings.create() : null;
  var wasTied = false;
  function beatNow() { return host.beatTime() / (60 / curBpm); }
  function tied() { return !!str && str.on(beatNow()); }
  function startStrings(want) {
    if (!str) return;
    str.start(beatNow(), want.mul);
    pop(board.x + board.w * 0.5, board.y + board.h * 0.83, (want.who ? want.who + "의 " : "") + "인형 줄!", "255,205,70", true);
    if (navigator.vibrate) try { navigator.vibrate([15, 40, 15]); } catch (er) {}
  }
  function pullAll(rc, g) {
    var rest = RECS.filter(function (r) { return r !== rc && (r.st === "in" || r.st === "idle"); });
    str.snap(); slam(rest.length, g);
    rest.forEach(function (r) { if (r.extra) hitExtra(r, g, str.mul()); else { r.pm = str.mul(); hitRec(r, g); } });
  }
  function minis() { return RECS.filter(function (r) { return r.mini && r.st === "draw"; }); }
  function spawn() {
    var used = {};
    RECS.forEach(function (r) { if (r.st === "in" || r.st === "idle" || r.mini) used[r.cell] = 1; });
    var free = [];
    for (var c = 0; c < 9; c++) if (!used[c]) free.push(c);
    if (!free.length || RECS.filter(function (r) { return !r.extra && (r.st === "in" || r.st === "idle"); }).length >= MAX) return;
    // 자리: 기다리는 원반들과 고리까지 안 겹치는 칸 중에서 아무 데나 → 없으면 조금 더 가까운 칸 → 그래도 없으면 가장 먼 칸
    var wait = RECS.filter(function (r) { return r.st === "in" || r.st === "idle"; });
    var spots = free.map(function (c) {
      var q = cellUV(c), u = q[0] + (Math.random() - 0.5) * 0.02, v = q[1] + (Math.random() - 0.5) * 0.07, gap = 99; // 칸 안에서 살짝 어긋나게
      wait.forEach(function (r) { gap = Math.min(gap, Math.hypot((u - r.u) * board.w, (v - r.v) * board.h) / rad()); });
      return { c: c, u: u, v: v, gap: gap };
    }).sort(function (a, b) { return b.gap - a.gap; });
    var ok = [3.3, 2.8, 2.3].map(function (n) { return spots.filter(function (p) { return p.gap >= n; }); }).filter(function (l) { return l.length; })[0] || [spots[0]];
    var calm = ok.filter(function (p) { return !RECS.some(function (r) { return r.st === "hit" && Math.hypot(p.u * board.w + board.x - r.x, p.v * board.h + board.y - r.y) < rad() * 2.4; }); }); // 될 수 있으면 방금 터지는 원반 옆도 피함
    if (calm.length) ok = calm;
    var at = ok[Math.floor(Math.random() * ok.length)], cell = at.c, u = at.u, v = at.v, x = board.x + u * board.w, y = board.y + v * board.h;
    // 게임패드 버튼 (A B X Y) 하나씩 — 판에 원반은 많아야 4개라 겹치지 않음
    var usedB = {}; RECS.forEach(function (r) { if (r.st === "in" || r.st === "idle" || (r.st === "draw" && !r.mini)) usedB[r.btn] = 1; });
    var freeB = [0, 1, 2, 3].filter(function (b) { return !usedB[b]; }), btn = freeB.length ? freeB[Math.floor(Math.random() * freeB.length)] : -1;
    RECS.push({ btn: btn, cell: cell, u: u, v: v, x: x, y: y, face: FACES[Math.floor(Math.random() * FACES.length)], st: "in", t: 0, ang: Math.random() * 6.3, spin: 0, s: 0, a: 1, r: 0, col: pickColor() });
    fx.appear(x, y, rad());
  }
  // 보너스 그림을 그리는 중이면 그 판정(GRADES 하나), 아니면 null
  function drawingGrade() { var d = mainDraw(); return d ? d.grade : null; }
  function hitRec(rc, forced) {
    var pull = !forced && tied(); // 인형 줄이 묶인 동안 손으로 친 것
    if (rc.extra && !forced && !pull) return;
    var g = forced || grade();
    if (rc.extra && g) {
      hitExtra(rc, g);
      if (pull) { judge(rc.x, rc.y - rc.r * 1.2, g.name, g.c); if (g.name === "PERFECT") host.burst(); else host.kick(0.6); sfx.hit(g.name, 4); pullAll(rc, g); }
      return;
    }
    if (!g) { // 박자 밖: 원반이 금 가며 흐려짐 · 0점
      rc.st = "out"; rc.t = 0; rc.missed = 1;
      fx.vanish(rc.x, rc.y, rc.r * 0.5, "150,140,150");
      missAt(rc.x, rc.y - rc.r);
      return;
    }
    combo++;
    rc.mul = g.mul; rc.grade = g;
    results.push({ result: { grade: g.name } });
    host.onHit(g.name, forced ? 0 : Math.round(beatOff() * 1000));
    if (g.name === "PERFECT") host.burst(); else host.kick(0.6);
    judge(rc.x, rc.y - rc.r * 1.2, g.name, g.c);
    sfx.hit(g.name, COLORS.indexOf(rc.col) < 0 ? 4 : COLORS.indexOf(rc.col));
    if (rc.col.bonus && mainDraw()) { fx.hit(rc.x, rc.y, rc.r * 0.6, rc.col.c); startMini(rc, g); return; }
    if (rc.col.bonus && !forced) { // 보너스: 판 가운데 큰 그림을 그리러 날아감
      fx.hit(rc.x, rc.y, rc.r, rc.col.c);
      var want = wantOf(rc);
      if (want.shape === "strings") { startStrings(want); popRec(rc, g); pullAll(rc, g); return; }
      want.box = [0.35 / 0.3, (board.h * 0.42 - board.w * 0.06) / (board.w * 0.3)]; // 튕기는 번개가 부딪힐 판 벽
      bn.start(rc, board.x + board.w * 0.5, board.y + board.h * 0.5, board.w * 0.3, want);
      holdRec = rc;
      if (navigator.vibrate) try { navigator.vibrate([15, 40, 15]); } catch (er) {}
      if (pull) pullAll(rc, g);
      return;
    }
    popRec(rc, g);
    if (pull) pullAll(rc, g);
  }
  function popRec(rc, g) { // 원반이 돌며 터지고 점수
    rc.st = "hit"; rc.t = 0; rc.spin = 30;
    fx.hit(rc.x, rc.y, rc.r, rc.col.c);
    var pts = Math.round(rc.col.pts * g.mul * (rc.pm || 1) / 10) * 10;
    score += pts; pop(rc.x, rc.y + rc.r * 0.2, "+" + pts, rc.col.c);
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) {}
  }
  var missCell = -1, missT = 0; // 빈 칸을 눌렀을 때 그 칸이 잠깐 붉게
  var fx = window.GangsiLpFx.create(); // 생김 · 누름 · 돌기 · 사라짐 이펙트
  bn = window.GangsiDiscBonus.create(fx);
  // 네온 먹물 테두리: 일렁이는 먹물 고리(겉빛 · 속빛) + 바깥으로 뻗는 먹 가닥 — 원반 색
  function neon(rc, r) {
    var c = rc.col.c, t = lastMs / 1000 + rc.cell, N = 48, i, a, rr;
    var boost = 1 + Math.min(1, rc.spin / 20) * 0.6 + (rc.col.bonus ? 0.25 : 0);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      for (i = 0; i <= N; i++) {
        a = i / N * Math.PI * 2;
        rr = r * (1.04 + 0.05 * Math.sin(a * 5 + t * 3 + layer) + 0.035 * Math.sin(a * 9 - t * 4.4) + (layer ? 0.02 : 0));
        if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(" + c + "," + (layer ? 0.9 : 0.35 * boost).toFixed(2) + ")";
      ctx.lineWidth = layer ? r * 0.06 : r * 0.22 * boost;
      ctx.stroke();
      if (layer) { // 빛 번짐: shadowBlur(폰에서 매우 무거움) 대신 굵고 옅은 선
        ctx.strokeStyle = "rgba(" + c + ",0.18)"; ctx.lineWidth = r * 0.2; ctx.stroke();
      }
    }
    // 먹 가닥: 천천히 도는 짧은 붓 꼬리 4개
    for (i = 0; i < 4; i++) {
      a = t * 0.9 + i * Math.PI / 2 + Math.sin(t * 2 + i) * 0.3;
      var len = r * (0.3 + 0.15 * Math.sin(t * 3 + i * 2)) * boost;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
      ctx.quadraticCurveTo(Math.cos(a + 0.25) * (r * 1.05 + len * 0.6), Math.sin(a + 0.25) * (r * 1.05 + len * 0.6), Math.cos(a + 0.45) * (r * 1.05 + len), Math.sin(a + 0.45) * (r * 1.05 + len));
      ctx.strokeStyle = "rgba(" + c + ",0.55)"; ctx.lineWidth = r * 0.07; ctx.lineCap = "round"; ctx.stroke();
    }
    ctx.restore();
  }
  // 아직 안 누른 원반(top)은 효과 · 글씨보다 나중에 그림. 그 원반과 겹치는 글씨는 작고 흐리게 (o.k: 0 안 겹침 ~ 1 겹침)
  var top = [], total = {};
  function overlap(o, x, y, hw, hh, dt) {
    var to = top.some(function (rc) { var dx = Math.max(0, Math.abs(rc.x - x) - hw), dy = Math.max(0, Math.abs(rc.y - y) - hh), r = rad(); return dx * dx + dy * dy < r * r; }) ? 1 : 0;
    o.k = o.k == null ? to : o.k + (to - o.k) * Math.min(1, dt * 14);
    return o.k;
  }
  function drawWaiting(rc, knot) {
    drawRecord(rc);
    if (rc.extra && !knot) return;
    drawCue(rc);
    if (showKeys || padOn) drawKey(rc);
    if (rc.col.bonus && !rc.extra && !mainDraw()) drawHold(rc);
  }
  // 판정 글자: PERFECT 는 금빛으로 크게 튀어나옴 · MISS 는 잿빛으로 흔들리며 가라앉음
  function drawJudges(dt, bw) {
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (var i = judges.length - 1; i >= 0; i--) {
      var j = judges[i], max = 0.6;
      j.t += dt;
      if (j.t > max) { judges.splice(i, 1); continue; }
      var u = j.t / max, miss = j.name === "MISS", perfect = j.name === "PERFECT";
      var sc = u < 0.12 ? 0.4 + u / 0.12 * (perfect ? 0.95 : 0.75) : (perfect ? 1.35 : 1.15) - Math.min(0.2, (u - 0.12) * 0.6);
      var fs = bw * (perfect ? 0.075 : 0.062) * sc, x = j.x + (miss ? Math.sin(j.t * 60) * 3 * (1 - u) : 0), y = j.y + (miss ? u * 14 : -u * 16);
      var ok = overlap(j, x, y, fs * 2, fs * 0.5, dt); fs *= 1 - 0.3 * ok;
      ctx.globalAlpha = (u > 0.65 ? (1 - u) / 0.35 : 1) * (1 - 0.6 * ok);
      ctx.font = "italic 900 " + fs.toFixed(0) + "px sans-serif";
      ctx.lineWidth = fs * 0.2; ctx.strokeStyle = "rgba(10,6,14,0.9)"; ctx.strokeText(j.name, x, y);
      var g = ctx.createLinearGradient(0, y - fs / 2, 0, y + fs / 2);
      g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "rgb(" + j.c + ")"); g.addColorStop(1, miss ? "#5a5060" : "rgb(" + j.c + ")");
      ctx.shadowColor = "rgba(" + j.c + "," + (miss ? 0.3 : 1) + ")"; ctx.shadowBlur = fs * (perfect ? 0.8 : 0.4);
      ctx.fillStyle = g; ctx.fillText(j.name, x, y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1 - 0.75 * (total.k || 0);
    // 콤보 (총점 아래)
    if (combo >= 2) {
      ctx.font = "900 " + (bw * 0.042).toFixed(0) + "px sans-serif";
      ctx.lineWidth = bw * 0.01; ctx.strokeStyle = "rgba(10,6,14,0.9)"; ctx.fillStyle = "#ffd27a";
      ctx.strokeText(combo + " COMBO", board.x + bw / 2, board.y + bw * 0.215);
      ctx.fillText(combo + " COMBO", board.x + bw / 2, board.y + bw * 0.215);
    }
    ctx.restore();
  }
  // 점수 글자 · 총점
  function drawPops(dt, bx, by, bw) {
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (var i = pops.length - 1; i >= 0; i--) {
      var p = pops[i], max = p.big ? 1.4 : 0.8;
      p.t += dt;
      if (p.t > max) { pops.splice(i, 1); continue; }
      var u = p.t / max, sc = p.big ? (u < 0.15 ? 0.5 + u / 0.15 * 0.8 : 1.3 - Math.min(0.3, (u - 0.15))) : 1;
      var fs = (p.big ? bw * 0.09 : bw * 0.055) * sc;
      var ok = overlap(p, p.x, p.y, p.big ? bw * 0.4 : fs * 1.2, fs * 0.5, dt); fs *= 1 - 0.35 * ok;
      ctx.globalAlpha = (u > 0.7 ? (1 - u) / 0.3 : 1) * (1 - 0.6 * ok);
      ctx.font = "900 " + fs.toFixed(0) + "px sans-serif";
      var tw = p.big ? ctx.measureText(p.text).width : 0; // 큰 글씨가 판 밖으로 잘리지 않게
      if (tw > bw * 0.84) { fs *= bw * 0.84 / tw; ctx.font = "900 " + fs.toFixed(0) + "px sans-serif"; }
      ctx.lineWidth = fs * 0.16; ctx.strokeStyle = "rgba(10,6,14,0.85)";
      ctx.shadowColor = "rgba(" + p.c + ",1)"; ctx.shadowBlur = fs * 0.5;
      var y = p.y - u * (p.big ? 20 : 34);
      ctx.strokeText(p.text, p.x, y);
      ctx.fillStyle = "rgb(" + p.c + ")"; ctx.fillText(p.text, p.x, y);
      ctx.shadowBlur = 0; ctx.fillStyle = "#fff"; ctx.globalAlpha *= 0.55; ctx.fillText(p.text, p.x, y - fs * 0.04);
    }
    ctx.globalAlpha = 1 - 0.75 * overlap(total, bx + bw / 2, by + bw * 0.18, bw * 0.1, bw * 0.05, dt);
    // 총점 (판 위쪽 · 원반이 그 자리에 오면 흐려짐)
    ctx.font = "900 " + (bw * 0.06).toFixed(0) + "px sans-serif";
    ctx.lineWidth = bw * 0.012; ctx.strokeStyle = "rgba(10,6,14,0.9)"; ctx.fillStyle = "#ffe6a8";
    ctx.strokeText(score.toLocaleString(), bx + bw / 2, by + bw * 0.15);
    ctx.fillText(score.toLocaleString(), bx + bw / 2, by + bw * 0.15);
    ctx.restore();
  }
  function drawRecord(rc) {
    var r = rc.r;
    ctx.save();
    ctx.globalAlpha = Math.max(0, rc.a);
    ctx.translate(rc.x, rc.y);
    // 그림자 · 도는 속도만큼 테두리가 금빛으로 달아오름
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath(); ctx.ellipse(0, r * 0.12, r * 1.02, r * 1.0, 0, 0, Math.PI * 2); ctx.fill();
    var hot = Math.min(1, rc.spin / 14);
    if (rc.st === "in") hot = Math.max(hot, 1 - rc.t / 0.32); // 나타날 때도 반짝
    if (hot > 0.03) {
      ctx.shadowColor = "rgba(255,200,90," + (0.9 * hot).toFixed(2) + ")"; ctx.shadowBlur = r * 0.6 * hot;
    }
    ctx.shadowBlur = 0;
    neon(rc, r);
    ctx.rotate(rc.ang);
    ctx.drawImage(DISC_ART.complete && DISC_ART.naturalWidth ? DISC_ART : DISC, -r, -r, r * 2, r * 2);
    ctx.shadowBlur = 0;
    // 라벨: 얼굴
    var f = rc.face.img, lr = r * 0.4; // 얼굴은 태극 가운데 (둘레로 흑백이 휘감음)
    if (f.complete && f.naturalWidth) {
      var side = Math.min(f.naturalWidth, f.naturalHeight) * 0.78;
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, lr, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = "#e9dcc0"; ctx.fill();
      ctx.drawImage(f, f.naturalWidth * rc.face.fx - side / 2, f.naturalHeight * rc.face.fy - side / 2, side, side, -lr, -lr, lr * 2, lr * 2);
      ctx.restore();
    }
    ctx.strokeStyle = "#c9a45a"; ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, lr, 0, Math.PI * 2); ctx.stroke();
    // 홈 위 반사광 (돌지 않음 → 판이 도는 게 잘 보임)
    ctx.rotate(-rc.ang);
    var g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0.3, "rgba(255,255,255,0)"); g.addColorStop(0.45, "rgba(255,255,255," + (0.1 + 0.12 * hot).toFixed(2) + ")"); g.addColorStop(0.6, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.arc(0, 0, lr, 0, Math.PI * 2, true); ctx.fill();
    ctx.restore();
  }

  // 판 아래 키 글자 (작은 먹빛 딱지)
  var PADB = [{ k: "A", c: "#4cc35a" }, { k: "B", c: "#e5483f" }, { k: "X", c: "#3f8ee5" }, { k: "Y", c: "#f2c230" }];
  // 게임패드: 원반 아래 동그란 버튼 딱지 (A 초록 · B 빨강 · X 파랑 · Y 노랑)
  function drawPadKey(rc) {
    var b = PADB[rc.btn]; if (!b) return;
    var rr = Math.max(10, rc.r * 0.3), y = rc.y + rc.r * 1.05 + rr * 0.6;
    ctx.save();
    ctx.globalAlpha = Math.min(1, rc.s) * rc.a;
    ctx.fillStyle = "rgba(14,10,18,0.9)"; ctx.beginPath(); ctx.arc(rc.x, y, rr * 1.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(rc.x, y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "900 " + (rr * 1.3).toFixed(0) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(b.k, rc.x, y + 1);
    ctx.restore();
  }
  function drawKey(rc) {
    if (padOn) { drawPadKey(rc); return; }
    var k = (byNum ? NUM : KEYS)[rc.cell], fs = Math.max(11, rc.r * 0.42), y = rc.y + rc.r * 1.05 + fs * 0.2, w = fs * 1.5, h = fs * 1.25;
    ctx.save();
    ctx.globalAlpha = Math.min(1, rc.s) * rc.a;
    ctx.fillStyle = "rgba(18,14,20,0.82)"; ctx.strokeStyle = "#c9a45a"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(rc.x - w / 2, y - h / 2, w, h, h * 0.3); else ctx.rect(rc.x - w / 2, y - h / 2, w, h);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffe6a8"; ctx.font = "bold " + fs.toFixed(0) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(k, rc.x, y + 1);
    ctx.restore();
  }
  // 박자 안내 고리: 한 박(HARD · EXPERT 는 반 박) 동안 크게 → 원반 테두리로 오므라듦 (닿는 순간 = 누를 때)
  //   잘 보이게: 겉빛 번짐 + 흰 심지 + 고리를 따라 도는 혜성 4개 + 닿을 자리(원반 테두리) 점선 표적 + 닿기 직전 번쩍
  function drawCue(rc) {
    // 고리 크기는 원반이 '퐁' 하고 커지는 동안에도 원래 크기 기준 → 생길 때 고리가 밖으로 튀어나갔다 오므라드는(고리가 두 번처럼 보이는) 일이 없게
    // 반 박 고리(STEP 0.5): 판의 모든 고리가 쿵에도 따에도 함께 닫힘. (쿵 · 따 구분 없이 똑같은 고리)
    var ph = cuePh / STEP % 1, base = rc.r / Math.max(0.01, rc.s), r = base * (1.02 + 0.75 * (1 - ph)), c = rc.col.c;
    var a = (0.5 + 0.5 * ph) * rc.a * (rc.st === "in" ? Math.min(1, rc.t / 0.12) : 1), T = lastMs / 1000, i;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    // 닿을 자리: 원반 테두리 점선 표적 (가까워질수록 또렷)
    ctx.globalAlpha = (0.15 + 0.55 * ph * ph) * rc.a;
    ctx.setLineDash([base * 0.18, base * 0.12]); ctx.lineDashOffset = -T * base * 0.6;
    ctx.strokeStyle = "rgb(" + c + ")"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(rc.x, rc.y, base * 1.04, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // 겉빛 번짐 (굵고 흐린 고리)
    ctx.globalAlpha = a * 0.45;
    //   (shadowBlur는 폰에서 매우 무거워서 → 굵기 다른 옅은 선 두 겹으로 번짐 흉내)
    ctx.strokeStyle = "rgb(" + c + ")"; ctx.lineWidth = 8 + 10 * ph;
    ctx.beginPath(); ctx.arc(rc.x, rc.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a * 0.2; ctx.lineWidth = 20 + 18 * ph; ctx.stroke();
    // 색 고리 + 흰 심지
    ctx.globalAlpha = a; ctx.lineWidth = 3 + 4 * ph;
    ctx.beginPath(); ctx.arc(rc.x, rc.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255," + (0.55 + 0.45 * ph).toFixed(2) + ")"; ctx.lineWidth = 1.2 + 1.3 * ph;
    ctx.beginPath(); ctx.arc(rc.x, rc.y, r, 0, Math.PI * 2); ctx.stroke();
    // 고리를 따라 도는 혜성 4개 (꼬리 달린 빛)
    for (i = 0; i < 4; i++) {
      var ang = T * 4.2 + i * Math.PI / 2 + rc.cell;
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = "rgb(" + c + ")"; ctx.lineWidth = 3 + 2 * ph; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(rc.x, rc.y, r, ang - 0.5, ang); ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(rc.x + Math.cos(ang) * r, rc.y + Math.sin(ang) * r, 2 + 2 * ph, 0, Math.PI * 2); ctx.fill();
    }
    // 닿기 직전(한 박의 마지막 15%): 테두리가 번쩍
    var f = 1 - (1 - ph) * STEP / 0.15;
    if (f > 0) {
      var g = ctx.createRadialGradient(rc.x, rc.y, base * 0.85, rc.x, rc.y, base * 1.5);
      g.addColorStop(0, "rgba(" + c + ",0)"); g.addColorStop(0.35, "rgba(" + c + "," + (0.55 * f).toFixed(2) + ")"); g.addColorStop(1, "rgba(" + c + ",0)");
      ctx.globalAlpha = rc.a; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(rc.x, rc.y, base * 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // 보너스 원반 위 "꾹!" (누르고 있어야 그림을 그림)
  function wantOf(rc) { return rc.want || (rc.want = host.bonusShape && host.bonusShape(rc.col.id) || {}); } // 이 보너스 원반이 누구의 무엇인지 (한 번 정하면 그대로)
  function drawHold(rc) {
    var word = wantOf(rc).shape === "strings" ? "톡!" : "꾹!"; // 인형 줄은 누르고 있지 않아도 됨
    var fs = Math.max(11, rc.r * 0.42), y = rc.y - rc.r * 1.12 - Math.abs(Math.sin(lastMs / 180)) * 4;
    ctx.save();
    ctx.globalAlpha = Math.min(1, rc.s) * rc.a;
    ctx.font = "900 " + fs.toFixed(0) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = fs * 0.22; ctx.strokeStyle = "rgba(10,6,14,0.9)"; ctx.strokeText(word, rc.x, y);
    ctx.shadowColor = "rgba(" + rc.col.c + ",1)"; ctx.shadowBlur = fs * 0.6;
    ctx.fillStyle = "rgb(" + rc.col.c + ")"; ctx.fillText(word, rc.x, y);
    ctx.restore();
  }
  function drawMiss(dt) {
    if (missT <= 0) return;
    missT -= dt;
    var uv = cellUV(missCell), cw = board.w * 0.68 / 3, ch = board.h * 0.7 / 3, cx = board.x + uv[0] * board.w, cy = board.y + uv[1] * board.h;
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cw * 0.6);
    g.addColorStop(0, "rgba(220,60,50," + (0.35 * missT / 0.25).toFixed(2) + ")"); g.addColorStop(1, "rgba(220,60,50,0)");
    ctx.fillStyle = g; ctx.fillRect(cx - cw / 2, cy - ch / 2, cw, ch);
  }

  // 키보드: 칸 키를 누르면 그 칸의 판이 터짐
  addEventListener("keydown", function (e) {
    if (!host.playing() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    var c = PAD.indexOf(e.code);
    if (c < 0) c = KEYS.indexOf((e.key || "").toUpperCase());
    if (c < 0 && /^Key[A-Z]$/.test(e.code)) c = KEYS.indexOf(e.code.slice(3)); // 한글 자판이어도 자리로
    if (c < 0) return;
    e.preventDefault();
    showKeys = true; byNum = PAD.indexOf(e.code) >= 0; // 키보드를 쓰면 글자 보이기
    var rc = RECS.filter(function (r) { return r.cell === c && (r.st === "in" || r.st === "idle"); })[0];
    if (rc) { hitRec(rc); if (rc.st === "draw" && !rc.mini) holdKey = c; }
    else { missCell = c; missT = 0.25; var uv = cellUV(c); missAt(board.x + uv[0] * board.w, board.y + uv[1] * board.h); }
  });
  // 게임패드 (표준 배치: 0 = A 아래 · 1 = B 오른쪽 · 2 = X 왼쪽 · 3 = Y 위 — 플스는 ✕ ○ □ △ 자리)
  //   원반마다 붙은 버튼을 누르면 그 원반을 침 · 보너스는 그 버튼을 꾹 · 원반이 없는 버튼 = MISS
  var padOn = false, padPrev = [false, false, false, false], holdPad = -1;
  addEventListener("gamepadconnected", function () { padOn = true; });
  function pollPad() {
    var gs = navigator.getGamepads ? navigator.getGamepads() : [], gp = null, i;
    for (i = 0; i < gs.length; i++) if (gs[i] && gs[i].connected) { gp = gs[i]; break; }
    if (!gp) return;
    for (i = 0; i < 4; i++) {
      var btn = gp.buttons[i], down = !!(btn && (btn.pressed || btn.value > 0.5));
      if (down && !padPrev[i]) {
        padOn = true;
        var rc = RECS.filter(function (r) { return r.btn === i && (r.st === "in" || r.st === "idle"); })[0];
        if (rc) { hitRec(rc); if (rc.st === "draw" && !rc.mini) holdPad = i; }
        else missAt(board.x + board.w / 2, board.y + board.h * 0.5);
      } else if (!down && padPrev[i] && holdPad === i) { holdPad = -1; letGo(); }
      padPrev[i] = down;
    }
  }
  // 손 떼기 (키 · 마우스 · 손가락) → 그리던 보너스 멈춤
  function letGo() { if (holdRec) { bn.release(holdRec); holdRec = null; } holdKey = -1; holdPtr = -1; }
  addEventListener("keyup", function (e) {
    var c = PAD.indexOf(e.code);
    if (c < 0 && /^Key[A-Z]$/.test(e.code)) c = KEYS.indexOf(e.code.slice(3));
    if (c >= 0 && c === holdKey) letGo();
  });
  // 누르던 그 손가락(포인터)을 뗄 때만 멈춤 — 다른 손가락 · 화면 스크롤 취소로는 안 멈춤
  addEventListener("pointerup", function (e) { if (e.pointerId === holdPtr) letGo(); });
  addEventListener("pointercancel", function (e) { if (e.pointerId === holdPtr && e.pointerType === "mouse") letGo(); });
  cv.addEventListener("contextmenu", function (e) { e.preventDefault(); }); // 길게 눌러도 메뉴 안 뜨게
  addEventListener("blur", letGo);

  // 판 누르기 (부르는 쪽 pointerdown 에서 호출) → 판 위를 누른 거면 true
  function down(e) {
    if (e.clientX < board.x || e.clientX > board.x + board.w || e.clientY < board.y || e.clientY > board.y + board.h) return false;
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    var hitAny = null, near = Math.max(1, rad()) * 1.15; // 손가락에서 가장 가까운 원반 하나
    RECS.forEach(function (rc) { var d = Math.hypot(e.clientX - rc.x, e.clientY - rc.y); if ((rc.st === "in" || rc.st === "idle") && d <= near) { near = d; hitAny = rc; } });
    if (hitAny) { hitRec(hitAny); if (hitAny.st === "draw" && !hitAny.mini) holdPtr = e.pointerId; }
    // 판 안 빈 곳은 눌러도 아무 일 없음 (태블릿 · 펼친 폰에서 두 손을 얹고 쳐도 콤보가 안 끊기게)
    return true;
  }

  // 박자 진행 (그리기 전에 매 프레임)
  function update(dt) {
    if (!host.playing()) return;
    pollPad();
    curBpm = host.bpm();
    var t = host.beatTime(), b = Math.floor(t / (60 / curBpm));
    cuePh = t / (60 / curBpm) - Math.floor(t / (60 / curBpm));
    if (b !== lastBeat && b >= 0) {
      lastBeat = b;
      var down = b % (host.barBeats() || 4) === 0;
      rp.beat((down ? 1.6 : 1) * power);
      if (host.canSpawn(b) && b % host.every() === 0) spawn();
      if (str && str.on(b) && str.left(b) > 0) spawnExtra(str.fill(host.orbs ? host.orbs() : 0) - RECS.filter(function (r) { return r.extra && (r.st === "in" || r.st === "idle"); }).length);
    }
    // 인형 줄이 끝나면 남은 덤 구슬은 바로 사라짐 (칠 수 없는 구슬이 남아 있지 않게)
    var tn = tied();
    if (wasTied && !tn && !mainDraw()) RECS.forEach(function (r) { if (r.extra && (r.st === "in" || r.st === "idle")) { r.st = "out"; r.t = 0; } });
    wasTied = tn;
    // 반 박자마다: 누르고 있는 보너스 원반이 한 칸씩 그림
    var hb = Math.floor(t / (30 / curBpm));
    if (hb !== lastHalf && hb >= 0) {
      lastHalf = hb;
      RECS.forEach(function (rc) {
        if (rc.st !== "draw" || rc.mini || !bn.step(rc, hb % 2 === 0)) return;
        minis().forEach(function (m) { bn.step(m, hb % 2 === 0, rc.bn.step - m.from); }); // 작은 그림도 같은 박자에 한 칸
        sfx.step(rc.bn.step, hb % 2 === 0);
        rc.bn.onPang = function (strong) { // 도착해서 팡! 할 때: 판이 흔들리고 테두리 물결 · 진동
          shake = Math.max(shake, rc.bn.zap ? 13 : strong ? 9 : 5);
          if (rc.bn.zap) { sfx.zap(strong); fx.hit(rc.x, rc.y, rad() * 0.8, rc.col.c); } // 번개가 벽에 쾅
          rp.beat((strong ? 1.5 : 1) * power);
          if (navigator.vibrate) try { navigator.vibrate(strong ? 18 : 8); } catch (er) {}
        };
        // 그림 속 박자도 판정: 보너스를 누를 때 받은 판정 그대로 한 칸마다 판정 · 콤보 · 점수
        var g = rc.grade || GRADES[1], sp = Math.round(rc.col.pts * g.mul * (rc.bn.mul || 1) / 4 / 10) * 10; // bn.mul = 펫 레벨의 그림 점수 배율
        combo++; score += sp; host.onStep(g.name);
        judges = judges.filter(function (j) { return j.tag !== rc; }); // 앞 칸 글자는 지우고 새 글자 (겹치지 않게)
        judge(rc.x, rc.y - board.w * 0.09, g.name, g.c); judges[judges.length - 1].tag = rc;
        pop(rc.x + board.w * 0.08, rc.y, "+" + sp, rc.col.c);
        if (g.name === "PERFECT") host.burst(); else host.kick(0.6);
        // 그림 박자마다 판에 있는 원반을 전부 같이 터뜨림 (그리는 중에 새로 생긴 것도 다음 박자에) — 같은 판정 그대로
        slam(RECS.filter(function (r) { return r.extra && r.st === "in" || r.extra && r.st === "idle"; }).length, g);
        RECS.filter(function (r) { return r.st === "in" || r.st === "idle"; }).forEach(function (r) { hitRec(r, g); });
        // 홀수 칸(1·3·5·7)에 뜨고 바로 다음 칸에 터짐 → 그림 하나에 정확히 4번
        if (rc.bn.step % 2 === 1 && host.orbs) spawnExtra(host.orbs());
      });
      if (hb % 2 === 1 && host.half && host.half(b)) spawn(); // 반 박에도 뜨는 원반 (난이도 HARD · EXPERT)
    }
  }

  // 테두리 · 원반 · 얼굴 그림을 다 받았는지 — 다 받기 전엔 어두운 판만 (한꺼번에 뜨게)
  function ready() {
    function ok(im) { return im.complete && im.naturalWidth; }
    return rp.ready() && !!ok(DISC_ART) && FACES.every(function (f) { return ok(f.img); });
  }
  function whenReady() {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function wait() { if (ready() || Date.now() - t0 > 20000) res(); else setTimeout(wait, 100); })();
    });
  }
  function draw(c2d, dt) {
    ctx = c2d; lastMs += dt * 1000;
    var bx = board.x, by = board.y, bw = board.w, bh = board.h;
    if (!ready()) { ctx.fillStyle = "#120d16"; ctx.fillRect(bx, by, bw, bh); return; }
    ctx.save();
    if (shake > 0.3) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= Math.exp(-dt * 14); } else shake = 0; // 팡! 흔들림
    ctx.fillStyle = "rgba(20,14,24,0.92)"; ctx.fillRect(bx + bw * 0.04, by + bh * 0.03, bw * 0.92, bh * 0.94);
    ctx.fillStyle = "rgba(240,232,214,0.08)"; ctx.fillRect(bx + bw * 0.08, by + bh * 0.06, bw * 0.84, bh * 0.88);
    if (window.GangsiKeys && !padOn) window.GangsiKeys.board(ctx, board, cellUV, byNum ? NUM : KEYS, results.length, rad());
    bn.draw(ctx, dt, RECS); // 보너스 그림(네온 먹물 자국)
    var knot = tied(); // 인형 줄이 묶인 동안엔 덤으로 뜬 구슬도 칠 수 있음
    if (str) str.draw(ctx, board, RECS, beatNow(), dt);
    // 얼굴 태극 원반: 생김 → 기다림 → (누름: 돌며 불꽃 · 사라짐) / (안 누름: 오므라듦)
    top = [];
    for (var ri = RECS.length - 1; ri >= 0; ri--) {
      var rc = RECS[ri];
      rc.t += dt;
      if (rc.st !== "draw" && !rc.free) { rc.x = bx + rc.u * bw; rc.y = by + rc.v * bh; }
      rc.spin *= Math.exp(-dt * 1.2);
      rc.ang += (rc.spin + 0.4) * dt;
      if (rc.st === "in") {            // 아주 작게 → 살짝 넘치게 커졌다 제자리 (0.32초)
        var q = Math.min(1, rc.t / 0.32), back = 1.9;
        rc.s = 0.04 + 0.96 * (1 + (back + 1) * Math.pow(q - 1, 3) + back * Math.pow(q - 1, 2));
        if (q >= 1) { rc.st = "idle"; rc.t = 0; rc.s = 1; }
      } else if (rc.st === "idle") {
        rc.s = 1 + Math.sin(rc.t * 6) * 0.015;
        if (rc.t > LIFE) {
          var dg = drawingGrade();
          if (dg) hitRec(rc, dg); // 보너스 그림 그리는 동안 사라지는 원반: MISS 대신 그 판정 그대로 점수
          else { rc.st = "out"; rc.t = 0; if (!rc.extra) missAt(rc.x, rc.y - rc.r); } // 놓침 (덤으로 뜬 구슬은 MISS 없이 사라짐)
        }
      } else if (rc.st === "draw") {   // 보너스: 날아다니며 그림 그리기
        rc.s = rc.mini ? 0.42 : 1.05;
        fx.spin(rc.x, rc.y, rad() * (rc.mini ? 0.4 : 1), rc.ang, rc.spin, dt, rc.col.c);
        var fr = bn.update(rc, dt);
        if (fr >= 0 && rc.mini) { // 작은 그림 완성
          var mp = Math.round(rc.col.pts * fr * (rc.grade || GRADES[1]).mul * (rc.bn.mul || 1) / 10) * 10;
          score += mp; fx.hit(rc.bn.cx, rc.bn.cy, rad() * 0.8, rc.col.c); pop(rc.bn.cx, rc.bn.cy, "+" + mp, rc.col.c);
          rc.mini = 0; rc.st = "hit"; rc.t = 0.36; rc.free = 1;
        } else if (fr >= 0) {                  // 끝 (다 그림 → 크게 터짐 · ×2 / 손 뗌 → 그린 만큼)
          var bonus = Math.round(rc.col.pts * (0.5 + 1.5 * fr) * (rc.mul || 1) * (rc.bn.mul || 1) / 10) * 10;
          if (fr >= 1) sfx.finish();
          // 그림이 끝나면 판에 남은 원반도 모두 같은 판정으로 터뜨림 (끝나자마자 MISS 가 줄줄이 뜨지 않게)
          RECS.filter(function (r) { return r.st === "in" || r.st === "idle"; }).forEach(function (r) { hitRec(r, rc.grade || GRADES[1]); });
          minis().forEach(bn.release); // 큰 그림이 끝나면 작은 그림도 함께 끝 (일찍 떼면 그린 만큼)
          score += bonus;
          fx.hit(rc.x, rc.y, rad() * (fr >= 1 ? 1.8 : 1), rc.col.c);
          if (fr >= 1) fx.hit(rc.bn.cx, rc.bn.cy, rad() * 2.4, rc.col.c);
          pop(rc.bn.cx, rc.bn.cy, (fr >= 1 ? rc.bn.label + "! +" : "+") + bonus, rc.col.c, fr >= 1);
          if (holdRec === rc) holdRec = null;
          rc.st = "hit"; rc.t = 0; rc.free = 1; rc.spin = 30;
        }
      } else if (rc.st === "hit") {    // 돌면서 살짝 부풀었다가 작아지며 사라짐 (0.6초) · 도는 동안 불꽃
        var hq = Math.min(1, rc.t / 0.6);
        rc.s = hq < 0.2 ? 1 + hq * 0.9 : 1.18 * (1 - (hq - 0.2) / 0.8);
        rc.a = 1 - Math.max(0, hq - 0.55) / 0.45;
        fx.spin(rc.x, rc.y, rad() * Math.max(0.05, rc.s), rc.ang, rc.spin, dt, rc.col.c);
        if (hq >= 0.8 && !rc.gone) { rc.gone = 1; fx.vanish(rc.x, rc.y, rad(), rc.col.c); } // 퍽
        if (hq >= 1) { RECS.splice(ri, 1); continue; }
      } else {                          // 안 누름: 오므라들며 흐려짐 (0.25초)
        var oq = Math.min(1, rc.t / 0.25);
        rc.s = 1 - oq; rc.a = 1 - oq;
        if (oq >= 1) { RECS.splice(ri, 1); continue; }
      }
      rc.r = rad() * Math.max(0.01, rc.s);
      if (rc.st === "in" || rc.st === "idle") top.push(rc); else drawRecord(rc);
    }
    drawMiss(dt);
    fx.draw(ctx, dt);
    drawPops(dt, bx, by, bw);
    drawJudges(dt, bw);
    top.forEach(function (rc) { drawWaiting(rc, knot); });
    rp.draw(ctx, bx, by, bw, bh, dt); // 태극 테두리 (박자마다 출렁)
    ctx.restore();
  }

  function reset() {
    RECS.length = 0; pops = []; judges = []; results = []; score = 0; combo = 0; holdRec = null; holdKey = holdPtr = -1;
    lastBeat = lastHalf = -1; shake = 0; if (str) str.reset();
  }
  return {
    setBoard: function (r) { board = r; }, update: update, draw: draw, down: down, reset: reset,
    results: function () { return results; }, ready: ready, whenReady: whenReady, score: function () { return score; }, combo: function () { return combo; },
    recs: function () { return RECS; }, setPower: function (p) { power = p; }
  };
  }
})();
