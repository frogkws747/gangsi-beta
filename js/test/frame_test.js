/**
 * 시험 화면: 태극 테두리 출렁임 + 얼굴 태극 원반 (frame_test.html · 테스트 서버 전용)
 * 곡을 틀고 박자마다 GangsiRipple.beat() — 마디 첫 박은 더 세게
 * 얼굴 태극 원반 (예전엔 LP판): 박자마다 판 위 아무 데나 아주 작게 생겨서 통 커진다 (라벨 = 곡 주인 얼굴, 아무나)
 *   누르면 휙 돌며 테두리에서 불꽃이 튀고, 돌면서 작아져 사라짐 · 안 누르면 2초 뒤 오므라들며 사라짐
 *   색 = 점수: 파랑 100 · 초록 150 · 보라 200 · 빨강 300(보너스) · 금색 500(보너스) — 테두리를 그 색 네온 먹물이 감쌈
 *   보너스(빨강 · 금색): 누르고 있으면 반 박자마다 한 칸씩 터지며 네온 먹물로 별 · 달 · 큰 원 · ∞ 를 그림 (8칸 = 4박자)
 *     다 그리면 크게 터지고 ×2 · 중간에 손을 떼면 그린 만큼만 (disc_bonus.js)
 *   판정: 누른 순간이 박자에 얼마나 가까운지 — PERFECT ±70ms(×1.5) · GREAT ±130ms(×1) · GOOD ±200ms(×0.6, 한 박의 40%까지) · 그 밖 MISS
 *   보너스 그림 속 박자(반 박자 한 칸)마다 판정 글자 · 콤보 · 점수(원반 점수 × 판정 배율 ÷ 4) — 판정은 보너스를 누를 때 받은 것
 *   박자 안내: 원반마다 바깥 고리가 박자에 맞춰 오므라들어 테두리에 닿는 순간이 박자
 *     빈 칸 누름 · 안 누르고 놓침도 MISS (단, 보너스 그림을 그리는 동안 사라지는 원반은 그 보너스 판정 그대로 점수) · 연속 콤보 표시 · 타격음은 disc_sfx.js (코드 합성)
 *   키보드: 판 안을 보이지 않는 3×3 칸으로 나눠 칸마다 키 하나 — Q W E / A S D / Z X C (숫자 키패드 7 8 9 / 4 5 6 / 1 2 3)
 *   판은 빈 칸 중 아무 칸, 칸 안에서도 살짝 어긋난 자리에 생김 · 컴퓨터(마우스 · 키보드)에선 판 아래에 키 글자가 뜸
 */
