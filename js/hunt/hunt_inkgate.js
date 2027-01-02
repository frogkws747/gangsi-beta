/**
 * 천뢰의 등장 (hunt_inkgate) — 허공에 붓으로 그리는 먹 차원문. 박자에 맞춰 여덟 박
 * - 0~2 붓이 한 획씩 문을 그림 · 2 문 안에 먹이 소용돌이치고 먹구름이 번져 나옴 · 3 푸른 눈 · 4 번개에 얼굴이 드러남 · 5 뚫고 나와 포효 · 6~8 이단을 한 바퀴 휘감고 벼락 · 8.5~ 먹이 흩어짐
 * - 문은 이단을 따라다니며 하늘에 떠 있음 (싸움은 그대로 이어짐). 그림: assets/pixel/ink.webp (tools/ink_gate.py)
 * - 자리는 모두 이단의 발에서 잰 도트. M = 문 안 한가운데
 */
(function () {
  var H = window.GangsiHunt, P = H.px, K = H.kit, G = null, W = null, ART = null, HOLE = null, NZ = null, GW = 248, GH = 250, CX = 124, CY = 149, HW = 128, HH = 148;
  var DRAW = [[0, 0], [0.34, 0.17], [0.5, 0.17], [0.84, 0.34], [1, 0.34], [1.3, 0.5], [1.5, 0.5], [1.84, 0.9], [2, 0.9], [2.22, 1.03]], HIT = [0, 0.5, 1, 1.5, 2]; // 박자 → 어디까지 그렸나 · 붓이 닿는 박
  var INK = ["#04050b", "#070912", "#0c101c", "#141a29", "#1f283a", "#313d52", "#54657c", "#93a8b8"].map(function (c) { var v = parseInt(c.slice(1), 16); return (255 << 24 | (v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16) >>> 0; });
  function soft(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
  function out(v) { v = Math.max(0, Math.min(1, v)); return 1 - Math.pow(1 - v, 3); }
  function cnv(w, h) { var k = document.createElement("canvas"); k.width = w; k.height = h; return k; }
  function grain() { // 128 칸마다 되풀이되는 얼룩
    if (NZ) return NZ; NZ = new Float32Array(16384); var c, r, i, x, y, L, a = 0.5; for (c = 4; c <= 64; c *= 2, a *= 0.55) { L = []; for (i = 0; i < c * c; i++) { r = Math.sin(i * 78.233 + c * 12.9) * 43758.5453; L.push(r - Math.floor(r)); }
      for (y = 0; y < 128; y++) for (x = 0; x < 128; x++) { var u = x * c / 128, v = y * c / 128, xi = Math.floor(u), yi = Math.floor(v), fx = soft(u - xi), fy = soft(v - yi), x1 = (xi + 1) % c, y1 = (yi + 1) % c; NZ[y * 128 + x] += a * ((L[yi * c + xi] * (1 - fx) + L[yi * c + x1] * fx) * (1 - fy) + (L[y1 * c + xi] * (1 - fx) + L[y1 * c + x1] * fx) * fy); } } return NZ;
  }
  function art() {
    if (ART) return ART; var k = cnv(GW * 2, GH), g = k.getContext("2d", { willReadFrequently: true }), d, t, i; g.drawImage(P.img("ink"), 0, 84, GW * 2, GH, 0, 0, GW * 2, GH); d = new Uint32Array(g.getImageData(0, 0, GW, GH).data.buffer); t = g.getImageData(GW, 0, GW, GH).data;
    ART = { d: d, t: new Uint8Array(GW * GH), k: cnv(GW, GH), at: -1 }; for (i = 0; i < GW * GH; i++) ART.t[i] = t[i * 4]; ART.g = ART.k.getContext("2d"); ART.I = ART.g.createImageData(GW, GH); ART.o = new Uint32Array(ART.I.data.buffer); grain(); return ART;
  }
  function hole() { // 문 안: 먹 소용돌이 (칸마다 각도 · 깊이 · 번지는 차례)
    if (HOLE) return HOLE; var n = HW * HH, x, y, i = 0, z = grain(); HOLE = { a: new Uint8Array(n), r: new Uint8Array(n), m: new Float32Array(n), s: new Float32Array(n), k: cnv(HW, HH) };
    for (y = 0; y < HH; y++) for (x = 0; x < HW; x++, i++) { var dx = x - HW / 2 + 0.5, dy = (y - HH / 2 + 0.5) * 0.9, l = Math.hypot(dx, dy), e = Math.max(Math.abs(dx) / (HW / 2), Math.abs(y - HH / 2 + 0.5) / (HH / 2)), w = z[(y * 2 & 127) * 128 + (x * 2 & 127)]; HOLE.a[i] = (Math.atan2(dy, dx) / Math.PI * 64 + 256) & 127; HOLE.r[i] = (900 / (l + 9)) & 127; HOLE.m[i] = e * 0.82 + (w - 0.5) * 0.55; HOLE.s[i] = Math.min(1, l / 62); }
    HOLE.g = HOLE.k.getContext("2d"); HOLE.I = HOLE.g.createImageData(HW, HH); HOLE.o = new Uint32Array(HOLE.I.data.buffer); return HOLE;
  }
  function place() { var wide = P.h < 520, iy = K.ay(W.y); return wide ? { x: Math.min(150, Math.round(P.w * 0.27)), y: Math.round(-6 - iy) + CY, wide: true } : { x: 0, y: Math.round(Math.max(2, iy - 326) - iy) + CY, wide: false }; }
  function start(w) { W = w; G = { b: Math.ceil(K.b + 0.1), T: -1, hit: 0, t: 0, fl: 0, C: [], nc: 0, M: place(), x: w.x, y: w.y, cue: 0 }; return G; }
  // 포효한 뒤의 길 (이단의 발에서 잰 도트): 문 아래 → 이단을 한 바퀴
  function way() { var m = G.M, r = [m.x, m.y + 98]; return m.wide ? [r, r, [96, 30], [6, 54], [-88, 10], [-44, -58], [44, -70], [124, -30], [140, 20]] : [r, r, [-82, -30], [-46, 38], [56, 36], [90, -18], [18, -68], [-82, -46], [-110, 10]]; }
  function spin() { return G.M.wide ? 1 : -1; }
  function head() { // 지금 머리 끝 [x, y, 크기, 이단 뒤인가]
    var T = G.T, m = G.M, u, p, i, f, a, b, c, d, f2, f3, n; if (T < 5.3) { u = out((T - 5) / 0.3); return [m.x, m.y + 62 + 42 * u, 0.9 + 0.18 * u, false]; }
    if (T < 6) return [m.x + Math.sin(T * 40) * 1.2, m.y + 104 - Math.sin((T - 5.3) / 0.7 * Math.PI * 0.5) * 8, 1.08, false];
    u = (T - 6) / 2; u = Math.min(1, u < 0.25 ? u * u * 2 : 0.125 + (u - 0.25) * 1.1667); p = way(); n = p.length - 3; f = u * n; i = Math.min(n - 1, Math.floor(f)); f -= i; a = p[i]; b = p[i + 1]; c = p[i + 2]; d = p[i + 3]; f2 = f * f; f3 = f2 * f;
    function q(j) { return 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f3); } return [q(0), q(1), 1.08 - 0.48 * soft(u / 0.55), u > 0.5 && q(1) < -6];
  }
  function near(x, y) { var m = G.M; return 0.26 + 0.74 * soft(Math.hypot(x - m.x, y - m.y) / 84); } // 문 속에서는 멀어서 작음
  function puff(big) { var s = Math.random() < 0.5 ? -1 : 1, v = Math.random(), late = G.T > 2.5; G.C.push({ x: late ? s * (78 + v * 20) : (Math.random() - 0.5) * 64, y: (Math.random() - 0.4) * 110 + 12, vx: s * (40 + v * 74) * (big ? 1.35 : 1), vy: (Math.random() - 0.5) * 58, i: Math.floor(Math.random() * 5), s: s, t: 0, max: 2.3 + Math.random() * 1.3, z: 0.75 + Math.random() * 0.5, f: Math.random() < 0.4 }); if (G.C.length > 18) G.C.shift(); }
  function step(dt) {
    var T, c; if (!G) return null; G.t += dt; G.T = T = K.b - G.b; G.M = place(); G.fl *= Math.exp(-dt * 7);
    while (G.hit < HIT.length && T >= HIT[G.hit]) { H.sfx.ink("brush", G.hit); H.fx.shake(2); G.hit++; }
    while ((c = CUE[G.cue]) && T >= c[0]) { G.cue++; c[1](); }
    if (T > 2 && T < 7.2) { G.nc -= dt; if (G.nc <= 0) { G.nc = T < 3 ? 0.12 : 0.24; puff(T < 2.6); } }
    var ux = K.ax(W.x) - G.sx, uy = K.ay(W.y) - 30 - G.sy; // 이단의 가슴 자리: 구름이 이단을 가리지 않게 비켜 감
    G.C = G.C.filter(function (p) { var e = Math.exp(-dt * 1.3), d = Math.hypot(p.x, p.y), ex = (p.x - ux) / 1.35, ey = p.y - uy, q = Math.hypot(ex, ey) || 1; if (q < 86) { p.vx += ex / q * 260 * dt; p.vy += (ey / q || 1) * 260 * dt; } p.c = Math.max(0, Math.min(1, (q - 44) / 34)); if (G.T > 2.5 && d < 104) { p.vx += (Math.abs(p.x) < 8 ? p.s * 8 : p.x) / (d || 1) * 300 * dt; p.vy += p.y / (d || 1) * 130 * dt; } p.t += dt * (T > 8 ? 2.4 : 1); p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= e; p.vy *= e; return p.t < p.max; });
    return T;
  }
  var CUE = [
    [2, function () { H.sfx.ink("open"); H.fx.shake(6); H.fx.punch(0.03); for (var i = 0; i < 5; i++) puff(true); }],
    [3, function () { H.sfx.ink("eye"); }],
    [4, function () { G.fl = 1; H.sfx.ink("far"); H.fx.shake(5); }], [4.5, function () { G.fl = 1; H.fx.shake(6); }]
  ];
  function cloud(p, front) {
    var g = P.q, u = p.t / p.max, z = Math.round(Math.min(1, 0.4 + p.t * 1.1) * p.z * 8) / 8, w = Math.round(124 * z), h = Math.round(84 * z), x = G.sx + Math.round(p.x), y = G.sy + Math.round(p.y); void front; g.globalAlpha = Math.min(1, p.t * 6, Math.ceil((1 - u) * 5) / 4) * (p.c == null ? 1 : Math.ceil(p.c * 4) / 4); if (!g.globalAlpha) { g.globalAlpha = 1; return; }
    if (p.s < 0) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(P.img("ink"), p.i * 124, 0, 124, 84, -(w >> 1), -(h >> 1), w, h); g.restore(); } else g.drawImage(P.img("ink"), p.i * 124, 0, 124, 84, x - (w >> 1), y - (h >> 1), w, h); g.globalAlpha = 1;
  }
  function vortex(T) {
    var o = hole(), z = NZ, d = o.o, i, n = HW * HH, g = T < 8.5 ? soft((T - 2) / 0.7) * 1.25 : 1.25 * (1 - soft((T - 8.5) / 0.8)), a = Math.floor(G.t * 20) & 127, r = Math.floor(G.t * 46) & 127, v; if (g <= 0) return;
    for (i = 0; i < n; i++) { if (o.m[i] > g) { d[i] = 0; continue; } v = z[((o.r[i] + r) & 127) * 128 + ((o.a[i] + o.r[i] + a) & 127)]; v = Math.floor((v - 0.3) * 15 * (0.3 + o.s[i] * 0.7) + ((i ^ (i / HW | 0)) & 1) * 0.5 + (o.m[i] > g - 0.06 ? 2 : 0)); d[i] = INK[v < 0 ? 0 : v > 7 ? 7 : v]; }
    o.g.putImageData(o.I, 0, 0); P.q.drawImage(o.k, G.sx - HW / 2, G.sy - HH / 2 + 2);
  }
  function gate(T) { // 그리는 중 · 다 그림 · 흩어짐
    var a = art(), i, n = GW * GH, v, key, z = NZ, x, y; if (T < 2.4) { for (i = 1; i < DRAW.length - 1 && T > DRAW[i][0]; i++); v = DRAW[i - 1]; key = Math.min(1.03, v[1] + (DRAW[i][1] - v[1]) * Math.max(0, Math.min(1, (T - v[0]) / (DRAW[i][0] - v[0])))) * 250; } else if (T < 8.8) key = 999; else key = -2 - Math.floor(soft((T - 8.8) / 1.5) * 100);
    if (key !== a.at) { a.at = key; if (key >= 0) for (i = 0; i < n; i++) a.o[i] = a.d[i] && a.t[i] <= key ? (a.t[i] > key - 5 ? 0xfffff4d8 : a.d[i]) : 0; else { v = (-2 - key) / 100 * 1.02; for (y = i = 0; y < GH; y++) for (x = 0; x < GW; x++, i++) a.o[i] = a.d[i] && z[(y & 127) * 128 + (x & 127)] * 0.9 + 0.06 > v ? a.d[i] : 0; } a.g.putImageData(a.I, 0, 0); }
    P.q.drawImage(a.k, G.sx - CX, G.sy - CY + (key < 0 ? Math.round((-2 - key) * 0.14) : 0));
  }
  function eyes(T, k) { // 어둠 속의 눈: 얼굴 그림의 눈 자리 그대로
    var g = P.q, y = G.sy - Math.round(3 * k), d = Math.round(10.7 * k), on = soft((T - 3) / 0.2), l = 3, bl = T > 3.45 && T < 3.55 ? 0 : 1; if (!bl) return; // 한 번 깜빡임
    [-1, 1].forEach(function (s) { P.light("70,200,255", G.sx + s * d, y, 9, 0.8 * on); P.light("60,150,255", G.sx + s * (d + 5), y - 3, 15, 0.35 * on); g.globalAlpha = on; g.fillStyle = "#e8fbff"; P.line(g, G.sx + s * (d - l), y + Math.round(l * 0.5), G.sx + s * (d + l), y - Math.round(l * 0.5), 2); g.globalAlpha = 1; });
  }
  function back() { // 용보다 뒤: 안개 · 소용돌이 · 문 · 구름 절반
    var T = G.T, g = P.q, a; G.sx = K.ax(W.x) + Math.round(G.M.x); G.sy = K.ay(W.y) + Math.round(G.M.y + Math.sin(G.t * 1.7) * 2); if (T < 0) return; a = Math.min(soft(T / 1.2), 1 - soft((T - 8.6) / 1.4)); if (a <= 0) return;
    g.globalAlpha = Math.ceil(a * 8) / 8 * 0.8; g.drawImage(P.img("ink"), 500, 84, 300, 288, G.sx - 150, G.sy - 158, 300, 288); g.globalAlpha = 1;
    if (T >= 2.9) G.C.forEach(function (p) { if (!p.f) cloud(p); }); if (T > 2) { vortex(T); if (G.fl > 0.05) P.light("120,200,255", G.sx, G.sy, 78, G.fl * 0.7); }
    if (T > 3 && T < 5) { var k = 0.78 + (T - 3) * 0.03 + 0.08 * Math.pow(Math.max(0, T - 4), 3), show = Math.max(G.fl, soft((T - 4.55) / 0.35), T > 4 ? 0.2 : 0), L = [], i, y0 = G.sy + Math.round(66 * k); if (show > 0.1) { for (i = 0; i < 90; i++) L.push({ x: G.sx + Math.sin(G.t * 5 - i * 0.12) * i * 0.06, y: y0 - i * 3, d: -i, k: k, b: false }); g.save(); g.beginPath(); g.rect(G.sx - 62, G.sy - 74, 124, 150); g.clip(); g.globalAlpha = Math.ceil(Math.min(1, show) * 8) / 8; H.drake.paint(H.drake.curve(L, { k: k, t: G.t, max: 150 }), { side: 1, F: [], view: "D", hot: -99, all: G.fl > 0.75, deep: true }); H.drake.show(1); g.restore(); } eyes(T, k); }
    gate(T); if (T < 2.9) G.C.forEach(function (p) { cloud(p); });
  }
  function arcs() { // 구름 속에서 번쩍이는 번개
    if (G.fl < 0.25 || G.T < 2) return; var g = P.q, n, k, x, y, a, b; for (n = 0; n < 2; n++) { var p = G.C[Math.floor(Math.random() * G.C.length)]; if (!p) return; x = G.sx + p.x; y = G.sy + p.y; P.light("130,190,255", Math.round(x), Math.round(y), 36, G.fl * 0.8); for (k = 0; k < 6; k++) { a = x + (Math.random() - 0.5) * 30; b = y + Math.random() * 15 - 4; g.fillStyle = "#7fb4ff"; P.line(g, x, y, a, b, 2); g.fillStyle = "#ffffff"; P.line(g, x, y, a, b); x = a; y = b; } }
  }
  function front() { if (G.T >= 2.9) G.C.forEach(function (p) { if (p.f) cloud(p); }); arcs(); }
  H.inkgate = { start: start, step: step, head: head, near: near, back: back, front: front, spin: spin, end: 10.4, flash: function (v) { if (G) G.fl = Math.max(G.fl, v); }, warm: function () { art(); hole(); } };
})();
