/**
 * 차원문과 보스방 (hunt_room) — 사념체를 다 다스리면 근처에 차원문이 열림 → 들어가면 그 원귀가 살던 자리가 통째로 뜯겨 떠 있는 방에서 본체하고만 싸움
 * - 문은 들어갈 때까지 열려 있음: 더 모으고 싶으면 밖에서 계속 싸워도 됨. 대신 오래 있을수록 새로 나오는 사념체가 세짐 (grow · X.ROOM.grow)
 * - 돌섬 가장자리는 결계: 이단도 본체도 못 나감. 본체의 기술은 hunt_boss.js
 * - 문 그림은 시작할 때의 이계의 문 그대로(hunt_gate.js 의 kit), 땅의 벼랑은 언덕과 같은 돌(hunt_hill.js 의 bake), 배경 · 바닥 · 놓는 것은 assets/pixel/room_<원귀>.webp (tools/room_dots.py → hunt_roomdata.js)
 * - 배경 그림을 못 불러오면 그 단의 돌섬으로 대신함
 * - 돌섬의 가운데 = 들어갈 때 이단이 있던 자리에서 정함 → 동료 · 검 · 술법이 그대로 이어짐. 크기 단위는 도트
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, TAU = Math.PI * 2, W = null, ART = {}, SY = 0.79, AX = 250, AY = 150, FX = 300, TALL = 84; // AX · AY = 걸을 수 있는 반지름 · FX = 돌섬 반지름 · TALL = 벼랑 높이
  var SHUT = 0.55, FALL = 1.25, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], ISLE = { tiers: [{ h: TALL, poly: [] }], stair: [], slope: [] }, HALL = { tiers: [{ h: TALL, poly: [[-272, 2], [-216, -100], [-113, -168], [113, -168], [216, -100], [272, 2]] }], stair: [], slope: [] };
  (function () { for (var i = 0; i < 30; i++) { var a = i / 30 * TAU, r = FX + Math.sin(a * 5 + 1) * 5 + Math.sin(a * 9) * 4; ISLE.tiers[0].poly.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r * 0.62)]); if (i && i < 15) HALL.tiers[0].poly.push([Math.round(Math.cos(a) * (r - 20)), Math.round(Math.sin(a) * r * 0.62)]); } })();
  var MOTE = { dust: ["dot", "255,226,180", "150,120,110", 0.1, 24, 14, 26], ember: ["dot", "255,200,90", "240,90,30", 0.34, 90, 10, 34], snow: ["dot", "245,250,255", "170,190,230", 0.2, -130, 16, 70], rain: ["rain", "170,225,255", "90,150,210", 1.5, -260, 0, 60], petal: ["petal", "255,150,215", "190,80,220", 0.13, -90, 18, 30], leaf: ["leaf", "130,230,140", "60,150,90", 0.14, -80, 14, 24], ash: ["ash", "190,90,100", "110,50,70", 0.12, -90, 22, 34], feather: ["petal", "120,100,200", "60,50,110", 0.13, -100, 24, 24], wisp: ["dot", "150,220,255", "60,120,240", 0.16, 70, 18, 34] };
  function look(foe) { var id = foe.id, d = (window.GangsiRoomData || {})[id], m = P.img("room_" + id); if (!d || !m.naturalWidth) return null; d.T = d.T || { id: id, acc: d.acc, tint: [1, 1, 1], mote: MOTE[d.mote], set: d.set, tile: P.paint("tile" + id, 256, 256, function (g) { g.drawImage(m, d.at.tile[0], d.at.tile[1], 256, 256, 0, 0, 256, 256); }) }; return d; } // 그 원귀의 방
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function soft(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function hash(a, b) { var v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }

  // ---------- 차원문 ----------
  function flat(x, y) { for (var i = -110; i <= 110; i += 20) for (var j = -36; j <= 120; j += 13) if (H.hill.tall(x + i, y + j)) return false; return true; }
  function place(D) { // 이단 가까이의 평평한 자리. 되도록 위쪽
    var x = Math.round(W.x / P.U), y = Math.round(W.y / P.U), r, i, a; for (r = 120; r < 620; r += 40) for (i = 0; i < 16; i++) { a = -TAU / 4 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) / 16 * TAU; D.x = x + Math.round(Math.cos(a) * r); D.y = y + Math.round(Math.sin(a) * r); if (flat(D.x, D.y)) return; }
  }
  function open() {
    var D = W.door = { t: 0, n: 0, x: 0, y: 0 }; place(D); W.safe = Math.max(W.safe, 1); W.bad = []; W.zones = [];
    W.foes.forEach(function (f) { if (f.dead || f.mob) return; f.dead = true; W.fx.push({ k: "soul", f: f, hz: f.hz, x: f.x, y: f.y - f.h * 0.4, r: f.r, t: 0, max: 0.9, h: f.h, right: f.right }); });
    W.gems.forEach(function (g) { g.go = Math.max(g.go, 0.35); }); if (H.banner) H.banner("차원문이 열렸다!", "#9ff4ea");
  }
  function grow() { return W && W.door && !W.st.trial ? 1 + W.door.t / 60 * X.ROOM.grow : 1; } // 문 밖에 오래 있을수록 (새 수련은 마음껏 키우라고 연 시간이라 안 세짐)
  var CUE = [[0.05, "slit"], [0.45, "sign", 0], [0.65, "sign", 1], [0.85, "sign", 2], [1.05, "sign", 3], [1.25, "door"]];
  function step(dt) {
    var D = W.door, R = W.room; if (!P.on || W.over) return;
    if (D) {
      D.t += dt; while (D.n < CUE.length && D.t >= CUE[D.n][0]) { H.sfx.gate(CUE[D.n][1], CUE[D.n][2] || 0); if (D.n++ === 5) { H.fx.shake(10); H.buzz([30, 30, 50]); } }
      if (D.t > 1.75 && Math.abs(W.x / P.U - D.x) < 42 && W.y / P.U > D.y - 24 && W.y / P.U < D.y + 13) { W.trip = { t: 0, x: D.x * P.U, y: (D.y - 4) * P.U }; W.bad = []; W.fx = W.fx.filter(function (p) { return p.k !== "text"; }); H.sfx.gate("pull"); H.buzz([20, 20, 40]); }
    }
    if (R) { R.t += dt; if (R.hit) R.hit.t += dt; if (!R.met && R.t > 0.95) { R.met = true; H.boss.enter(); } hold(W, 0); W.bosses.forEach(function (f) { hold(f, 16); }); W.loot.forEach(function (q) { hold(q, 6); }); W.bad = W.bad.filter(function (s) { return far(s) < 1.16; }); }
  }
  function trip(dt) { // 문에서 돌섬까지 (세상은 멈춰 있고 음악과 박자는 그대로)
    var T = W.trip; T.t += dt; W.safe = 1.2; W.moving = false; W.face = "up"; if (T.t < SHUT) { W.x += (T.x - W.x) * Math.min(1, dt * 7); W.y += (T.y - W.y) * Math.min(1, dt * 7); }
    if (T.t < FALL) return; W.trip = W.door = null; W.room = { x: W.x, y: W.y - 96 * P.U, t: 0, hit: null, met: false, d: look(W.cfg.foe), crack: [] }; if (W.room.d) W.room.T = W.room.d.T; W.mobs = []; W.foes = []; W.bad = []; W.zones = []; W.shots = [];
    W.gems.forEach(function (g) { W.xp += g.v; }); W.gems = []; H.world.grab(); H.hill.off(); W.trail = []; W.pets.forEach(function (p, i) { p.x = W.x - 26 - i * 20; p.y = W.y + 8; p.hz = 0; }); H.gate.out(); H.sfx.gate("land"); H.fx.shake(12); H.buzz(40);
  }

  // ---------- 결계 ----------
  function far(o) { var R = W.room; return Math.hypot((o.x - R.x) / P.U / AX, (o.y - R.y) / P.U / AY); } // 1 = 결계
  function hold(o, pad) { var R = W.room, x = (o.x - R.x) / P.U, y = (o.y - R.y) / P.U, e = Math.hypot(x / (AX - pad), y / (AY - pad)); if (e > 1) { o.x = R.x + x / e * P.U; o.y = R.y + y / e * P.U; } }
  function ray(f, a) { // f 에서 a 쪽으로 결계까지 (세상 칸)
    var R = W.room, A = (AX - 16) * P.U, B = (AY - 16) * P.U, x = (f.x - R.x) / A, y = (f.y - R.y) / B, u = Math.cos(a) / A, v = Math.sin(a) / B, p = u * u + v * v, q = x * u + y * v, c = x * x + y * y - 1; return Math.max(0, (-q + Math.sqrt(Math.max(0, q * q - p * c))) / p);
  }
  function crash(f) { var R = W.room, a = Math.atan2((f.y - R.y) / AY, (f.x - R.x) / AX), G = R.d && R.d.glass; R.hit = { t: 0, x: Math.cos(a) * AX, y: Math.sin(a) * AY };
    if (G && Math.sin(a) < -0.5) { var b = 0; G.forEach(function (q, i) { if (Math.abs(q[0] + q[2] / 2 - R.hit.x) < Math.abs(G[b][0] + G[b][2] / 2 - R.hit.x)) b = i; }); if (R.crack.length < 9) R.crack.push([b, Math.random()]); } } // 가까운 거울에 금이 감

  // ---------- 그림: 허공 ----------
  function sky(T) { // 사방으로 이어지는 어두운 구름
    return P.paint("void" + T.acc, 256, 256, function (g) {
      var I = g.createImageData(256, 256), d = I.data, a = T.acc.split(",").map(Number), x, y, i = 0, k; for (y = 0; y < 256; y++) for (x = 0; x < 256; x++, i += 4) {
        var u = x / 256 * TAU, v = y / 256 * TAU, n = 0.5 + 0.2 * Math.sin(u + 2 * v + 1.6 * Math.sin(v)) + 0.16 * Math.sin(2 * u - v + 1.9 * Math.sin(u + v)) + 0.1 * Math.sin(3 * v + 2 * Math.sin(2 * u)) + 0.07 * Math.sin(5 * u + 3 * v);
        k = Math.floor(clamp((n - 0.38) * 1.7) * 5 + B4[(y & 3) * 4 + (x & 3)] / 16) / 5; d[i] = 7 + k * (10 + a[0] * 0.13); d[i + 1] = 4 + k * (6 + a[1] * 0.13); d[i + 2] = 17 + k * (22 + a[2] * 0.15); d[i + 3] = 255;
      } g.putImageData(I, 0, 0);
    });
  }
  function stars(T) { return P.paint("star" + T.acc, 192, 192, function (g) { var m = P.ramp(T.acc), i, x, y; for (i = 0; i < 34; i++) { x = 3 + Math.floor(hash(i, 1) * 186); y = 3 + Math.floor(hash(i, 2) * 186); g.fillStyle = m[i % 5 ? 2 : 4]; g.fillRect(x, y, 1, 1); if (i % 9 === 0) { g.fillStyle = m[2]; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = m[6]; g.fillRect(x, y, 1, 1); } } }); }
  function tile(im, n, x, y) { x = ((Math.round(x) % n) + n) % n - n; y = ((Math.round(y) % n) + n) % n - n; for (var j = y; j < P.h; j += n) for (var i = x; i < P.w; i += n) P.q.drawImage(im, i, j); }

  // ---------- 그림: 돌섬 (한 번 구워 두고 씀) ----------
  function edgeY(x) { var v = 1 - x * x / (AX * AX); return v > 0 ? AY * Math.sqrt(v) : -1; }
  function isle(T, hall) {
    var key = T.id || T.acc, S = hall ? HALL : ISLE; if (ART[key]) return ART[key]; var src = H.hill.bake(S, "room" + (T.id || ""), T), f = S.f, w = src.width, h = src.height + 44, c = document.createElement("canvas"), g = c.getContext("2d"), I, d, x, y, m = P.ramp(T.acc), cx = -f.x0, cy = -f.y0, i, k, end;
    c.width = w; c.height = h; g.drawImage(src, 0, 0);
    // 바닥에 새긴 큰 태극과 여덟 괘
    k = document.createElement("canvas"); k.width = w; k.height = h; var q = k.getContext("2d"); q.fillStyle = m[2]; P.ring(q, cx, cy, 150, 152, SY); P.ring(q, cx, cy, 104, 105, SY); q.fillStyle = m[3]; P.ring(q, cx, cy, 146, 147, SY); P.gua(q, cx, cy, 116, 9, 15, 0, SY, 3); P.taeguk(q, cx, cy, 62, 0.6, m[2], "#0b0818", SY); q.fillStyle = m[3]; P.ring(q, cx, cy, 62, 64, SY); P.ring(q, cx, cy, 72, 73, SY);
    g.globalAlpha = T.id ? 0.2 : 0.34; g.drawImage(k, 0, 0); g.globalAlpha = 1;
    // 밑동: 가운데일수록 길고 들쭉날쭉하게 부서져 허공으로 사라짐
    I = g.getImageData(0, 0, w, h); d = I.data;
    for (x = 0; x < w; x++) {
      for (y = h - 1; y >= 0 && !(d[(y * w + x) * 4 + 3] > 200 && d[(y * w + x) * 4] > 9); y--) d[(y * w + x) * 4 + 3] = 0; if (y < 0) continue; // 땅 그늘은 지움
      var X2 = (x - cx) / FX, len = 16 + 52 * Math.sqrt(Math.max(0, 1 - X2 * X2)) + (hash(Math.floor(x / 11), 7) - 0.5) * 26 + (hash(Math.floor(x / 4), 9) - 0.5) * 9, top = y - TALL; end = Math.max(top + 8, Math.min(y, top + len));
      if (x - cx < -FX + 12 || x - cx > FX - 12) end = Math.min(end, top + 14);
      for (i = Math.round(top) + 4; i <= y; i++) { if (i < 0) continue; k = (i * w + x) * 4; if (i > end) { d[k + 3] = 0; continue; } var z = 1 - 0.72 * Math.pow((i - top) / Math.max(1, len), 1.5); d[k] *= z; d[k + 1] *= z; d[k + 2] *= z; }
    }
    g.putImageData(I, 0, 0); return (ART[key] = { c: c, x: f.x0, y: f.y0 }); // 윗면의 높이를 0으로 봄
  }
  function curtain(T, front) { // 가장자리에서 솟는 얇은 빛의 장막
    return P.paint("veil" + T.acc + front, AX * 2 + 4, AY + 40, function (g, k) {
      var x, y, e, a = T.acc.split(",").map(Number), I = g.createImageData(k.width, k.height), d = I.data, i, j, v;
      for (x = 0; x < k.width; x++) { e = edgeY(x - AX - 2); if (e < 0) continue; y = front ? Math.round(e) + 34 : Math.round(AY - e) + 34; for (j = 0; j < 34; j++) { v = Math.floor(Math.pow(1 - j / 34, 1.6) * 4 + B4[((y - j) & 3) * 4 + (x & 3)] / 16) / 4; i = ((y - j) * k.width + x) * 4; d[i] = a[0]; d[i + 1] = a[1]; d[i + 2] = a[2]; d[i + 3] = j < 1 ? 255 : v * 120; } }
      g.putImageData(I, 0, 0); g.fillStyle = P.ramp(T.acc)[5]; for (i = 0; i < 40; i++) { x = Math.round(AX + 2 + Math.cos((i + 0.5) / 40 * Math.PI) * AX); e = edgeY(x - AX - 2); if (e > 0) g.fillRect(x - 1, (front ? Math.round(e) : Math.round(AY - e)) + 33, 3, 2); }
    });
  }
  function mid() { return [Math.round(W.room.x / P.U) + P.ox, Math.round(W.room.y / P.U) + P.oy]; }
  function ground() {
    var T = P.land.at(W), g = P.q, c = mid(), D = W.room.d, A = isle(T, D && D.wall), i, r, a, s = window.GangsiPxData.land.rock, x, y, R = W.room, k; tile(sky(T), 256, P.ox * 0.35 + W.t * 5, P.oy * 0.35 - W.t * 3); tile(stars(T), 192, P.ox * 0.6 - W.t * 3, P.oy * 0.6 - W.t * 7);
    for (i = 0; i < 14; i++) { a = (i + hash(i, 3) * 0.6) / 14 * TAU; r = FX * (1.28 + hash(i, 4) * 0.5); x = c[0] + Math.round(Math.cos(a) * r); y = c[1] + Math.round(Math.sin(a) * r * 0.9 + Math.sin(W.t * (0.7 + hash(i, 5)) + i) * 5) + 20; if (x < -40 || y < -50 || x > P.w + 40 || y > P.h + 50) continue; g.globalAlpha = 0.5 + hash(i, 6) * 0.35; g.drawImage(P.img("land"), s[2][0][0], s[2][0][1], s[0], s[1], x - 23, y - 22, s[0], s[1]); g.globalAlpha = 1; }
    P.light(T.acc, c[0], c[1] + 40, 330, 0.16 + W.pulse * 0.05, 0.9); g.drawImage(A.c, c[0] + A.x, c[1] + A.y); if (D) back(D, c);
    if (!D) { k = curtain(T, 0); g.globalCompositeOperation = "lighter"; g.globalAlpha = glowing(); g.drawImage(k, c[0] - AX - 2, c[1] - AY - 34); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } P.light(T.acc, c[0], c[1], 96, 0.14 + W.pulse * 0.16, SY);
    if (R.hit && R.hit.t < 0.7) { a = R.hit.t / 0.7; x = c[0] + Math.round(R.hit.x); y = c[1] + Math.round(R.hit.y) - 16; P.light("255,230,140", x, y, 90, 1 - a); g.globalAlpha = 1 - a; g.fillStyle = "#ffe9a0"; P.ring(g, x, y, 14 + a * 60, 17 + a * 60, 0.8); P.gua(g, x, y, 26 + a * 50, 4, 7, a, 0.8, 2); g.globalAlpha = 1; }
  }
  // 뒷배경: 벽 · 거울(진짜로 비침) · 탈의 눈 · 전구 · 시계
  function back(D, c) {
    var g = P.q, m = P.img("room_" + D.T.id), b = D.at.back, R = W.room, mad = W.bosses.some(function (f) { return f.mad && !f.dead; }), beat = Math.floor(H.music.beat()), i, q, v; g.drawImage(m, b[0], b[1], b[2], b[3], c[0] + D.x, c[1] + D.y, b[2], b[3]); if (!D.wall) return;
    (D.glass || []).forEach(function (G, n) {
      var x = c[0] + G[0], y = c[1] + G[1], base = c[1] - 166; if (x > P.w || x + G[2] < 0 || y > P.h || y + G[3] < 0) return;
      g.save(); g.beginPath(); g.rect(x, y, G[2], G[3]); g.clip(); twin(base); g.globalAlpha = 0.42; g.drawImage(m, b[0] + G[0] - D.x, b[1] + G[1] - D.y, G[2], G[3], x, y, G[2], G[3]); g.globalAlpha = 1;
      R.crack.forEach(function (k) { if (k[0] !== n) return; var X = x + 10 + k[1] * 20, Y = y + 14 + (k[1] * 97 % 1) * 24, j, a, s, l; for (j = 0; j < 9; j++) { a = j / 9 * TAU + k[1] * 5; l = 9 + hash(j, k[1] * 50) * 24; for (s = 0; s < l; s++) { g.fillStyle = s % 5 ? "#e8f2ff" : "#6f7fa8"; g.fillRect(Math.round(X + Math.cos(a) * s), Math.round(Y + Math.sin(a) * s), 1, 1); a += (hash(s, j) - 0.5) * 0.16; } } }); g.restore();
    });
    for (i = 0; i < D.eyes.length; i++) { q = D.eyes[i]; v = mad ? 1 : (beat + (i >> 1)) % 4 === 0 ? 1 - W.phaseBeat * 0.7 : 0; if (v <= 0) continue; g.globalAlpha = v; g.fillStyle = mad ? "#ff3a2a" : "#ffd45a"; g.fillRect(c[0] + q[0] - 1, c[1] + q[1], 3, 1); g.fillStyle = "#fff6d0"; g.fillRect(c[0] + q[0], c[1] + q[1], 1, 1); } g.globalAlpha = 1; // 탈의 눈: 박자마다 번갈아 켜짐 · 본체가 분노하면 모두 붉게
    for (i = 0; i < D.bulb.length; i += 3) { q = D.bulb[i]; if (hash(i, 3) > 0.9 && Math.floor(W.t * 13 + i) % 7 < 2) continue; P.light("255,206,120", c[0] + q[0], c[1] + q[1], 20, 0.26 + W.pulse * 0.3); } // 전구: 몇 개는 깜빡임
    (D.clock || []).forEach(function (q, n) { var t = (beat + Math.min(1, W.phaseBeat * 5)) / 12 * TAU * (n % 3 ? 1 : -1) + n, s = beat / 90 + n; [[t, q[2] * 0.66, "#3a2026"], [s, q[2] * 0.42, "#3a2026"]].forEach(function (h) { for (var k = 0; k < h[1]; k++) { g.fillStyle = h[2]; g.fillRect(c[0] + q[0] + Math.round(Math.sin(h[0]) * k * q[3]), c[1] + q[1] - Math.round(Math.cos(h[0]) * k), q[2] > 20 ? 2 : 1, q[2] > 20 ? 2 : 1); } }); }); // 바늘은 박자마다 한 칸
  }
  function twin(base) { // 거울 속: 벽까지의 거리만큼 뒤에, 앞뒤가 바뀐 모습
    var side = W.face === "left" || W.face === "right", up = W.face === "up", L = [];
    function at(o) { return 2 * base - (Math.round(o.y / P.U) + P.oy); } function X(o) { return Math.round(o.x / P.U) + P.ox; }
    L.push([W.y, function () { P.chr("idan", W.moving ? side ? "side" + Math.floor(W.walk * 20) % 17 : (up ? "down" : "up") + Math.floor(W.walk * 9.4) % 8 : side ? "right" : up ? "front" : "back", X(W), at(W) + 1, { flip: W.face === "left" }); }]);
    W.pets.forEach(function (p) { L.push([p.y, function () { P.chr(p.p.px, p.face === "left" ? "left" : "right", X(p), at(p)); }]); });
    W.bosses.forEach(function (f) { if (f.dead) return; L.push([f.y, function () { var n = f.act ? "front" : f.face || "front"; n = n === "front" ? "back" : n === "back" ? "front" : n; P.chr(P.sheetOf(f.foe), "b_" + n, X(f), at(f) - 3 - Math.round((f.hz || 0) / P.U), {}); }]); });
    L.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (o) { o[1](); });
  }
  function cam() { // 보스방에서는 화면이 방 가운데로 조금 끌림: 뒷벽이 보이게. 들어설 때는 벽을 먼저 보여 주고 내려옴 (세상 칸)
    var R = W && W.room; if (!R) return 0; var y = (W.y - R.y) / P.U; return (-(y * 0.42 + 32 + Math.max(0, Math.min(60, (P.h - 380) * 0.26))) - 70 * (1 - soft((R.t - 0.6) / 1))) * P.U;
  }
  function glowing() { var R = W.room, q = R.hit ? Math.max(0, 1 - R.hit.t / 0.7) : 0; return Math.min(1, 0.42 + W.pulse * 0.2 + q * 0.5); }
  function stand(L) { // 가장자리에 놓는 것: 그 원귀의 방에 어울리는 것, 없으면 그 단의 볼거리
    var T = P.land.at(W), D = W.room.d, S = T.set.filter(function (n, i, a) { return ["wall", "rock"].indexOf(n) < 0 && (D || ["jang", "lantern"].indexOf(n) < 0 && a.indexOf(n) === i); }), x = Math.round(W.room.x / P.U), y = Math.round(W.room.y / P.U), i, a, n, N = D ? 10 : 12; if (!S.length) { if (D) return foot(L, x, y); S = ["stele"]; }
    for (i = 0; i < N; i++) {
      a = D ? (i + 0.5) / N * Math.PI * 1.16 - 0.08 * Math.PI : (i + 0.5) / 12 * TAU; n = D ? S[i % S.length] : i % 3 === 1 ? S[(i >> 1) % S.length] : i % 3 ? "lantern" : S[i % S.length]; if (!D && Math.sin(a) > 0.6) n = "lantern";
      var X2 = x + Math.round(Math.cos(a) * (AX + 19)), Y2 = y + Math.round(Math.sin(a) * (AY + 14)); if (D && D.at[n]) own(L, D, n, X2, Y2, i); else P.land.put(W, L, T, n, X2, Y2, "room" + i, Math.cos(a) < 0);
    }
  }
  function own(L, D, n, x, y, i) { // 그 방에만 있는 것 (가로등 · 솥 · 자판기). 이단을 가리면 비침
    var s = D.at[n], fw = n === "fire_b" ? 32 : s[2], sx = x + P.ox, sy = y + P.oy, hid = Math.abs(W.x / P.U - x) < fw / 2 + 10 && W.y / P.U < y && W.y / P.U > y - s[3] - 4; if (sx < -60 || sx > P.w + 60 || sy < -10 || sy > P.h + s[3] + 20) return;
    L.push([y * P.U, function () { var g = P.q, l = n === "lamp" ? (hash(i, 2) > 0.7 && Math.floor(W.t * 11) % 9 < 2 ? 0.1 : 0.5 + W.pulse * 0.3) : 0.34; P.light(D.acc, sx, sy - s[3] + (n === "lamp" ? 24 : s[3] >> 1), n === "lamp" ? 62 : 34, l); P.shadow(sx, sy - 1, Math.round(fw * 0.42)); g.globalAlpha = hid ? 0.35 : 1; g.drawImage(P.img("room_" + D.T.id), s[0] + (fw < s[2] ? Math.floor(W.t * 9 + i * 1.7) % 4 * fw : 0), s[1], fw, s[3], sx - (fw >> 1), sy - s[3], fw, s[3]); g.globalAlpha = 1; }]);
  }
  function foot(L, x, y) { // 벽이 있는 방의 앞쪽: 무대 밑 조명
    for (var i = 0; i < 11; i++) { var a = (i + 0.5) / 11 * Math.PI, X2 = x + Math.round(Math.cos(a) * (AX + 12)) + P.ox, Y2 = y + Math.round(Math.sin(a) * (AY + 12)) + P.oy, g = P.q; if (X2 < -30 || X2 > P.w + 30 || Y2 < -20 || Y2 > P.h + 20) continue; P.light(W.room.d.acc, X2, Y2 - 3, 30, 0.3 + ((Math.floor(H.music.beat()) + i) % 2 ? 0 : W.pulse * 0.5), 0.8); g.fillStyle = "#140c18"; g.fillRect(X2 - 6, Y2 - 5, 12, 6); g.fillStyle = "#4a3644"; g.fillRect(X2 - 5, Y2 - 4, 10, 4); g.fillStyle = "#fff2c8"; g.fillRect(X2 - 4, Y2 - 5, 8, 2); }
  }
  function front() { // 몸들보다 앞: 앞쪽 장막
    if (!W.room) return; var c = mid(), g = P.q; g.globalCompositeOperation = "lighter"; g.globalAlpha = glowing() * (W.room.d ? 0.5 : 0.8); g.drawImage(curtain(P.land.at(W), 1), c[0] - AX - 2, c[1] - 34); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }

  // ---------- 그림: 문 ----------
  function door(L) { var D = W.door; if (D) L.push([D.y * P.U - 6, drawDoor]); }
  function drawDoor() {
    var D = W.door, K = H.gate.kit, g = P.q, x, y, gx, gy, t, op, up, i, back, c = "110,235,220"; if (!D) return; x = D.x + P.ox; y = D.y + P.oy; if (x < -130 || x > P.w + 130 || y < -20 || y > P.h + 240) return; t = D.t; op = soft((t - 1.25) / 1); up = soft((t - 0.3) / 0.75); gx = x - 100; gy = y - 213 + Math.round((1 - up) * 216); back = W.y / P.U < D.y - 6 && W.y / P.U > D.y - 214 && Math.abs(W.x / P.U - D.x) < 104;
    if (t < 1.25) { i = Math.round(106 * soft(t / 0.3)); g.globalAlpha = t < 0.9 ? 1 : (1.25 - t) / 0.35; g.fillStyle = "#1f94a0"; g.fillRect(x - 3, y - 106 - i, 6, i * 2); g.fillStyle = "#d8fff4"; g.fillRect(x - 1, y - 104 - i, 2, Math.max(0, i * 2 - 4)); g.globalAlpha = 1; P.light(c, x, y - 90, 80, 0.6); }
    if (up <= 0) return; P.light(c, x, y - 84, 130, (0.2 + 0.25 * op) * (1 + W.pulse * 0.25)); P.light(c, x, y + 6, 74, 0.3 + 0.5 * op, 0.42); g.save(); if (up < 1) { g.beginPath(); g.rect(0, 0, P.w, Math.max(0, y + 1)); g.clip(); } if (back) g.globalAlpha = 0.35;
    if (!back) { if (op > 0) K.swirl(gx + 44, gy + 66, gx + 156, gy + 196, y - 82, t * 0.8, x); else { g.fillStyle = "#04020a"; g.fillRect(gx + 44, gy + 66, 112, 130); } K.leaf(-1, gx + 44, gy + 66, 1, op * 1.38); K.leaf(1, gx + 156, gy + 66, 1, op * 1.38); }
    i = window.GangsiPxData.chars.gate.frame; g.drawImage(P.img("gate"), i[0], i[1], i[2], i[3], gx, gy, i[2], i[3]); g.restore();
    for (i = 0; i < 4; i++) { var q = t - 0.45 - i * 0.2; if (q > 0) [36, 164].forEach(function (v) { P.light(c, gx + v, gy + [180, 146, 110, 76][i] + 1, q < 0.18 ? 26 : 15, q < 0.18 ? 1 : 0.45 + W.pulse * 0.2); }); }
    if (op > 0.5) for (i = 0; i < 12; i++) { q = (t * 0.55 + hash(i, 8)) % 1; var a = hash(i, 9) * Math.PI, r = 100 * (1 - q) + 8; g.globalAlpha = Math.min(1, q * 3); g.fillStyle = i % 3 ? "#6fe0d6" : "#d8fff4"; P.dot(g, x + Math.cos(a) * r * 1.1, y - 60 + Math.sin(a) * r * 0.75, i % 4 ? 1 : 2); } g.globalAlpha = 1; // 문으로 빨려 드는 빛
  }
  function cover() { // 빨려 드는 장면: 조리개가 닫히고 → 소용돌이
    var T = W.trip, g = P.q, K = H.gate.kit, m = Math.hypot(P.w, P.h), x, y, u, r, i; if (!T) return; x = Math.round(W.x / P.U) + P.ox; y = Math.round(W.y / P.U) + P.oy - 28;
    if (T.t < SHUT) { u = T.t / SHUT; r = m * 0.6 * (1 - u * u); [["#45c2c4", 0.45, 0], ["#d8fff4", 0.9, 9], ["#1f94a0", 1, 14], ["#071526", 1, 28]].forEach(function (c) { g.globalAlpha = c[1]; g.fillStyle = c[0]; P.ring(g, x, y, r + c[2] * (1 - u), m * 1.3, 0.9); }); g.globalAlpha = 1; return; }
    u = (T.t - SHUT) / (FALL - SHUT); K.swirl(0, 0, P.w, P.h, P.h / 2, T.t * 1.2 + u * u * 0.8); for (i = 0; i < 3; i++) { var f = (u * 1.4 + i / 3) % 1; r = 12 * Math.pow(Math.max(P.w, P.h) / 10, f); g.globalAlpha = Math.min(1, f * 4) * 0.8; g.fillStyle = i & 1 ? "#d8fff4" : "#b9a6ff"; P.gua(g, P.w >> 1, P.h >> 1, r, Math.max(2, r * 0.09), Math.max(2, r * 0.17), T.t * (i & 1 ? 1.1 : -0.9) + i, 1, Math.max(1, Math.round(r / 34))); }
    g.globalAlpha = 1; i = 0.6 - u * 0.35; P.chr("gate", "back", (P.w >> 1) + Math.round(Math.sin(T.t * 9) * 5 * (1 - u)), (P.h >> 1) + Math.round(57 * i), { sx: i, sy: i }); K.veil("#071526", 1 - u * 6); K.veil("#8cf0e2", (u - 0.82) * 5);
  }
  H.room = {
    reset: function (w) { W = w; W.door = W.room = W.trip = null; }, warm: function (st) { var d = look(st.foe), T = d ? d.T : P.land.at({ st: st }); isle(T, d && d.wall); curtain(T, 0); curtain(T, 1); sky(T); stars(T); },
    AX: AX, AY: AY, open: open, grow: grow, cam: cam, step: step, trip: trip, hold: hold, ray: ray, crash: crash, ground: ground, stand: stand, front: front, door: door, cover: cover,
    near: function (x, y) { var D = W && W.door; return !!D && Math.abs(x - D.x) < 150 && y > D.y - 60 && y < D.y + 110; } // 문 둘레에는 볼거리를 안 놓음 (도트)
  };
})();
