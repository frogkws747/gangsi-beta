/**
 * 명상수련 여래신장의 빛 (hunt_palmfx) — 손바닥의 움직임과 피해는 hunt_palm.js 그대로, 여기는 둘레의 빛만
 * - 내지름: 이단의 손끝에서 금빛이 터지고 → 앞에 바람막이 같은 빛 날 · 뒤로 두꺼운 불길이 길에 남고 · 꿰뚫은 적마다 금빛 별이 터짐
 * - 내려찍음: 하늘이 금빛으로 갈라져 빛이 쏟아지고 → 닿는 순간 큰 폭발 + 솟는 빛기둥 + 둘레로 밀려나는 불의 벽 + 튀는 돌조각 → 손금을 따라 금빛이 피어오름
 * - 모두 미리 그려 둔 점 그림 (hunt_vfx.js 도구)
 */
(function () {
  var H = window.GangsiHunt, P = H.px, K = H.kit, V = H.vfx, TAU = Math.PI * 2, FIRE = [], POP = [];
  var GOLD = [0, [48, 30, 6], [112, 72, 14], [204, 136, 30], [255, 196, 66], [255, 236, 156], [255, 255, 250]], RAY = [0, [40, 31, 13], [72, 56, 24], [110, 86, 38], [160, 128, 60], [220, 184, 100], [255, 240, 190]], RED = [0, [56, 10, 2], [128, 30, 6], [214, 72, 14], [255, 138, 40], [255, 206, 110], [255, 250, 226]];
  var SW = 330, SH = 250, SCX = 165, SCY = 146, RW = 264, RH = 92, CW = 210, CH = 230, LW = 250, LH = 320;
  // ---------- 미리 그리는 그림 ----------
  function lick(dir, n, v) { // 불길 한 가닥: 16방향 · 네 장면(커졌다 가늘어지며 붉어짐) · 두 모양
    return P.paint("lick" + dir + "/" + n + "/" + v, 52, 52, function (g) { var F = V.field(52, 52), a = dir / 16 * TAU, b = v ? 0.9 : -0.9; V.spike(F, 26, 26, a, 0, [17, 24, 21, 15][n], [6.5, 5.6, 3.8, 2][n], [6.3, 5.5, 4.6, 3.4][n], { bend: b, p: n * 0.26 }); V.spike(F, 26, 26, a - b * 0.7, 0, [11, 16, 15, 9][n], [4, 3.6, 2.4, 1.4][n], [6, 5, 3.8, 2.6][n], { bend: b * 1.3, p: n * 0.3 }); V.bake(F, g, GOLD, RED); });
  }
  function star(n) { // 꿰뚫은 자리 · 손끝: 금빛 별 세 장면
    return P.paint("gstar" + n, 104, 76, function (g) { var F = V.field(104, 76), R = V.dice(n + 11), i, a, k = n === 2 ? 16 : 26; for (i = 0; i < k; i++) { a = (i + R() * 0.8) / k * TAU; V.spike(F, 52, 38, a, n === 2 ? 20 + R() * 8 : 0, [20, 42, 48][n] * (0.45 + 0.55 * R()) * (i % 4 ? 0.8 : 1.1) * (0.72 + 0.28 * Math.abs(Math.cos(a))), [3.6, 3.4, 1.3][n], [7.2, 6.6, 4.2][n], { p: n * 0.4 }); } if (n < 2) V.line(F, 52, 38, [34, 51][n], 6); V.bake(F, g, GOLD, RED); });
  }
  function edge(dir, n) { // 손 앞에서 갈라지는 빛 날: 나가는 쪽으로 뾰족한 겹겹의 활
    return P.paint("gedge" + dir + "/" + n, 168, 168, function (g) { var F = V.field(168, 168), a = dir / 16 * TAU, j, q, r, t, c, s, R = V.dice(dir * 2 + n); for (j = 0; j < 3; j++) for (q = -1; q <= 1; q += 0.006) { r = 62 - j * 9 + n * 4 - Math.abs(q) * Math.abs(q) * 16; t = (1 - Math.abs(q)) * (1 - j * 0.24); if (j && Math.sin(q * 19 + j * 2 + n * 2) > 0.35) continue; c = Math.cos(a + q * 1.15); s = Math.sin(a + q * 1.15); V.stamp(F, 84 + c * r, 84 + s * r * 0.94, t > 0.55 ? 1 : 0, 6.4 * Math.pow(t, 0.6), t > 0.5 ? 3 : 1.5, 3.2 * t); } for (j = 0; j < 9; j++) { q = (R() * 2 - 1) * 0.95; c = a + q * 1.15; V.spike(F, 84 + Math.cos(c) * 56, 84 + Math.sin(c) * 52, c + q * 1.1, 0, 10 + R() * 14, 1.5, 4.6); } V.bake(F, g, GOLD, RED); });
  }
  function rift(n) { // 갈라지는 하늘: 실금 → 벌어짐 → 활짝
    return P.paint("grift" + n, RW, RH, function (g) { var F = V.field(RW, RH), R = V.dice(21), L = [[6, 40]], i, x, y, u, w, q, B = []; V.jag([6, 40], [92, 32], 22, R, L); V.jag([92, 32], [178, 46], 18, R, L); V.jag([178, 46], [RW - 6, 36], 24, R, L);
      for (i = 0; i <= RW; i++) B.push(0.55 + R() * 0.45); for (i = 1; i < L.length; i++) for (x = Math.round(L[i - 1][0]); x <= L[i][0]; x++) { u = L[i][0] - L[i - 1][0] ? (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]) : 0; y = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * u; w = [0, 5, 13][n] * Math.pow(Math.max(0, 1 - Math.pow((x - RW / 2) / (RW / 2 - 8), 2)), 1.4) * (0.45 + 0.5 * B[x >> 3] + 0.35 * B[x >> 1]); for (q = -Math.ceil(w); q <= w; q++) V.set(F, x, Math.round(y + q), 6.6 - Math.abs(q) / (w + 0.5) * 2.8, 0); if (x % 5 === 0) V.stamp(F, x, y, 1, 2.2, 6 + w * 1.5 + n * 2, 2.1 + n * 0.3); if (n && R() < 0.2) V.spike(F, x, y + w * 0.5, TAU / 4 + (x - RW / 2) * 0.005, 0, (8 + Math.pow(R(), 2) * 62) * n * 0.55 * (1 - Math.abs(x - RW / 2) / RW * 1.3), 1 + R() * 2, 4, { p: 0.15 }); } // 벌어진 틈에서 빛이 아래로 새어 나옴
      V.trace(F, L, n ? 1 : 0, n ? 6.4 : 5, 0); [0.2, 0.37, 0.62, 0.8].forEach(function (u, j) { var a = L[Math.floor(u * L.length)], q = [a]; V.jag(a, [a[0] + (j & 1 ? 26 : -24), a[1] + (j % 3 ? 26 : -24)], 14, R, q); V.trace(F, q, 0, 4.6, 0.6); }); V.bake(F, g, GOLD, RED);
    });
  }
  function rays(n) { // 하늘에서 비스듬히 쏟아지는 빛살 두 장 (번갈아 밝아져 일렁임)
    return P.paint("grays" + n, LW, LH, function (g) { var F = V.field(LW, LH), R = V.dice(n + 5), i, x, y, a, w, v; for (i = 0; i < 6; i++) { a = 46 + (i + n * 0.5) * 17 + R() * 6; w = 4 + R() * 9; v = 2.2 + R() * 1.6; for (y = 0; y < LH; y++) for (x = 0; x < w * (0.55 + 0.45 * y / LH); x++) V.set(F, Math.round(98 + (a - 98) * (0.62 + 0.38 * y / LH) + 74 * (1 - y / LH) + x), y, v * (1 - 0.72 * y / LH) * (x < 1 || x > w - 2 ? 0.6 : 1)); } V.bake(F, g, RAY); });
  }
  function slam(n) { // 땅에 닿는 순간의 폭발 네 장면
    return P.paint("gslam" + n, SW, SH, function (g) { var F = V.field(SW, SH), R = V.dice(n * 3 + 41), sy = 0.74, k = [56, 72, 60, 40][n], rx = [96, 142, 160, 164][n], i, a; if (n < 3) V.stamp(F, SCX, SCY, 4, 3, [84, 116, 104][n], [2.6, 2.6, 1.7][n]);
      for (i = 0; i < k; i++) { a = (i + R() * 0.9) / k * TAU; V.spike(F, SCX, SCY, a, n === 3 ? 112 + R() * 18 : 20, rx * (0.52 + 0.48 * R()) * (i % 4 ? 0.86 : 1.02), [8, 9, 5, 1.5][n], [8.4, 8.2, 6.4, 4][n], { sy: sy, p: n * 0.25 }); } if (n < 2) V.line(F, SCX, SCY + 34, 164, 6.4); V.bake(F, g, GOLD, RED);
    });
  }
  function column(n) { // 손바닥 모양에서 곧게 솟는 빛기둥 (세 장면: 점점 성기게)
    return P.paint("gcol" + n, CW, CH, function (g) { var F = V.field(CW, CH), R = V.dice(n + 61), x, y, u, h, v, b; for (x = 14; x < CW - 14; x++) { u = Math.abs(x - CW / 2) / (CW / 2 - 14); b = CH - 4 - Math.round(20 * (1 - Math.sqrt(1 - u * u)) + R() * 16); v = (R() < [0.9, 0.6, 0.34][n] ? 0.45 + R() * 0.85 : 0.2) * (1 - u * 0.55); h = (110 + R() * 112) * (1 - u * 0.5); for (y = 0; y < h; y++) V.set(F, x, b - y, [3.3, 2.9, 2.6][n] * v * Math.pow(1 - y / h, 0.8) * Math.min(1, 0.25 + y / 22), n * 0.25); } V.bake(F, g, GOLD, RED, 30); });
  }
  function palmar(n) { // 손바닥 자국의 밝은 손금에서 피어오르는 금빛 (네 장면이 이어짐)
    var m = H.palm.lines(); return P.paint("glines" + n, m.w, m.h, function (g) { var F = V.field(m.w, m.h), i, k, x, y, h, L = m.L; for (i = 0; i < L.length; i += 2) { x = L[i]; y = L[i + 1]; k = (x * 37 + y * 61) % 19; if (k > 8) { V.set(F, x, y, 3.4); continue; } h = 7 + k * 4.2 * (0.55 + 0.45 * Math.sin((n / 4 + k * 0.23) * TAU)); for (k = 0; k < h; k++) V.set(F, x, y - k, 5.4 * Math.pow(1 - k / h, 0.9), 0); } V.bake(F, g, GOLD); });
  }
  var ALL = [0, 1, 2].map(function (n) { return function () { star(n); rift(n); }; }).concat([0, 1, 2, 3].map(function (n) { return function () { slam(n); }; }), [0, 1, 2].map(function (n) { return function () { column(n); }; }), [0, 1].map(function (n) { return function () { rays(n); }; }), [0, 1, 2, 3].map(function (n) { return function () { palmar(n); }; }));
  // ---------- 놓기 ----------
  function dir(a) { return ((Math.round(a / TAU * 16) % 16) + 16) % 16; }
  function fire(o) { if (FIRE.length > 170) FIRE.shift(); FIRE.push(Object.assign({ z: 0, vx: 0, vy: 0, vz: 0, t: 0, max: 0.4, v: Math.random() < 0.5 ? 1 : 0 }, o)); }
  function pop(k, x, y, hz, max, o) { if (POP.length > 24) POP.shift(); POP.push(Object.assign({ k: k, x: x, y: y, hz: hz || 0, t: 0, max: max }, o)); }
  function flame(f) { var x = K.ax(f.x), y = K.ay(f.y) - Math.round(f.z / P.U) - Math.round(f.hz || 0), n = Math.min(3, Math.floor(f.t / f.max * 4)); if (x < -26 || y < -26 || x > P.w + 26 || y > P.h + 26) return; V.put(lick(f.d, n, f.v), x, y, 26, 26, false, n === 3 ? 0.6 : 0.88, false); }
  function embers(x, y, z, n, v, hz) { for (var i = 0; i < n; i++) { var a = Math.random() * TAU; K.chip({ k: "ember", x: x, y: y, z: z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: 40 + Math.random() * v, max: 0.35 + Math.random() * 0.3, hz: hz, c: "255,205,100" }); } }
  H.palmfx = {
    reset: function () { FIRE = []; POP = []; },
    warm: function () { var A = ALL.slice(), d; for (d = 0; d < 16; d++) (function (d) { A.push(function () { edge(d, 0); }, function () { edge(d, 1); }); for (var n = 0; n < 4; n++) A.push(lick.bind(null, d, n, 0), lick.bind(null, d, n, 1)); })(d); return A; },
    launch: function (p) { pop("star", p.x + p.c * 34, p.y + p.s * 26, 0, 0.15, { z: 36 }); for (var i = 0; i < 5; i++) fire({ low: true, x: p.x + p.c * 24, y: p.y + p.s * 18, z: 30, d: dir(p.a + (i - 2) * 0.5), vx: Math.cos(p.a + (i - 2) * 0.5) * 150, vy: Math.sin(p.a + (i - 2) * 0.5) * 110, max: 0.24 }); },
    trail: function (p, dt) { // 지나간 길에 불길이 남음. 불끝은 온 쪽을 봄
      p.f = (p.f || 0) + dt; while (p.f > 0.018) { p.f -= 0.018; var i = Math.random() * 2 - 1, b = 52 + Math.random() * 52; if (b > p.go + 8) continue; fire({ low: Math.random() < 0.8, x: p.x - p.c * b - p.s * i * 40, y: p.y - p.s * b + p.c * i * 26, z: 14 + Math.random() * 62 * (1 - Math.abs(p.s) * 0.4), d: dir(p.a + Math.PI + i * 0.35), vx: p.c * 60, vy: p.s * 46, vz: 16, max: 0.26 + Math.random() * 0.3, hz: p.hz }); }
    },
    pierce: function (f, p) { // 몰려 있으면 별은 하나만 (겹치면 하얗게 덮임)
      if (!POP.some(function (b) { return b.k === "star" && b.t < 0.12 && Math.hypot(b.x - f.x, b.y - f.y) < 74; })) pop("star", f.x, f.y, f.hz, 0.18, { z: f.h * 0.5, f: Math.random() < 0.5 });
      embers(f.x, f.y, f.h * 0.5, 3, 130, f.hz); fire({ x: f.x, y: f.y, z: f.h * 0.5, d: dir(p.a), vx: p.c * 210, vy: p.s * 160, max: 0.26, hz: f.hz }); },
    slam: function (M, soft) { // soft = 한 박 뒤 한 번 더 누를 때
      var i, a, c, s, n = soft ? 14 : 26; pop("slam", M.x, M.y, M.hz, soft ? 0.26 : 0.34, { soft: soft }); if (!soft) pop("col", M.x, M.y, M.hz, 0.62);
      for (i = 0; i < n; i++) { a = (i + Math.random() * 0.6) / n * TAU; c = Math.cos(a); s = Math.sin(a); fire({ x: M.x + c * 92, y: M.y + s * 62, z: 4, d: dir(Math.atan2(-1.5 + s * 0.5, c)), low: s < 0, vx: c * (soft ? 150 : 330), vy: s * (soft ? 96 : 216), vz: 26, max: (soft ? 0.3 : 0.44) + Math.random() * 0.14, hz: M.hz }); } // 둘레로 밀려나는 불의 벽
      if (!soft) for (i = 0; i < 16; i++) { a = Math.random() * TAU; K.chip({ k: "rock", x: M.x + Math.cos(a) * 112, y: M.y + Math.sin(a) * 84, z: 6, vx: Math.cos(a) * (150 + Math.random() * 150), vy: Math.sin(a) * (80 + Math.random() * 90), vz: 170 + Math.random() * 170, g: 620, max: 1, hz: M.hz }); }
    },
    step: function (dt) {
      POP = POP.filter(function (b) { return (b.t += dt) < b.max; });
      FIRE = FIRE.filter(function (f) { var k = 1 - Math.min(1, dt * 4.5); f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vx *= k; f.vy *= k; return (f.t += dt) < f.max; });
    },
    count: function () { return [FIRE.length, POP.length]; },
    front: function (p, x, y, a) { V.put(edge(dir(p.a), Math.floor(p.t * 18) & 1), x, y - 22, 84, 84, false, a, true); }, // 손 앞의 빛 날
    sky: function (M, x, top, u, a, t) { // 갈라진 하늘과 쏟아지는 빛. x = 손 가운데, top = 틈의 높이, u = 떨어지기 시작한 뒤 얼마나 지났나
      var n = u > 0.12 ? 2 : u > 0 || M.n > 1 ? 1 : 0; V.put(rift(n), x, top, RW >> 1, 40, M.from < 0, a * (Math.floor(t * 24) & 1 ? 1 : 0.84), true);
      var gx = K.ax(M.x), gy = K.ay(M.y) + 26, q = 0.5 + 0.5 * Math.sin(t * 5), b = a * (0.42 + (u > 0 ? 0.4 : 0)); V.put(rays(0), gx, gy, 98, LH, M.from < 0, b * (0.45 + 0.55 * q), true); V.put(rays(1), gx, gy, 98, LH, M.from < 0, b * (1 - 0.55 * q), true);
    },
    rise: function (x, y, t, a) { var m = H.palm.lines(); V.put(palmar(Math.floor(t * 11) & 3), x, y, m.cx, m.cy, false, a, true); },
    under: function () { // 폭발과 빛기둥은 손 뒤에서 터져 둘레로 뻗어 나옴. 길에 남는 불길은 이단과 적의 밑에 깔림 (가리지 않게)
      FIRE.forEach(function (f) { if (f.low) flame(f); });
      POP.forEach(function (b) { if (b.k === "star") return; var u = b.t / b.max, x = K.ax(b.x), y = K.ay(b.y) - Math.round(b.hz); if (b.k === "slam") V.put(slam(u < 0.14 ? 0 : u < 0.42 ? 1 : u < 0.72 ? 2 : 3), x, y - 26, SCX, SCY, false, b.soft ? 0.55 : 1, true); else V.put(column(u < 0.3 ? 0 : u < 0.62 ? 1 : 2), x, y + 42, CW >> 1, CH - 12, Math.floor(b.t * 26) & 1, Math.min(1, (1 - u) * 1.7), true); });
    },
    over: function () {
      FIRE.forEach(function (f) { if (!f.low) flame(f); });
      POP.forEach(function (b) {
        var u = b.t / b.max, x = K.ax(b.x), y = K.ay(b.y) - Math.round((b.z || 0) / P.U) - Math.round(b.hz);
        if (b.k === "star") V.put(star(Math.min(2, Math.floor(u * 3))), x, y, 52, 38, b.f, 1, true);
      });
    }
  };
})();
