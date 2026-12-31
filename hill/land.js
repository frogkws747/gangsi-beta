/**
 * 입체 언덕 시험판 — 땅 (HillLand): 높이 · 비탈 · 놓인 것 · 구워 둔 불빛
 * - 이계의 바닥에 떠 있는 섬. 가장자리는 낭떠러지, 언덕은 비탈길로만 오름 (점프 없음)
 * - 도트 한 칸 = DOT. 바닥 · 절벽 · 인물 · 석물의 점 크기가 모두 같음
 */
(function () {
  var DOT = 1.8 / 57, SIZE = 104, N = 208, STEP = SIZE / N;
  var HILL = [ // x, z, 가로, 세로, 높이, 가장자리 울퉁불퉁
    [0, -15, 15, 12, 2.7, 1], [0, -18, 7.6, 6.6, 5.4, 0.6], [-24, 3, 8.5, 9, 3.2, 1], [-27, 1, 4, 4.4, 5, 0.5], [23, -3, 6, 13, 2.4, 1.1], [16, 21, 5, 4, 1.7, 0.6], [-13, 24, 4.4, 3.6, 1.5, 0.6]
  ];
  var RAMP = [ // 아래 x, z → 위 x, z, 폭 (높이는 그 자리의 땅에서 잼)
    [0, 5, 0, -5, 3.1], [10, -6.6, 4.2, -14, 2.7], [-11, 9, -18.5, 5.5, 2.6], [-22, 9, -26, 4, 1.9], [19, 15, 22, 7, 2.5], [12, -3, 18.5, -5, 2.2], [9, 25, 13.5, 22.5, 1.8], [-6, 21, -10.5, 23, 1.8]
  ];
  function sm(a, b, v) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
  function edgeR(a) { return 43 + 2.6 * Math.sin(a * 3 + 1.2) + 1.7 * Math.sin(a * 7 + 0.4) + 0.9 * Math.sin(a * 13); }
  function raw(x, z) {
    var y = 0.32 * Math.sin(x * 0.17 + 1) * Math.cos(z * 0.15) + 0.14 * Math.sin(x * 0.42) * Math.sin(z * 0.36), i, h, a, d;
    for (i = 0; i < HILL.length; i++) { h = HILL[i]; a = Math.atan2(z - h[1], x - h[0]); d = Math.hypot((x - h[0]) / h[2], (z - h[1]) / h[3]) * Math.min(h[2], h[3]) - h[5] * (0.6 * Math.sin(a * 5 + i * 2) + 0.4 * Math.sin(a * 9 + i)); a = 1 - sm(-0.35, 0.35, d - Math.min(h[2], h[3])); if (a > 0) y += (Math.max(y, h[4] + 0.07 * Math.sin(x * 0.5) * Math.cos(z * 0.5)) - y) * a; }
    return y;
  }
  RAMP.forEach(function (r) { r[5] = raw(r[0], r[1]); r[6] = raw(r[2], r[3]); });
  var Y = null, W1 = N + 1; // 구워 둔 높이표: 그려진 땅과 발이 꼭 맞고, 폰에서도 가벼움
  function height(x, z) {
    if (!Y) return calc(x, z); var u = Math.max(0, Math.min(N - 0.001, (x + SIZE / 2) / STEP)), v = Math.max(0, Math.min(N - 0.001, (z + SIZE / 2) / STEP)), i = u | 0, j = v | 0, k = j * W1 + i; u -= i; v -= j;
    return (Y[k] * (1 - u) + Y[k + 1] * u) * (1 - v) + (Y[k + W1] * (1 - u) + Y[k + W1 + 1] * u) * v;
  }
  function calc(x, z) {
    var y = raw(x, z), i, r, dx, dz, t, d, w, a, R;
    for (i = 0; i < RAMP.length; i++) { r = RAMP[i]; dx = r[2] - r[0]; dz = r[3] - r[1]; t = ((x - r[0]) * dx + (z - r[1]) * dz) / (dx * dx + dz * dz); if (t < -0.02 || t > 1.02) continue; d = Math.abs((x - r[0]) * dz - (z - r[1]) * dx) / Math.hypot(dx, dz); w = 1 - sm(r[4] * 0.5 - 0.1, r[4] * 0.5 + 0.35, d); y += (r[5] + (r[6] - r[5]) * Math.max(0, Math.min(1, t)) - y) * w; }
    a = Math.atan2(z, x); R = Math.hypot(x, z) - edgeR(a); if (R > -0.6) y -= sm(-0.6, 0.5, R) * 9 + sm(0.5, 9, R) * 16;
    return y;
  }
  function normal(x, z) { var e = 0.3, a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), l = Math.hypot(a, 2 * e, b); return [a / l, 2 * e / l, b / l]; }

  (function () { var a = new Float32Array(W1 * W1), i, j; for (j = 0; j < W1; j++) for (i = 0; i < W1; i++) a[j * W1 + i] = calc(i * STEP - SIZE / 2, j * STEP - SIZE / 2); Y = a; })();

  // 놓인 것: [그림, x, z, 몇 배, 좌우 뒤집기]. 부딪히는 넓이는 SOLID
  var T = [["jang", -4.6, -14.4, 1], ["jang2", 4.6, -14.4, 1], ["pagoda", 0, -22.2, 1.5], ["lantern", -3, -23, 1], ["lantern", 3, -23, 1], ["tree", -6, -20.4, 1.5], ["tree", 6.2, -20, 1.5, 1], ["flag", -5.4, -12.6, 1], ["flag", 2.2, -10.9, 1], ["lantern", 11.4, -8, 1], ["lantern", 7.4, -5.6, 1],
    ["lantern", -2.2, 5.6, 1], ["lantern", 2.2, 5.6, 1], ["fire_g", -2.3, -5.6, 1], ["fire_g", 2.3, -5.6, 1], ["haetae", -3.6, 7.2, 1], ["haetae", 3.6, 7.2, 1, 1],
    ["tree", -11.5, -10, 1.5], ["stele", 11, -13.6, 1], ["lantern", 9.4, -15.4, 1], ["cairn", -9, -13.5, 1], ["lantern", -9.4, -18, 1],
    ["tree", -29, 7, 1.5], ["bamboo", -28.6, -2.6, 1.3], ["bamboo", -25, -3.8, 1.3], ["bamboo", -30.6, 0.4, 1.3], ["eye", -20, 1.2, 1], ["lantern", -17.8, 7.6, 1], ["lantern", -27, 1.4, 1], ["cairn", -22.6, 6.8, 1],
    ["wall", 24.8, 6.6, 1.2], ["wall2", 27.4, 6.9, 1.2], ["munin", 25.4, -1, 1], ["munin", 25.4, -6, 1], ["fire_g", 23, -13.4, 1], ["lantern", 20.6, 8.2, 1], ["tree", 25.6, -11, 1.5, 1], ["sword", 21.4, 0.8, 1], ["lantern", 18.6, -3, 1],
    ["skull", 16.6, 20.6, 1], ["fire_g", 18.6, 22, 1], ["nachal", 15, 18.8, 1.2], ["eye", -14.4, 24.6, 1], ["lantern", -11.6, 25.4, 1],
    ["lily", -6, 12, 1], ["lily", 7.4, 13.4, 1], ["lily", 8.6, 14.6, 1], ["lily", -16, 14.4, 1], ["lily", -17.2, 16, 1], ["lily", 30.5, 14, 1], ["lily", 2.6, 29, 1], ["lily", 3.9, 30.2, 1],
    ["tree", -9.6, 16.4, 1.5], ["tree", 12.8, 8.6, 1.5, 1], ["burnt", 32, 18, 1.5], ["tree", 3.6, 33.4, 1.5], ["tree", -26, 20, 1.5, 1], ["burnt", -33, -13, 1.5], ["tree", 14, -26, 1.5], ["tree", -15, -29, 1.5, 1],
    ["cairn", 6.4, 20, 1], ["cairn", -19, 19.4, 1], ["stele", -7.4, 27.6, 1], ["stele", 28.6, 22, 1], ["lantern", 7.8, 27.4, 1], ["lantern", -21, 25.6, 1], ["lantern", 33, 7, 1], ["lantern", -33, 11, 1], ["lantern", 11, -31, 1], ["chain", -34, 3, 1.2], ["chain", 36, -12, 1.2],
    ["wall", -8.6, 9.6, 1.1], ["wall2", -6.2, 9.8, 1.1], ["wall", 9, 4.2, 1.1], ["wall2", 11.5, 4.4, 1.1], ["wall", -16.6, -26, 1.1], ["mirror", 31, -18, 1.2], ["fire_g", 28.8, -17, 1], ["bamboo", 1, -34, 1.3], ["bamboo", 4, -35, 1.3], ["bamboo", -3, -34.6, 1.3], ["lotus", -2, 15.6, 1], ["skull", -30, -20, 1], ["eye", 21, 30, 1]];
  var SOLID = { jang: 0.35, jang2: 0.35, pagoda: 1.2, lantern: 0.32, tree: 0.4, burnt: 0.4, flag: 0.15, fire_g: 0.4, haetae: 0.7, stele: 0.45, cairn: 0.45, bamboo: 0.6, eye: 0.6, wall: 1.1, wall2: 0.9, munin: 0.45, sword: 0.7, skull: 0.6, nachal: 0.8, chain: 0.7, mirror: 0.6 };
  var LAMP = { lantern: [[0.36, 0.9, 0.95], 5.4, 1.1], fire_g: [[0.35, 1.15, 0.6], 8, 1.2], eye: [[0.62, 0.34, 1.05], 4.2, 0.8], lily: [[0.8, 0.2, 0.36], 2.8, 0.4], mirror: [[0.6, 0.72, 1], 5, 1.2], chain: [[0.5, 0.3, 1], 4.5, 1.2], burnt: [[1, 0.42, 0.14], 4.6, 1], pagoda: [[0.95, 0.75, 0.36], 5, 1.4], lotus: [[1, 0.6, 0.8], 3.4, 0.3], skull: [[0.3, 0.9, 0.4], 3, 0.5] };
  T.forEach(function (t) { t.y = height(t[1], t[2]); t.r = (SOLID[t[0]] || 0) * t[3]; });
  var LIGHT = T.filter(function (t) { return LAMP[t[0]]; }).map(function (t) { var l = LAMP[t[0]]; return { x: t[1], y: t.y + l[2], z: t[2], c: l[0], r: l[1] }; });
  function lit(x, y, z, n) { // 구워 둔 불빛: 그 자리의 밝기
    var o = [0, 0, 0], i, L, dx, dy, dz, d, k; for (i = 0; i < LIGHT.length; i++) { L = LIGHT[i]; dx = L.x - x; dz = L.z - z; if (Math.abs(dx) > L.r || Math.abs(dz) > L.r) continue; dy = L.y - y; d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= L.r) continue; k = 1 - d / L.r; k *= k * (n ? 0.35 + 0.65 * Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / (d || 1)) : 1); o[0] += L.c[0] * k; o[1] += L.c[1] * k; o[2] += L.c[2] * k; } return o;
  }
  function mesh() { // 자리 3 · 결 3 · 불빛 3 · 그늘 1
    var W = W1, V = new Float32Array(W * W * 10), I = [], i, j, x, z, k, y, n, c, s, a, b, o = 0;
    for (j = 0; j < W; j++) for (i = 0; i < W; i++) {
      x = i * STEP - SIZE / 2; z = j * STEP - SIZE / 2; k = j * W + i; y = Y[k]; n = normal(x, z); s = 0;
      for (a = -3; a <= 3; a += 3) for (b = -3; b <= 3; b += 3) s += Math.max(0, Y[Math.max(0, Math.min(N, j + b)) * W + Math.max(0, Math.min(N, i + a))] - y); // 둘레가 높으면 그늘
      c = lit(x, y, z, n); V.set([x, y, z, n[0], n[1], n[2], c[0], c[1], c[2], 1 / (1 + s * 0.17)], o); o += 10;
    }
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { k = j * W + i; if (Math.max(Y[k], Y[k + 1], Y[k + W], Y[k + W + 1]) < -20) continue; if (Math.abs(Y[k] - Y[k + W + 1]) < Math.abs(Y[k + 1] - Y[k + W])) I.push(k, k + W, k + W + 1, k, k + W + 1, k + 1); else I.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
    return { v: V, i: new Uint16Array(I) };
  }
  // 한 걸음: 오르막이 가파르면(결이 0.82 보다 누우면) 막고 벽을 따라 미끄러짐. 내리막은 뛰어내림(떨어짐은 main.js)
  function ok(x, z, y) { var h = height(x, z); return (h < y + 0.002 || h < y + 0.3 && normal(x, z)[1] > 0.82) && Math.hypot(x, z) < edgeR(Math.atan2(z, x)) - 0.9; }
  function move(p, dx, dz, solid) {
    var L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 0.16)), i, a, k, c, s, t, d; dx /= n; dz /= n;
    for (i = 0; i < n; i++) for (k = 0; k < 7; k++) { a = [0, 0.5, -0.5, 0.95, -0.95, 1.35, -1.35][k]; c = Math.cos(a); s = Math.sin(a); t = 1 - Math.abs(a) * 0.45; var nx = (dx * c - dz * s) * t, nz = (dx * s + dz * c) * t, l = Math.hypot(nx, nz) || 1; if (ok(p.x + nx, p.z + nz, p.y) && ok(p.x + nx + nx / l * 0.22, p.z + nz + nz / l * 0.22, p.y + 0.2)) { p.x += nx; p.z += nz; break; } }
    if (solid) for (i = 0; i < T.length; i++) { t = T[i]; if (!t.r) continue; dx = p.x - t[1]; dz = p.z - t[2]; d = Math.hypot(dx, dz); if (d < t.r + 0.3 && d > 0.001 && ok(t[1] + dx / d * (t.r + 0.3), t[2] + dz / d * (t.r + 0.3), p.y)) { p.x = t[1] + dx / d * (t.r + 0.3); p.z = t[2] + dz / d * (t.r + 0.3); } }
  }
  window.HillLand = { DOT: DOT, SIZE: SIZE, height: height, normal: normal, lit: lit, mesh: mesh, move: move, things: T, ALTAR: { x: 0, z: -16.6, r: 3.6 }, LAMP: LAMP };
})();
