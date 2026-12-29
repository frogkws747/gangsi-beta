/**
 * 완주 컷신 도트 도구 (ending_draw) — 작은 화면에 도트 한 칸 = 1 로 그리고 통째로 키움. 장면은 ending_scenes.js
 * - 그림: assets/pixel/ending.webp (자리표 ending_data.js). 시작 이야기(js/engine/opening_*.js)도 이 도구를 씀 → 그때는 E.src 의 그림
 * - 여기 있는 것: 화면 크기 · 그림 찍기 · 도트 다각형/선/고리 · 태극 · 팔괘 마법진 · 빛 칼 · 베기 자국 · 부적(획마다 새겨짐) · 불꽃 조각
 */
(function () {
  var E = (window.GangsiEnding = window.GangsiEnding || {}), D = window.GangsiEndingData, TAU = Math.PI * 2;
  var IMG = new Image(), g = null, BAG = {}, AREA = 105000;
  E.w = 0; E.h = 0; E.cv = document.createElement("canvas"); E.g = g = E.cv.getContext("2d");
  E.load = function () {
    if (E.wait) return E.wait;
    return (E.wait = new Promise(function (ok) { IMG.onload = function () { (IMG.decode ? IMG.decode().catch(function () {}) : Promise.resolve()).then(function () { ok(true); }); }; IMG.onerror = function () { E.wait = null; ok(false); }; IMG.src = E.src || "./assets/pixel/ending.webp?v=1"; }));
  };
  E.ok = function () { return !!(IMG.complete && IMG.naturalWidth); };

  // 화면 비율이 어떻든 도트 수가 비슷하게 (세로 폰 216x486 · 가로 430x245 안팎). 기기 점의 정수배로 키워 도트 크기가 고름
  E.fit = function (W, H) {
    var dpr = Math.min(4, window.devicePixelRatio || 1), want = W * dpr / Math.min(456, Math.sqrt(AREA * W / H)), U = Math.max(1, Math.round(want));
    if (Math.abs(U - want) / want > 0.1 || W * dpr / U > 457) U = want;
    E.w = E.cv.width = Math.ceil(W * dpr / U - 0.01); E.h = E.cv.height = Math.ceil(H * dpr / U - 0.01); g.imageSmoothingEnabled = false;
    E.cv.style.width = E.w * U / dpr + "px"; E.cv.style.height = E.h * U / dpr + "px"; E.land = E.w >= E.h * 1.25;
  };

  // 안 변하는 배경은 한 번 그려 두고 다시 씀
  E.keep = function (key, fn) { key += E.w + "x" + E.h; var k = BAG[key], o; if (!k) { k = BAG[key] = cnv(E.w + 40, E.h + 40); o = g; g = k.getContext("2d"); g.translate(20, 20); fn(g); g = o; } g.drawImage(k, -20, -20); };

  // ---------- 셈 ----------
  E.cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  E.seg = function (t, a, b) { return E.cl((t - a) / (b - a)); };
  E.out = function (u) { return 1 - Math.pow(1 - u, 3); };
  E.back = function (u) { var c = 1.9; u -= 1; return u * u * ((c + 1) * u + c) + 1; };
  E.mix = function (a, b, u) { return a + (b - a) * u; };
  E.rnd = function (n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }; // 같은 수 → 늘 같은 값
  var R = Math.round;

  // ---------- 그림 ----------
  function cnv(w, h) { var k = document.createElement("canvas"); k.width = Math.max(1, w); k.height = Math.max(1, h); return k; }
  E.size = function (n) { return D[n]; };
  E.spr = function (n, x, y, z, flip) {
    var d = D[n]; z = z || 1; x = R(x); y = R(y);
    if (flip) { g.save(); g.translate(x + R(d[2] * z), y); g.scale(-1, 1); g.drawImage(IMG, d[0], d[1], d[2], d[3], 0, 0, R(d[2] * z), R(d[3] * z)); g.restore(); }
    else g.drawImage(IMG, d[0], d[1], d[2], d[3], x, y, R(d[2] * z), R(d[3] * z));
  };
  E.sil = function (n, c) { // 한 색 그림자
    var key = n + c, d = D[n], k = BAG[key], t; if (k) return k; k = BAG[key] = cnv(d[2], d[3]); t = k.getContext("2d"); t.drawImage(IMG, d[0], d[1], d[2], d[3], 0, 0, d[2], d[3]); t.globalCompositeOperation = "source-in"; t.fillStyle = c; t.fillRect(0, 0, d[2], d[3]); return k;
  };
  E.fill = function (c, a) { g.globalAlpha = a == null ? 1 : a; g.fillStyle = c; g.fillRect(-20, -20, E.w + 40, E.h + 40); g.globalAlpha = 1; };
  // 이단: 머리가 hx, 그림 아래가 by. 돌려주는 값 = 손끝 자리와 칼 각도
  E.idan = function (n, hx, by, o) {
    var d = D[n], x = R(hx - d[4]), y = R(by - d[3]); o = o || {};
    if (o.a != null) g.globalAlpha = o.a;
    if (o.c) g.drawImage(E.sil(n, o.c), x, y); else { if (o.rim) { var k = E.sil(n, o.rim); g.drawImage(k, x - 1, y - 1); g.drawImage(k, x + 1, y - 1); } E.spr(n, x, y); }
    g.globalAlpha = 1; return { x: x + d[5], y: y + d[6], a: d[7] * Math.PI / 180, left: x, top: y };
  };

  // ---------- 도트로 그리는 것 ----------
  E.poly = function (p, c) { // 다각형을 줄마다 채움 (가장자리가 흐려지지 않음)
    var y0 = 1e9, y1 = -1e9, i, y, n = p.length; for (i = 0; i < n; i++) { y0 = Math.min(y0, p[i][1]); y1 = Math.max(y1, p[i][1]); }
    y0 = Math.max(-20, Math.floor(y0)); y1 = Math.min(E.h + 20, Math.ceil(y1)); g.fillStyle = c;
    for (y = y0; y < y1; y++) {
      var X = [], v = y + 0.5; for (i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n]; if ((a[1] <= v) !== (b[1] <= v)) X.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      X.sort(function (a, b) { return a - b; }); for (i = 0; i + 1 < X.length; i += 2) { var l = R(X[i]), r = R(X[i + 1]); if (r > l) g.fillRect(l, y, r - l, 1); }
    }
  };
  E.line = function (x0, y0, x1, y1, w, c) {
    var dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), o = (w - 1) / 2, i; g.fillStyle = c;
    for (i = 0; i <= n; i++) g.fillRect(R(x0 + dx * i / n - o), R(y0 + dy * i / n - o), w, w);
  };
  E.ring = function (cx, cy, r0, r1, c, sy) {
    if (r1 <= 0) return; sy = sy || 1; r0 = Math.max(0, r0); cx = R(cx); cy = R(cy); g.fillStyle = c; var H = Math.ceil(r1 * sy), y;
    for (y = -H; y < H; y++) {
      var v = (y + 0.5) / sy, a = r1 * r1 - v * v; if (a <= 0) continue; var x1 = R(Math.sqrt(a)), b = r0 * r0 - v * v, x0 = b > 0 ? R(Math.sqrt(b)) : 0; if (x1 <= x0) x1 = x0 + 1;
      if (!x0) g.fillRect(cx - x1, cy + y, x1 * 2, 1); else { g.fillRect(cx + x0, cy + y, x1 - x0, 1); g.fillRect(cx - x1, cy + y, x1 - x0, 1); }
    }
  };
  // 태극: 각도 72칸으로 나눠 한 번 그린 것은 다시 씀
  E.taeguk = function (cx, cy, r, ang, c) {
    r = Math.max(2, R(r)); c = c || ["#f6f2ea", "#141018"]; var s = ((R(ang / TAU * 72) % 72) + 72) % 72, key = "tg" + r + "/" + s + c, k = BAG[key], x, y;
    if (!k) {
      k = BAG[key] = cnv(r * 2, r * 2); var q = k.getContext("2d"), I = q.createImageData(r * 2, r * 2), C = c.map(function (v) { return [1, 3, 5].map(function (n) { return parseInt(v.substr(n, 2), 16); }); }), ca = Math.cos(s / 72 * TAU), sa = Math.sin(s / 72 * TAU);
      for (y = 0; y < r * 2; y++) for (x = 0; x < r * 2; x++) {
        var i = x + 0.5 - r, j = y + 0.5 - r; if (i * i + j * j > r * r) continue; var u = i * ca + j * sa, v = -i * sa + j * ca, up = Math.hypot(u, v + r / 2), dn = Math.hypot(u, v - r / 2), w = u < 0;
        if (up < r / 2) w = true; if (dn < r / 2) w = false; if (up < r / 6.5) w = false; if (dn < r / 6.5) w = true; var m = C[w ? 0 : 1], o = (y * r * 2 + x) * 4; I.data[o] = m[0]; I.data[o + 1] = m[1]; I.data[o + 2] = m[2]; I.data[o + 3] = 255;
      }
      q.putImageData(I, 0, 0);
    }
    g.drawImage(k, R(cx) - r, R(cy) - r);
  };
  // 팔괘 마법진: lit = 켜진 괘 수(0~8), grow = 바깥 고리가 그려진 정도
  var GUA = [7, 6, 5, 4, 0, 1, 2, 3];
  E.circle = function (cx, cy, r, t, lit, grow, col, dim) {
    var i, k, a, n = 96, rot = t * 0.35, c1 = col || "#e9fbff", c2 = dim || "#3fb6c8", c3 = "#12414f";
    for (i = 0; i < n * grow; i++) { a = i / n * TAU - Math.PI / 2; g.fillStyle = i % 4 ? c2 : c1; g.fillRect(R(cx + Math.cos(a + rot) * r), R(cy + Math.sin(a + rot) * r), 2, 2); g.fillStyle = c3; g.fillRect(R(cx + Math.cos(a - rot) * r * 0.62), R(cy + Math.sin(a - rot) * r * 0.62), 1, 1); }
    if (grow >= 1) { E.ring(cx, cy, r * 0.57, r * 0.57 + 1, c2); for (i = 0; i < 40; i++) { a = i / 40 * TAU - rot * 1.7; if (i % 5 < 3) E.line(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93, cx + Math.cos(a) * r * 0.965, cy + Math.sin(a) * r * 0.965, 1, c2); } }
    for (k = 0; k < Math.min(8, lit); k++) {
      a = k / 8 * TAU - Math.PI / 2 + rot; var ca = Math.cos(a), sa = Math.sin(a), hot = lit - k < 1.2;
      for (i = 0; i < 3; i++) {
        var d = r * (0.68 + i * 0.085), L = r * 0.13, x = cx + ca * d, y = cy + sa * d, solid = GUA[k] >> i & 1, w = Math.max(2, R(r * 0.04)), c = hot ? "#ffffff" : c1;
        if (solid) E.line(x - sa * L, y + ca * L, x + sa * L, y - ca * L, w, c);
        else { E.line(x - sa * L, y + ca * L, x - sa * L * 0.25, y + ca * L * 0.25, w, c); E.line(x + sa * L, y - ca * L, x + sa * L * 0.25, y - ca * L * 0.25, w, c); }
      }
    }
  };
  // 집중선: 한 점으로 모이는 쐐기
  E.rays = function (cx, cy, r0, seed, n, c, wide) {
    var i, far = Math.hypot(E.w, E.h);
    for (i = 0; i < n; i++) { var a = (i + E.rnd(seed + i) * 0.9) / n * TAU, r = r0 * (0.85 + E.rnd(seed + i * 3.3) * 0.6), w = (wide || 0.035) * (0.4 + E.rnd(seed + i * 7.7)); E.poly([[cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a - w) * far, cy + Math.sin(a - w) * far], [cx + Math.cos(a + w) * far, cy + Math.sin(a + w) * far]], c); }
  };
  // 옆으로 지나가는 속도선
  E.streaks = function (seed, n, t, sp, ang, c, len) {
    var ca = Math.cos(ang), sa = Math.sin(ang), S = E.w + E.h, i;
    for (i = 0; i < n; i++) { var o = (E.rnd(seed + i) - 0.5) * S, p = ((E.rnd(seed + i * 2.7) * S + t * sp * (0.6 + E.rnd(i + seed * 3))) % S) - S / 2, l = (len || 60) * (0.4 + E.rnd(i * 5.1)), x = E.w / 2 + ca * p - sa * o, y = E.h / 2 + sa * p + ca * o; E.line(x, y, x + ca * l, y + sa * l, 1 + (i % 5 === 0 ? 1 : 0), c); }
  };
  // 번개
  E.bolt = function (x0, y0, x1, y1, seed, c, w) {
    var n = Math.max(3, R(Math.hypot(x1 - x0, y1 - y0) / 14)), px = x0, py = y0, i, L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    for (i = 1; i <= n; i++) { var o = i === n ? 0 : (E.rnd(seed + i * 1.9) - 0.5) * 16, x = x0 + (x1 - x0) * i / n + nx * o, y = y0 + (y1 - y0) * i / n + ny * o; E.line(px, py, x, y, w || 1, c); px = x; py = y; }
  };
  // 흩어지는 조각: age 초가 지난 모습 (저장 없이 셈으로)
  E.burst = function (seed, x, y, age, n, sp, life, cols, grav, sz) {
    if (age < 0 || age > life) return; var i;
    for (i = 0; i < n; i++) { var l = life * (0.45 + E.rnd(seed + i * 4.1) * 0.55), u = age / l; if (u >= 1) continue; var a = E.rnd(seed + i) * TAU, v = sp * (0.25 + E.rnd(seed + i * 2.3) * 0.9), k = (1 - Math.pow(1 - u, 2)) * l * 0.6, s = Math.max(1, R((sz || 2) * (1 - u))); g.fillStyle = cols[Math.min(cols.length - 1, Math.floor(u * cols.length))]; g.fillRect(R(x + Math.cos(a) * v * k), R(y + Math.sin(a) * v * k + (grav || 0) * age * age), s, s); }
  };
  // 네 갈래 반짝임
  E.star = function (x, y, r, c) { x = R(x); y = R(y); r = R(r); E.poly([[x - r, y], [x, y - 1.6], [x + r, y], [x, y + 1.6]], c); E.poly([[x, y - r], [x + 1.6, y], [x, y + r], [x - 1.6, y]], c); g.fillStyle = "#fff"; g.fillRect(x - 1, y - 1, 3, 3); };

  // ---------- 빛 칼 · 베기 ----------
  // 두 손가락 끝에서 뽑힌 빛의 칼. 손잡이 자리엔 작은 태극 코등이
  E.blade = function (x, y, a, len, gleam) {
    if (len < 3) return; var ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca, tx = x + ca * len, ty = y + sa * len;
    function b(w, c, k) { E.poly([[x + nx * w, y + ny * w], [x + ca * (len - 9) * k + nx * w, y + sa * (len - 9) * k + ny * w], [x + (tx - x) * k, y + (ty - y) * k], [x + ca * (len - 3) * k - nx * w, y + sa * (len - 3) * k - ny * w], [x - nx * w, y - ny * w]], c); }
    b(4.8, "#0d2b3c", 1); b(3.6, "#3fd0e6", 0.99); b(2.1, "#ffffff", 0.97);
    if (gleam != null && gleam >= 0 && gleam <= 1) E.star(x + ca * len * gleam, y + sa * len * gleam, 9 + 5 * Math.sin(gleam * Math.PI), "#e8ffff");
    E.ring(x, y, 0, 5, "#0d1118"); E.taeguk(x, y, 4, a);
  };
  // 휘두른 자국: 양 끝이 뾰족한 초승달. u 0~1 (앞이 뻗고 → 얇아져 사라짐), bend = 휨
  E.slash = function (x0, y0, x1, y1, bend, w, u, cols) {
    if (u < 0 || u >= 1) return; cols = cols || ["#0f5e74", "#4fe0f0", "#ffffff"]; var head = E.out(E.cl(u / 0.3)), tail = E.cl((u - 0.35) / 0.65), th = w * (1 - tail * tail), L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, k, i, N = 14;
    for (k = 0; k < 3; k++) {
      var A = [], B = [], W = th * [1, 0.62, 0.3][k]; if (W < 0.5) continue;
      for (i = 0; i <= N; i++) { var s = E.mix(tail * 0.55, head, i / N), q = Math.sin(Math.PI * s), px = x0 + (x1 - x0) * s + nx * bend * q, py = y0 + (y1 - y0) * s + ny * bend * q, h = W * Math.pow(Math.sin(Math.PI * i / N), 0.7); A.push([px + nx * h * 0.35, py + ny * h * 0.35]); B.unshift([px - nx * h * 0.65, py - ny * h * 0.65]); }
      E.poly(A.concat(B), cols[k]);
    }
  };

  // ---------- 부적: 칼질 한 번에 글씨가 한 획씩 새겨짐 (종이는 레벨, 글씨는 등급) ----------
  var T = null;
  E.talReady = function (rank, paper, strokes) {
    var r = "sabc".indexOf(rank) < 0 ? "c" : rank, n = "g_" + r + (paper === 3 ? "n" : ""), d = D[n], p = D["paper" + paper], k = cnv(d[2], d[3]), q = k.getContext("2d", { willReadFrequently: true }), i, j, L = [];
    q.drawImage(IMG, d[0], d[1], d[2], d[3], 0, 0, d[2], d[3]); var o = q.getImageData(0, 0, d[2], d[3]).data;
    for (i = 0; i < o.length; i += 4) if (o[i + 3]) L.push([o[i], i, o[i + 1]]);
    L.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    T = { rank: rank, name: "paper" + paper, w: p[2], h: p[3], gw: d[2], gh: d[3], gx: R((p[2] - d[2]) / 2), gy: R(p[3] * (paper === 3 ? 0.53 : 0.5) - d[3] / 2), L: L, cv: k, q: q, im: q.createImageData(d[2], d[3]), S: [] };
    // 획마다 어디서 어디로 긋는지: 그 획에 새로 새겨질 점들의 처음과 끝
    for (j = 0; j < strokes; j++) {
      var a = Math.floor(L.length * j / strokes), b = Math.floor(L.length * (j + 1) / strokes), m = Math.max(1, Math.floor((b - a) * 0.2)), f = [0, 0], e = [0, 0];
      for (i = 0; i < m; i++) { var s = L[a + i][1] / 4, z = L[b - 1 - i][1] / 4; f[0] += s % d[2]; f[1] += Math.floor(s / d[2]); e[0] += z % d[2]; e[1] += Math.floor(z / d[2]); }
      T.S.push({ a: a, b: b, x0: f[0] / m + T.gx, y0: f[1] / m + T.gy, x1: e[0] / m + T.gx, y1: e[1] / m + T.gy });
    }
    // 아직 빈 부적: 푸른 혼불 빛 종이
    var gk = cnv(p[2], p[3]), gq = gk.getContext("2d"), G; gq.drawImage(IMG, p[0], p[1], p[2], p[3], 0, 0, p[2], p[3]); G = gq.getImageData(0, 0, p[2], p[3]);
    for (i = 0; i < G.data.length; i += 4) { var v = (G.data[i] * 0.3 + G.data[i + 1] * 0.59 + G.data[i + 2] * 0.11) / 255, u = v < 0.55 ? v / 0.55 : 1; G.data[i] = R(E.mix(150, 14, u)); G.data[i + 1] = R(E.mix(255, 62, u)); G.data[i + 2] = R(E.mix(246, 78, u)); G.data[i + 3] = 255; }
    gq.putImageData(G, 0, 0); T.ghost = gk; return T;
  };
  E.tal = function () { return T; };
  // done[j] = 획 j 가 그어진 뒤 지난 초 (아직이면 음수). gold = 완성(진짜 종이)
  E.talisman = function (x, y, done, gold) {
    x = R(x); y = R(y); var d = T.im.data, i, j, L = T.L; for (i = 3; i < d.length; i += 4) d[i] = 0;
    for (j = 0; j < T.S.length; j++) {
      var s = T.S[j], t = done[j]; if (t == null || t < 0) continue; var n = Math.ceil((s.b - s.a) * E.cl(t / 0.07));
      for (i = s.a; i < s.a + n; i++) { var p = L[i][1], h = L[i][2] / 255; if (t < 0.1) { d[p] = 255; d[p + 1] = 255; d[p + 2] = 235; } else if (t < 0.2) { d[p] = 255; d[p + 1] = 214; d[p + 2] = 96; } else if (t < 0.36) { d[p] = 255; d[p + 1] = 116; d[p + 2] = 44; } else if (gold) { d[p] = 150 + 48 * h; d[p + 1] = 18; d[p + 2] = 22; } else { d[p] = 255; d[p + 1] = 60 + 26 * h; d[p + 2] = 58; } d[p + 3] = 255; }
    }
    T.q.putImageData(T.im, 0, 0);
    if (gold) E.spr(T.name, x, y); else g.drawImage(T.ghost, x, y);
    g.drawImage(T.cv, x + T.gx, y + T.gy);
  };

  // ---------- 눈동자 (blank 눈 그림 위에 태극을 얹음). z = 그 그림의 배율 ----------
  var EYE = [[245, 250, [[190, 211], [245, 214], [300, 225]]], [732, 243, [[675, 220], [732, 209], [790, 202]]]], EK = cnv(64, 64), eq = EK.getContext("2d");
  E.eyeAt = function (i, z) { return [EYE[i][0] * z, EYE[i][1] * z]; };
  E.iris = function (ox, oy, z, i, r, ang) {
    r = R(47 * z * r); if (r < 3) return; var e = EYE[i], cx = e[0] * z, cy = e[1] * z, x, keep = g; eq.clearRect(0, 0, 64, 64);
    g = eq; E.ring(32, 32, 0, r, "#14101a"); E.ring(32, 32, 0, r - 1.6, "#f6f2ea"); E.taeguk(32, 32, r - 3, ang); g = keep;
    for (x = 0; x < 64; x++) { var sx = (x - 32 + cx) / z, l = e[2], y = sx < l[1][0] ? E.mix(l[0][1], l[1][1], (sx - l[0][0]) / (l[1][0] - l[0][0])) : E.mix(l[1][1], l[2][1], (sx - l[1][0]) / (l[2][0] - l[1][0])); eq.clearRect(x, 0, 1, Math.max(0, Math.ceil(y * z - cy + 32 + 1))); }
    g.drawImage(EK, R(ox + cx - 32), R(oy + cy - 32));
  };
})();