(function () {
  var L = window.GangsiLab, S = L.stage, A = L.audio;
  var cv = document.getElementById("ft-canvas"), ctx = cv.getContext("2d");
  var W = 0, H = 0, dpr = 1;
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
  // 곡 주인 얼굴 (얼굴 가운데 · 그림 비율)
  var FACES = [["mimi", 0.45, 0.54], ["nabi", 0.5, 0.5], ["hwarang", 0.5, 0.52], ["yuna", 0.5, 0.52], ["riri", 0.52, 0.52]].map(function (r) {
    return { img: img("./assets/chars/" + r[0] + "_portrait.webp?v=1"), fx: r[1], fy: r[2] };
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
  // 보너스(빨강 · 금색)는 5콤보 이상일 때 10% 확률로만 (그림 그리는 중엔 안 나옴). 나머지는 파랑 · 초록 · 보라
  function pickColor() {
    var drawing = RECS.some(function (r) { return r.st === "draw"; });
    var bonus = combo >= 5 && !drawing && Math.random() < 0.1;
    var list = COLORS.filter(function (c) { return !!c.bonus === bonus; });
    var tot = 0, i; for (i = 0; i < list.length; i++) tot += list[i].w;
    var r = Math.random() * tot; for (i = 0; i < list.length; i++) { r -= list[i].w; if (r < 0) return list[i]; }
    return list[0];
  }
  var score = 0, pops = [], bn = null, holdRec = null, holdKey = -1, holdPtr = -1, lastHalf = -1;
  var shake = 0, combo = 0, judges = [], curBpm = 120, cuePh = 0;
  var sfx = window.GangsiDiscSfx.create(function () { try { A.unlock(); return A.getContext(); } catch (e) { return null; } });
  // 박자 판정: 지금이 가장 가까운 박자에서 몇 초 어긋났는지
  function beatErr() {
    var t = src ? actx.currentTime - start - song.firstBeatSec - (L.settings && L.settings.offsetMs || 0) / 1000 : demoT;
    var bl = 60 / curBpm, ph = t / bl;
    return Math.abs(ph - Math.round(ph)) * bl;
  }
  var GRADES = [
    { name: "PERFECT", win: 0.07, mul: 1.5, c: "255,225,120" },
    { name: "GREAT", win: 0.13, mul: 1, c: "120,220,255" },
    { name: "GOOD", win: 0.2, mul: 0.6, c: "140,235,150" }
  ];
  // 빠른 곡에서도 박자 사이 한가운데(엇박)만은 MISS 가 되게: 한 박의 40% 까지만
  function grade() { var e = beatErr(), cap = 0.4 * 60 / curBpm; for (var i = 0; i < GRADES.length; i++) if (e <= Math.min(GRADES[i].win, cap)) return GRADES[i]; return null; }
  function judge(x, y, name, c) { judges.push({ x: x, y: y, name: name, c: c, t: 0 }); }
  function missAt(x, y) {
    combo = 0; judge(x, y, "MISS", "170,160,170"); sfx.miss(); MV.miss();
    if (navigator.vibrate) try { navigator.vibrate(40); } catch (er) {}
  } // 점수 · 점수 글자 · 보너스 그리기
  function pop(x, y, text, c, big) { pops.push({ x: x, y: y, text: text, c: c, t: 0, big: big }); }
  var KEYS = ["Q", "W", "E", "A", "S", "D", "Z", "X", "C"];
  var PAD = ["Numpad7", "Numpad8", "Numpad9", "Numpad4", "Numpad5", "Numpad6", "Numpad1", "Numpad2", "Numpad3"];
  var RR = 0.105; // 판 반지름 (판 너비 비율)
  var showKeys = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches; // 컴퓨터면 글자 보이기
  function cellUV(c) { return [0.16 + (c % 3 + 0.5) * 0.68 / 3, 0.15 + (Math.floor(c / 3) + 0.5) * 0.7 / 3]; }
  function spawn() {
    var used = {};
    RECS.forEach(function (r) { if (r.st === "in" || r.st === "idle") used[r.cell] = 1; });
    var free = [];
    for (var c = 0; c < 9; c++) if (!used[c]) free.push(c);
    if (!free.length || 9 - free.length >= MAX) return;
    var cell = free[Math.floor(Math.random() * free.length)], uv = cellUV(cell);
    var u = uv[0] + (Math.random() - 0.5) * 0.02, v = uv[1] + (Math.random() - 0.5) * 0.07; // 칸 안에서 살짝 어긋나게
    var x = board.x + u * board.w, y = board.y + v * board.h;
    RECS.push({ cell: cell, u: u, v: v, x: x, y: y, face: FACES[Math.floor(Math.random() * FACES.length)], st: "in", t: 0, ang: Math.random() * 6.3, spin: 0, s: 0, a: 1, r: 0, col: pickColor() });
    fx.appear(x, y, board.w * RR);
  }
  // 보너스 그림을 그리는 중이면 그 판정(GRADES 하나), 아니면 null
  function drawingGrade() { var d = RECS.filter(function (r) { return r.st === "draw"; })[0]; return d ? d.grade : null; }
  function hitRec(rc, forced) {
    var g = forced || grade();
    if (!g) { // 박자 밖: 원반이 금 가며 흐려짐 · 0점
      rc.st = "out"; rc.t = 0; rc.missed = 1;
      fx.vanish(rc.x, rc.y, rc.r * 0.5, "150,140,150");
      missAt(rc.x, rc.y - rc.r);
      return;
    }
    combo++;
    rc.mul = g.mul; rc.grade = g;
    if (g.name === "PERFECT") MV.burst(); else MV.kick(0.6);
    judge(rc.x, rc.y - rc.r * 1.2, g.name, g.c);
    sfx.hit(g.name, COLORS.indexOf(rc.col) < 0 ? 4 : COLORS.indexOf(rc.col));
    if (rc.col.bonus && !forced) { // 보너스: 판 가운데 큰 그림을 그리러 날아감
      fx.hit(rc.x, rc.y, rc.r, rc.col.c);
      bn.start(rc, board.x + board.w * 0.5, board.y + board.h * 0.5, board.w * 0.3);
      holdRec = rc;
      if (navigator.vibrate) try { navigator.vibrate([15, 40, 15]); } catch (er) {}
      return;
    }
    rc.st = "hit"; rc.t = 0; rc.spin = 30;
    fx.hit(rc.x, rc.y, rc.r, rc.col.c);
    var pts = Math.round(rc.col.pts * g.mul / 10) * 10;
    score += pts; pop(rc.x, rc.y + rc.r * 0.2, "+" + pts, rc.col.c);
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (er) {}
  }
  var missCell = -1, missT = 0; // 빈 칸을 눌렀을 때 그 칸이 잠깐 붉게
  var fx = window.GangsiLpFx.create(); // 생김 · 누름 · 돌기 · 사라짐 이펙트
  bn = window.GangsiDiscBonus.create(fx);
  var MV = window.FrameMV;
  var song = MV.song, gain = null, actx = null, src = null, start = 0, lastBeat = -1, power = 1, lastMs = 0, demoT = 0;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
  }
  addEventListener("resize", resize); resize();

  var sel = document.getElementById("ft-song");
  sel.innerHTML = (S.SONG_ORDER || Object.keys(S.SONGS)).map(function (id) { return '<option value="' + id + '">' + S.SONGS[id].title + " · " + Math.round(S.SONGS[id].bpm) + " BPM</option>"; }).join("");
  sel.value = song.id;
  // 곡 영상 장치는 불러올 때 곡이 정해짐 → 곡을 바꾸면 그 곡으로 다시 불러옴
  sel.addEventListener("change", function () { location.search = "?song=" + encodeURIComponent(sel.value); });
  document.getElementById("ft-power").addEventListener("input", function (e) { power = Number(e.target.value) / 100; document.getElementById("ft-pv").textContent = e.target.value + "%"; });
  document.getElementById("ft-play").addEventListener("click", function () { if (src) stop(); else play(); });

  function stop() { try { src.stop(); } catch (e) {} src = null; MV.stop(); document.getElementById("ft-play").textContent = "▶ 음악 틀기"; }
  function play() {
    A.unlock(); actx = A.getContext();
    if (src) stop();
    var s = song;
    document.getElementById("ft-play").textContent = "⏳ 불러오는 중…";
    fetch(s.url).then(function (r) { return r.arrayBuffer(); }).then(function (d) {
      return new Promise(function (ok, no) { var p = actx.decodeAudioData(d, ok, no); if (p && p.then) p.then(ok, no); });
    }).then(function (buf) {
      if (s !== song) return;
      gain = actx.createGain(); gain.gain.value = 0.9; gain.connect(actx.destination);
      src = actx.createBufferSource(); src.buffer = buf; src.connect(gain);
      start = actx.currentTime + 0.25; src.start(start); lastBeat = -1;
      MV.start(actx, start, gain); // 뮤직비디오(배경 영상 · 댄스 클립)를 곡 시계에 맞춰
      src.onended = function () { if (src && src.buffer === buf) stop(); };
      document.getElementById("ft-play").textContent = "■ 멈추기";
    });
  }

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
      ctx.shadowColor = "rgba(" + c + ",1)"; ctx.shadowBlur = layer ? r * 0.25 : 0;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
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
      ctx.globalAlpha = u > 0.65 ? (1 - u) / 0.35 : 1;
      ctx.font = "italic 900 " + fs.toFixed(0) + "px sans-serif";
      ctx.lineWidth = fs * 0.2; ctx.strokeStyle = "rgba(10,6,14,0.9)"; ctx.strokeText(j.name, x, y);
      var g = ctx.createLinearGradient(0, y - fs / 2, 0, y + fs / 2);
      g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "rgb(" + j.c + ")"); g.addColorStop(1, miss ? "#5a5060" : "rgb(" + j.c + ")");
      ctx.shadowColor = "rgba(" + j.c + "," + (miss ? 0.3 : 1) + ")"; ctx.shadowBlur = fs * (perfect ? 0.8 : 0.4);
      ctx.fillStyle = g; ctx.fillText(j.name, x, y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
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
      ctx.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
      ctx.font = "900 " + fs.toFixed(0) + "px sans-serif";
      ctx.lineWidth = fs * 0.16; ctx.strokeStyle = "rgba(10,6,14,0.85)";
      ctx.shadowColor = "rgba(" + p.c + ",1)"; ctx.shadowBlur = fs * 0.5;
      var y = p.y - u * (p.big ? 20 : 34);
      ctx.strokeText(p.text, p.x, y);
      ctx.fillStyle = "rgb(" + p.c + ")"; ctx.fillText(p.text, p.x, y);
      ctx.shadowBlur = 0; ctx.fillStyle = "#fff"; ctx.globalAlpha *= 0.55; ctx.fillText(p.text, p.x, y - fs * 0.04);
    }
    ctx.globalAlpha = 1;
    // 총점 (판 위쪽)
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
  function drawKey(rc) {
    var k = KEYS[rc.cell], fs = Math.max(11, rc.r * 0.42), y = rc.y + rc.r * 1.05 + fs * 0.2, w = fs * 1.5, h = fs * 1.25;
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
  // 박자 안내 고리: 한 박 동안 크게 → 원반 테두리로 오므라듦 (닿는 순간 = 누를 때)
  //   잘 보이게: 겉빛 번짐 + 흰 심지 + 고리를 따라 도는 혜성 4개 + 닿을 자리(원반 테두리) 점선 표적 + 닿기 직전 번쩍
  function drawCue(rc) {
    // 고리 크기는 원반이 '퐁' 하고 커지는 동안에도 원래 크기 기준 → 생길 때 고리가 밖으로 튀어나갔다 오므라드는(고리가 두 번처럼 보이는) 일이 없게
    var ph = cuePh, base = rc.r / Math.max(0.01, rc.s), r = base * (1.02 + 0.75 * (1 - ph)), c = rc.col.c;
    var a = (0.5 + 0.5 * ph) * rc.a * (rc.st === "in" ? Math.min(1, rc.t / 0.12) : 1), T = performance.now() / 1000, i;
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
    ctx.strokeStyle = "rgb(" + c + ")"; ctx.lineWidth = 8 + 10 * ph; ctx.shadowColor = "rgb(" + c + ")"; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(rc.x, rc.y, r, 0, Math.PI * 2); ctx.stroke();
    // 색 고리 + 흰 심지
    ctx.shadowBlur = 10 + 10 * ph;
    ctx.globalAlpha = a; ctx.lineWidth = 3 + 4 * ph;
    ctx.beginPath(); ctx.arc(rc.x, rc.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255," + (0.55 + 0.45 * ph).toFixed(2) + ")"; ctx.lineWidth = 1.2 + 1.3 * ph;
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
    // 닿기 직전(마지막 15%): 테두리가 번쩍
    if (ph > 0.85) {
      var f = (ph - 0.85) / 0.15;
      var g = ctx.createRadialGradient(rc.x, rc.y, base * 0.85, rc.x, rc.y, base * 1.5);
      g.addColorStop(0, "rgba(" + c + ",0)"); g.addColorStop(0.35, "rgba(" + c + "," + (0.55 * f).toFixed(2) + ")"); g.addColorStop(1, "rgba(" + c + ",0)");
      ctx.globalAlpha = rc.a; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(rc.x, rc.y, base * 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // 보너스 원반 위 "꾹!" (누르고 있어야 그림을 그림)
  function drawHold(rc) {
    var fs = Math.max(11, rc.r * 0.42), y = rc.y - rc.r * 1.12 - Math.abs(Math.sin(lastMs / 180)) * 4;
    ctx.save();
    ctx.globalAlpha = Math.min(1, rc.s) * rc.a;
    ctx.font = "900 " + fs.toFixed(0) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = fs * 0.22; ctx.strokeStyle = "rgba(10,6,14,0.9)"; ctx.strokeText("꾹!", rc.x, y);
    ctx.shadowColor = "rgba(" + rc.col.c + ",1)"; ctx.shadowBlur = fs * 0.6;
    ctx.fillStyle = "rgb(" + rc.col.c + ")"; ctx.fillText("꾹!", rc.x, y);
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
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    var c = PAD.indexOf(e.code);
    if (c < 0) c = KEYS.indexOf((e.key || "").toUpperCase());
    if (c < 0 && /^Key[A-Z]$/.test(e.code)) c = KEYS.indexOf(e.code.slice(3)); // 한글 자판이어도 자리로
    if (c < 0) return;
    e.preventDefault();
    if (!showKeys) showKeys = true; // 키보드를 쓰면 글자 보이기
    var rc = RECS.filter(function (r) { return r.cell === c && (r.st === "in" || r.st === "idle"); })[0];
    if (rc) { hitRec(rc); if (rc.st === "draw") holdKey = c; }
    else { missCell = c; missT = 0.25; var uv = cellUV(c); missAt(board.x + uv[0] * board.w, board.y + uv[1] * board.h); }
  });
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

  // 판 누르기: 휙 돌고 한 번에 불꽃이 확 튐
  cv.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    var hitAny = false;
    RECS.forEach(function (rc) {
      if (hitAny || (rc.st !== "in" && rc.st !== "idle") || Math.hypot(e.clientX - rc.x, e.clientY - rc.y) > Math.max(rc.r, board.w * 0.09) * 1.15) return;
      hitAny = true;
      hitRec(rc);
      if (rc.st === "draw") holdPtr = e.pointerId;
    });
    // 판 안 빈 곳을 누르면 MISS
    if (!hitAny && e.clientX > board.x + board.w * 0.1 && e.clientX < board.x + board.w * 0.9 && e.clientY > board.y + board.h * 0.08 && e.clientY < board.y + board.h * 0.92) missAt(e.clientX, e.clientY);
  });

  function frame(ms) {
    requestAnimationFrame(frame);
    var dt = lastMs ? Math.min(0.05, (ms - lastMs) / 1000) : 0.016; lastMs = ms;
    // 테두리 · 원반 · 얼굴 그림을 다 받기 전엔 어두운 화면만 (다 받으면 한꺼번에)
    var okIm = function (im) { return im.complete && im.naturalWidth; };
    if (!rp.ready() || !okIm(DISC_ART) || !FACES.every(function (f) { return okIm(f.img); })) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = "#120d16"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(246,226,176,0.6)"; ctx.font = "700 15px sans-serif"; ctx.textAlign = "center"; ctx.fillText("불러오는 중…", W / 2, H / 2);
      return;
    }
    // 박자: 음악이 있으면 곡 박자, 없으면 120 BPM 시범 박자
    var bpm = curBpm = src ? song.bpm : 120, t = src ? actx.currentTime - start - song.firstBeatSec : (demoT += dt);
    var b = Math.floor(t / (60 / bpm));
    if (b !== lastBeat && b >= 0) {
      lastBeat = b;
      var down = b % (song.beatsPerBar || 4) === 0;
      rp.beat((down ? 1.6 : 1) * power);
      MV.kick(down ? 1 : 0.6);
      spawn();
    }
    // 반 박자마다: 누르고 있는 보너스 원반이 한 칸씩 그림
    var hb = Math.floor(t / (30 / bpm));
    if (hb !== lastHalf && hb >= 0) {
      lastHalf = hb;
      RECS.forEach(function (rc) {
        if (rc.st !== "draw" || !bn.step(rc, hb % 2 === 0)) return;
        sfx.step(rc.bn.step, hb % 2 === 0);
        rc.bn.onPang = function (strong) { // 도착해서 팡! 할 때: 판이 흔들리고 테두리 물결 · 진동
          shake = Math.max(shake, strong ? 9 : 5);
          rp.beat((strong ? 1.5 : 1) * power);
          if (navigator.vibrate) try { navigator.vibrate(strong ? 18 : 8); } catch (er) {}
        };
        // 그림 속 박자도 판정: 보너스를 누를 때 받은 판정 그대로 한 칸마다 판정 · 콤보 · 점수
        var g = rc.grade || GRADES[1], sp = Math.round(rc.col.pts * g.mul / 4 / 10) * 10;
        combo++; score += sp;
        judges = judges.filter(function (j) { return j.tag !== rc; }); // 앞 칸 글자는 지우고 새 글자 (겹치지 않게)
        judge(rc.x, rc.y - board.w * 0.09, g.name, g.c); judges[judges.length - 1].tag = rc;
        pop(rc.x + board.w * 0.08, rc.y, "+" + sp, rc.col.c);
        if (g.name === "PERFECT") MV.burst(); else MV.kick(0.6);
        // 그림 박자마다 판에 있는 원반을 전부 같이 터뜨림 (그리는 중에 새로 생긴 것도 다음 박자에) — 같은 판정 그대로
        RECS.filter(function (r) { return r.st === "in" || r.st === "idle"; }).forEach(function (r) { hitRec(r, g); });
      });
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var LO = MV.rect(W, H), bw = LO.board.w, bh = LO.board.h, bx = LO.board.x, by = LO.board.y;
    var bg = ctx.createRadialGradient(bx + bw / 2, by + bh / 2, 10, bx + bw / 2, by + bh / 2, Math.max(bw, bh) * 0.9);
    bg.addColorStop(0, "#3a2a3a"); bg.addColorStop(1, "#120d16");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // 뮤직비디오 (세로 = 위 · 가로 = 왼쪽)
    var mt = src ? actx.currentTime - start : 0, ph = t / (60 / bpm);
    cuePh = ph - Math.floor(ph); // 박자 안에서 어디쯤 (0 → 1, 1 = 다음 박)
    MV.update(mt);
    MV.draw(ctx, mt, Math.max(0, 1 - (ph - Math.floor(ph)) * 2.5));
    if (shake > 0.3) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= Math.exp(-dt * 14); } else shake = 0; // 팡! 흔들림
    ctx.fillStyle = "rgba(240,232,214,0.08)"; ctx.fillRect(bx + bw * 0.08, by + bh * 0.06, bw * 0.84, bh * 0.88);
    board = { x: bx, y: by, w: bw, h: bh };
    bn.draw(ctx, dt, RECS); // 보너스 그림(네온 먹물 자국)
    // 얼굴 태극 원반: 생김 → 기다림 → (누름: 돌며 불꽃 · 사라짐) / (안 누름: 오므라듦)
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
          else { rc.st = "out"; rc.t = 0; missAt(rc.x, rc.y - rc.r); } // 놓침
        }
      } else if (rc.st === "draw") {   // 보너스: 날아다니며 그림 그리기
        rc.s = 1.05;
        fx.spin(rc.x, rc.y, bw * RR, rc.ang, rc.spin, dt, rc.col.c);
        var fr = bn.update(rc, dt);
        if (fr >= 0) {                  // 끝 (다 그림 → 크게 터짐 · ×2 / 손 뗌 → 그린 만큼)
          var bonus = Math.round(rc.col.pts * (0.5 + 1.5 * fr) * (rc.mul || 1) / 10) * 10;
          if (fr >= 1) sfx.finish();
          // 그림이 끝나면 판에 남은 원반도 모두 같은 판정으로 터뜨림 (끝나자마자 MISS 가 줄줄이 뜨지 않게)
          RECS.filter(function (r) { return r.st === "in" || r.st === "idle"; }).forEach(function (r) { hitRec(r, rc.grade || GRADES[1]); });
          score += bonus;
          fx.hit(rc.x, rc.y, bw * RR * (fr >= 1 ? 1.8 : 1), rc.col.c);
          if (fr >= 1) fx.hit(rc.bn.cx, rc.bn.cy, bw * RR * 2.4, rc.col.c);
          pop(rc.bn.cx, rc.bn.cy, (fr >= 1 ? rc.bn.label + "! +" : "+") + bonus, rc.col.c, fr >= 1);
          if (holdRec === rc) holdRec = null;
          rc.st = "hit"; rc.t = 0; rc.free = 1; rc.spin = 30;
        }
      } else if (rc.st === "hit") {    // 돌면서 살짝 부풀었다가 작아지며 사라짐 (0.6초) · 도는 동안 불꽃
        var hq = Math.min(1, rc.t / 0.6);
        rc.s = hq < 0.2 ? 1 + hq * 0.9 : 1.18 * (1 - (hq - 0.2) / 0.8);
        rc.a = 1 - Math.max(0, hq - 0.55) / 0.45;
        fx.spin(rc.x, rc.y, bw * RR * Math.max(0.05, rc.s), rc.ang, rc.spin, dt, rc.col.c);
        if (hq >= 0.8 && !rc.gone) { rc.gone = 1; fx.vanish(rc.x, rc.y, bw * RR, rc.col.c); } // 퍽
        if (hq >= 1) { RECS.splice(ri, 1); continue; }
      } else {                          // 안 누름: 오므라들며 흐려짐 (0.25초)
        var oq = Math.min(1, rc.t / 0.25);
        rc.s = 1 - oq; rc.a = 1 - oq;
        if (oq >= 1) { RECS.splice(ri, 1); continue; }
      }
      rc.r = bw * RR * Math.max(0.01, rc.s);
      drawRecord(rc);
      if (rc.st === "in" || rc.st === "idle") drawCue(rc);
      if (showKeys && (rc.st === "in" || rc.st === "idle")) drawKey(rc);
      if (rc.col.bonus && (rc.st === "in" || rc.st === "idle")) drawHold(rc);
    }
    drawMiss(dt);
    fx.draw(ctx, dt);
    drawPops(dt, bx, by, bw);
    drawJudges(dt, bw);
    rp.draw(ctx, bx, by, bw, bh, dt);
  }
  requestAnimationFrame(frame);
  window.FrameTest = { ready: function () { return rp.ready(); }, judges: function () { return judges.map(function (j) { return j.name; }); }, recs: function () { return RECS; }, bn: bn, err: beatErr, combo: function () { return combo; }, score: function () { return score; } }; // 자동 점검용
})();
