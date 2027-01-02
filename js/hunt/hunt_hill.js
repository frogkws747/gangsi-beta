/**
 * 이계의 언덕 (hunt_hill) — 걸어서 오르내리는 돌 언덕: 생김새 · 높이 · 막힘 · 가림
 * - 점프 없이 돌계단과 비탈로 오르고, 벼랑은 못 오르지만 위에서는 어디로든 뛰어내릴 수 있음. 원귀는 떠서 벼랑도 넘지만 그동안 느려짐
 * - 맞는 판정은 평평한 땅 그대로. 높이는 그림을 들어 올리고(P.oy) 이단이 갈 수 있는 길만 바꿈
 * - 윗면은 바닥 그림(floor.webp), 벼랑은 담장 그림의 돌을 그대로 떠서 씀. 자리는 늘 같음 (칸마다 정해진 셈). 단위는 도트, 언덕 가운데는 바닥 그림이 이어지게 256의 배수
 */
(function () {
  var H = window.GangsiHunt, P = H.px, CELL = 768, HILLS = {}, ART = {}, near = [], at = null, W = null, COL = new Int16Array(400), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return v / 16; });
  // h = 높이 · poly = 윗면 · stair = 돌계단 [왼쪽, 오른쪽, 위 끝, 길이, 아래 높이, 위 높이, 층 수] · slope = 옆 비탈 [방향, 위 끝 x, 길이, 뒤 y, 앞 y, 아래, 위] · ring = 서낭당 자리 · seal = 봉인된 비석 자리
  var SHAPES = [
    { tiers: [{ h: 42, poly: [[-86, -64], [-34, -76], [50, -74], [94, -52], [104, -6], [86, 42], [44, 58], [-54, 60], [-94, 36], [-106, -14]] }],
      stair: [[-30, 30, 56, 60, 0, 42, 7]], slope: [[1, 98, 62, -34, 12, 0, 42]], ring: [0, -8], set: [["tree", -62, -44], ["cairn", 34, -52], ["lantern", -74, 26], ["lantern", 72, 26]] },
    { tiers: [{ h: 34, poly: [[-120, -92], [-40, -106], [90, -102], [138, -70], [150, 10], [132, 74], [70, 96], [-90, 98], [-138, 66], [-150, -20]] }, { h: 70, poly: [[-66, -90], [10, -98], [72, -92], [98, -54], [96, 2], [62, 28], [-44, 30], [-82, 4], [-88, -52]] }],
      stair: [[-112, -58, 94, 50, 0, 34, 6], [-20, 34, 26, 50, 34, 70, 6]], slope: [[1, 144, 54, -40, 8, 0, 34]], ring: [6, -34], set: [["tree", -56, -70], ["cairn", 44, -78], ["lantern", -68, 2], ["lantern", 82, 0], ["jang", 78, 74], ["jang2", 108, 66]] },
    { tiers: [{ h: 40, poly: [[-138, -36], [-60, -58], [40, -54], [118, -40], [150, -4], [140, 44], [84, 52], [66, 20], [-20, 12], [-120, 22], [-150, -4]] }],
      stair: [[-92, -40, 14, 58, 0, 40, 7]], slope: [[1, 144, 58, -14, 34, 0, 40]], seal: [28, -24], set: [["flag", -112, -26], ["stele", 28, -24], ["lantern", 104, 22]] }
  ];
  function hash(a, b, c) { var v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); }
  function inside(p, x, y) { for (var i = 0, j = p.length - 1, r = false; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; }

  // ---------- 높이표: h = 걷는 높이 · q = 그림의 높이(계단은 층층이) · k = 0 윗면 1 계단 2 비탈 · m = 그 줄부터 앞쪽 땅이 화면에서 가리는 가장 윗줄 ----------
  function field(s) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, top = 0, w, d, h, q, k, m, x, y, i; if (s.f) return s.f;
    function box(a, b) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    s.tiers.forEach(function (t) { t.poly.forEach(function (p) { box(p[0], p[1]); }); top = Math.max(top, t.h); });
    s.stair.forEach(function (r) { box(r[0], r[2] + r[3]); box(r[1], r[2]); }); s.slope.forEach(function (r) { box(r[1] + r[0] * r[2], r[3]); box(r[1], r[4]); });
    x0 -= 10; y0 -= 8; x1 += 16; y1 += 14; w = x1 - x0; d = y1 - y0; h = new Uint8Array(w * d); q = new Uint8Array(w * d); k = new Uint8Array(w * d); m = new Int16Array(w * d);
    for (y = 0; y < d; y++) for (x = 0; x < w; x++) {
      var X = x + x0, Y = y + y0, jx = X + (hash(Math.floor(Y / 9), 3, 1) - 0.5) * 6, jy = Y + (hash(Math.floor(X / 13), 5, 2) - 0.5) * 5, v = 0, qv = 0, kv = 0, u, r;
      for (i = 0; i < s.tiers.length; i++) if (s.tiers[i].h > v && inside(s.tiers[i].poly, jx, jy)) v = qv = s.tiers[i].h;
      for (i = 0; i < s.stair.length; i++) { r = s.stair[i]; u = 1 - (Y - r[2]) / r[3]; if (X < r[0] || X >= r[1] || u <= 0 || u > 1.14 || v > r[5]) continue; u = Math.min(1, u); var a = r[4] + (r[5] - r[4]) * u; v = a; qv = r[4] + Math.ceil(u * r[6]) * (r[5] - r[4]) / r[6]; kv = 1; }
      for (i = 0; i < s.slope.length; i++) { r = s.slope[i]; u = 1 - (X - r[1]) * r[0] / r[2]; if (Y < r[3] || Y >= r[4] || u <= 0 || u > 1.14 || v > r[6]) continue; u = Math.min(1, u); a = r[5] + (r[6] - r[5]) * u; v = qv = a; kv = 2; }
      i = y * w + x; h[i] = Math.round(v); q[i] = Math.round(qv); k[i] = kv;
    }
    for (x = 0; x < w; x++) for (y = d - 1, i = 999; y >= 0; y--) { if (h[y * w + x]) i = Math.min(i, y - h[y * w + x]); m[y * w + x] = i; }
    var bw = (w >> 4) + 1, lo = new Int16Array(bw * d).fill(999); for (y = 0; y < d; y++) for (x = 0; x < w; x++) { i = y * bw + (x >> 4); if (m[y * w + x] < lo[i]) lo[i] = m[y * w + x]; } // 열여섯 칸씩 묶은 가장 작은 값 (mask 가 먼저 훑어봄)
    return (s.f = { x0: x0, y0: y0, w: w, d: d, h: h, q: q, k: k, m: m, lo: lo, bw: bw, top: top });
  }

  // ---------- 돌 언덕 그리기: 세로 한 줄씩 뒤에서 앞으로 쌓아 올림 ----------
  // 벼랑은 담장 그림(land.webp 의 wall)의 돌 부분을 떠서 쌓음: 맨 아래 25줄 = 이끼 낀 밑동 그대로, 그 위는 돌 줄(12줄)을 옆으로 밀어 가며 되풀이
  function rocks() {
    var r = window.GangsiPxData.land.wall[2][0], c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 78; c.height = 46; g.drawImage(P.img("land"), r[0], r[1], 78, 46, 0, 0, 78, 46); return g.getImageData(0, 0, 78, 46).data;
  }
  function bake(s, i, T) {
    var key = i + T.acc; if (ART[key]) return ART[key];
    var f = field(s), w = f.w, d = f.d, H1 = d + f.top, cv = document.createElement("canvas"), g = cv.getContext("2d"), B, D, x, y, n, dim, wall = rocks(), acc = T.acc.split(",").map(Number), t = T.tint;
    cv.width = w; cv.height = H1; B = g.createImageData(w, H1); D = B.data; dim = (T.tile || P.land.floor(T)).getContext("2d").getImageData(0, 0, 256, 256).data;
    function q(x, y) { return x < 0 || y < 0 || x >= w || y >= d ? 0 : f.q[y * w + x]; }
    function flat(x, r, R, G, Bl, k, A) { if (r < 0 || r >= H1) return; var o = (r * w + x) * 4; D[o] = Math.min(255, R * k * t[0]); D[o + 1] = Math.min(255, G * k * t[1]); D[o + 2] = Math.min(255, Bl * k * t[2]); D[o + 3] = A || 255; }
    function top(x, r, X, Y, k, a) { if (r < 0 || r >= H1) return; var o = (r * w + x) * 4, c = ((Y & 255) * 256 + (X & 255)) * 4; D[o] = Math.min(255, dim[c] * k + a); D[o + 1] = Math.min(255, dim[c + 1] * k + a * 0.85); D[o + 2] = Math.min(255, dim[c + 2] * k + a * 1.4); D[o + 3] = 255; }
    function rock(x, r, X, up, k) { // up = 밑에서 몇째 줄인가
      var row = up < 22 ? 45 - up : 24 + ((11 - (up - 22) % 12)), sh = up < 22 ? 0 : (Math.floor((up - 22) / 12) + 1) * 31, u = (((X + sh) % 144) + 144) % 144, c; u = u > 71 ? 143 - u : u; c = (row * 78 + 3 + u) * 4; flat(x, r, wall[c], wall[c + 1], wall[c + 2], k);
    }
    // 1) 땅에 지는 그늘
    for (y = 0; y < d; y++) for (x = 0; x < w; x++) if (!f.q[y * w + x]) {
      var a = 0; for (n = 1; n < 9; n++) { if (q(x - n, y) > 8 || q(x + n, y) > 8) a = Math.max(a, (9 - n) * 12); if (q(x, y - n) > 6) a = Math.max(a, (10 - n) * 20); } for (n = 2; n < 16; n += 2) if (q(x - n, y - (n >> 1)) > n * 2) a = Math.max(a, 92);
      if (a) flat(x, y + f.top, 5, 3, 14, 1, Math.min(190, Math.floor(a / 38 + B4[(y & 3) * 4 + (x & 3)]) * 38));
    }
    // 2) 윗면과 벼랑
    for (x = 0; x < w; x++) {
      var last = 0, ao = 0, X = x + f.x0, ed = Math.min(edgeOf(s, X, 0), edgeOf(s, X, 1));
      for (y = 0; y < d; y++) {
        var c, v = f.q[y * w + x], k = f.k[y * w + x], Y = y + f.y0, r = y - v + f.top, N = last - v;
        if (N > 0) { // 벼랑 (또는 계단 앞면)
          var r0 = y - last + f.top, st = N < 12 && (k === 1 || f.k[(y - 1) * w + x] === 1), e = 0;
          for (n = 1; n < 6; n++) { if (q(x - 4, y - n) <= v + 6) e++; if (q(x + 4, y - n) <= v + 6) e--; } // 비스듬한 면은 왼쪽이 밝고 오른쪽이 어두움
          for (n = 0; n < N; n++) {
            if (st) { if (ed < 6) flat(x, r0 + n, 104, 96, 142, ed === 5 ? 0.3 : 0.86); else flat(x, r0 + n, 62, 54, 92, n ? 0.62 - n * 0.05 : 2.2); continue; }
            var u = n / Math.max(24, N), sh = 0.94 - u * 0.5 + e * 0.035;
            if (n === 0) flat(x, r0, 176, 166, 214, 0.95 + e * 0.03); else if (n === 1) flat(x, r0 + 1, 120, 110, 160, 0.9 + e * 0.03); else if (n === 2) flat(x, r0 + 2, 14, 9, 28, 1); else rock(x, r0 + n, X, N - 1 - n, sh);
          }
          ao = v ? 7 : 0;
        }
        if (v) {
          if (k === 1) { // 계단: 양옆은 소맷돌, 가운데는 넓은 디딤돌
            c = Math.floor((X + v * 7) / 23) !== Math.floor((X + 1 + v * 7) / 23); if (ed < 6) flat(x, r, 134, 125, 172, ed === 0 || ed === 5 ? 0.42 : 0.92); else flat(x, r, 98, 88, 134, (c ? 0.5 : 0.8) + (hash(X >> 1, Y >> 1, 6) - 0.5) * 0.1);
          }
          else if (k === 2) { // 비탈: 계단과 같은 돌을 옆으로 비스듬히 깐 길 + 앞뒤 소맷돌
            var e2 = 99, b = (((X - s.slope[0][1]) % 11) + 11) % 11; s.slope.forEach(function (q) { e2 = Math.min(e2, Y - q[3], q[4] - 1 - Y); });
            if (e2 < 4) flat(x, r, 134, 125, 172, e2 === 0 || e2 === 3 ? 0.42 : 0.9); else flat(x, r, 98, 88, 134, b === 0 ? 0.4 : b === 1 ? 1.06 : 0.84 - b * 0.016 + (hash(X >> 1, Y >> 1, 6) - 0.5) * 0.08 - (((Y + (Math.floor((X - s.slope[0][1]) / 11) & 1) * 11) % 22 + 22) % 22 === 0 ? 0.3 : 0));
          }
          else top(x, r, X, Y, 1.42, 7);
          if (q(x, y - 1) < v - 6) flat(x, r, 104, 97, 138, 0.9); else if (q(x - 1, y) < v - 6) flat(x, r, 104, 97, 138, 0.8); else if (q(x + 1, y) < v - 6) flat(x, r, 14, 9, 28, 1);
          if (ao > 0) { var o = (r * w + x) * 4, z = 1 - ao * 0.09; D[o] *= z; D[o + 1] *= z; D[o + 2] *= z; ao--; }
        }
        last = v;
      }
    }
    g.putImageData(B, 0, 0); return (ART[key] = cv);
  }
  function edgeOf(s, X, side) { var b = 99; s.stair.forEach(function (r) { if (X >= r[0] && X < r[1]) b = Math.min(b, side ? r[1] - 1 - X : X - r[0]); }); return b; }

  // ---------- 자리: 시작한 곳의 북쪽에 하나, 그 밖에는 칸마다 하나쯤 ----------
  function make(cx, cy) {
    var k = cx + "," + cy, s = W.st.tier || 0, home = !cx && !cy, a = hash(cx, cy, 11 + s), n; if (HILLS[k] !== undefined) return HILLS[k];
    if (!home && a > 0.86) return (HILLS[k] = null); n = home ? 0 : a < 0.34 ? 0 : a < 0.6 ? 1 : 2; s = SHAPES[n];
    return (HILLS[k] = { x: home ? 0 : cx * CELL - (hash(cx, cy, 12) > 0.5 ? 256 : 0), y: home ? -256 : cy * CELL - (hash(cx, cy, 13) > 0.5 ? 256 : 0), n: n, s: s, f: field(s), g: 0, done: false });
  }
  function look(force) { // 이단 가까이의 언덕만 추려 둠
    if (W.room) return; var x = W.x / P.U, y = W.y / P.U, i, j, h; if (!force && at && Math.abs(at[0] - x) < 60 && Math.abs(at[1] - y) < 60) return; at = [x, y]; near = [];
    for (j = Math.floor((y - 700) / CELL); j <= Math.ceil((y + 900) / CELL); j++) for (i = Math.floor((x - 800) / CELL); i <= Math.ceil((x + 1000) / CELL); i++) { h = make(i, j); if (h) near.push(h); }
    near.sort(function (a, b) { return a.y - b.y; });
  }
  function tall(x, y) { // 도트 자리의 땅 높이
    for (var i = 0; i < near.length; i++) { var h = near[i], f = h.f, a = x - h.x - f.x0, b = y - h.y - f.y0; if (a >= 0 && b >= 0 && a < f.w && b < f.d) { a = f.h[b * f.w + a]; if (a) return a; } } return 0;
  }
  function z(x, y) { return near.length ? tall(Math.round(x / P.U), Math.round(y / P.U)) : 0; }

  // ---------- 걷기 ----------
  var TRY = [0, 0.45, -0.45, 0.9, -0.9, 1.3, -1.3];
  function walk(dx, dy) { // 벼랑이면 옆으로 미끄러짐
    var m = Math.hypot(dx, dy), a = Math.atan2(dy, dx), h = z(W.x, W.y), i, c, s, k; if (!m) return;
    for (i = 0; i < TRY.length; i++) {
      c = Math.cos(a + TRY[i]); s = Math.sin(a + TRY[i]); k = m * Math.cos(TRY[i]);
      if (z(W.x + c * (k + 11), W.y + s * (k + 7)) - h > 8 || z(W.x + c * k, W.y + s * k) - h > 8) continue;
      W.x += c * k; W.y += s * k; return;
    }
  }
  function ease(o, to, v, dt) { if (o.hz === undefined) o.hz = to; else o.hz += Math.max(-v * dt, Math.min(v * dt, to - o.hz)); }
  function soft(o, to, k, dt) { if (o.hz === undefined) o.hz = to; else o.hz += (to - o.hz) * Math.min(1, k * dt); }
  function step(dt) {
    if (!W || !P.on) return; look(); var g = z(W.x, W.y), S, i, f, m;
    if (g > W.z) { W.z = Math.min(g, W.z + 260 * dt); W.vz = 0; }
    else if (W.z - g < 4) { W.z = g; W.vz = 0; }
    else { W.vz += 900 * dt; W.z = Math.max(g, W.z - W.vz * dt); if (W.z === g) { land(); W.vz = 0; } }
    W.gz = g; W.cz += (W.z - W.cz) * (1 - Math.exp(-dt * 6));
    for (i = 0; i < W.foes.length; i++) { // 원귀: 벼랑 앞에서 미리 떠오름
      f = W.foes[i]; m = Math.hypot(W.x - f.x, W.y - f.y) || 1; g = Math.max(z(f.x, f.y), z(f.x + (W.x - f.x) / m * 24, f.y + (W.y - f.y) / m * 24)); f.climb = f.hz !== undefined && g - f.hz > 8; ease(f, g, g > f.hz ? 110 : 150, dt);
    }
    W.pets.forEach(function (p) { ease(p, z(p.x, p.y), 240, dt); });
    W.shots.concat(W.bad).forEach(function (s) { soft(s, z(s.x, s.y + 18), 9, dt); });
    S = H.arts.state(); S.T.forEach(function (t) { soft(t, z(t.x, t.y), 9, dt); });
    S = H.sword.state().SW; if (S) S.L.forEach(function (s) { soft(s, s.m === "home" || s.m === "none" ? W.z : z(s.x, s.y + 18), 16, dt); });
    S = H.parade.state(); if (S) S.L.forEach(function (s) { soft(s, z(s.x, s.y), 16, dt); });
    S = H.storm.state(); if (S) S.L.forEach(function (s) { soft(s, z(s.x, s.y), 9, dt); }); S = H.cage.state(); if (S) soft(S, z(S.x, S.y), 9, dt);
    W.gems.forEach(function (q) { if (q.go) soft(q, W.z, 12, dt); }); W.loot.forEach(function (q) { if (q.go) soft(q, W.z, 12, dt); });
  }
  function land() { // 뛰어내려 쿵
    if (W.vz < 130) return; var i, a, k = Math.min(1.4, W.vz / 270); H.sfx.land(k); H.fx.shake(3 * k); H.buzz(12);
    for (i = 0; i < 14; i++) { a = i / 14 * Math.PI * 2; W.fx.push({ k: "dot", x: W.x + Math.cos(a) * 9, y: W.y + Math.sin(a) * 5, vx: Math.cos(a) * 95 * k, vy: Math.sin(a) * 48 * k - 14, c: W.st.c, t: 0, max: 0.34, r: 3, hz: W.z }); }
  }

  // ---------- 그림에 쓰는 것 ----------
  function of(o) { // 그 자리의 높이. x 가 없으면 이단 둘레의 것
    if (!W || !near.length || !P.on || o.pts) return 0; if (o === W) return W.z;
    if (o.hz !== undefined) return o.hz; if (o.b) return (o.hz = z(o.b[0], o.gy === undefined ? o.b[1] + 18 : o.gy)); if (o.x === undefined || o.own) return W.z;
    return (o.hz = Math.abs(o.x - W.x) < 1 && Math.abs(o.y - W.y) < 100 ? W.z : z(o.x, o.y + 18));
  }
  function up(h, fn) { var o = P.oy; P.oy -= Math.round(h); fn(); P.oy = o; }
  function lifted(fn) { return function (o) { up(of(o), function () { fn(o); }); }; }
  // 앞에 선 언덕에 가리는 줄 찾기: x, y = 발 자리(세상) · hw = 그림 반 폭(도트)
  function mask(X, Y, h, hw) {
    var x = Math.round(X / P.U) - hw, y = Math.round(Y / P.U), n = hw * 2, i, j, any = false, r = y - Math.max(h, tall(x + hw, y)), k, f, a, b, v, u, e, z, M, c;
    for (i = 0; i < near.length; i++) {
      k = near[i]; f = k.f; a = x - k.x - f.x0; b = Math.max(0, y + 1 - k.y - f.y0); if (a >= f.w || a + n <= 0 || b >= f.d) continue;
      z = k.y + f.y0; u = Math.min(901, r - 8 - z); M = f.m; e = Math.min(f.w, a + n); c = b * f.w;
      for (j = Math.max(0, a); j < e; j = (j | 15) + 1) { // j = 언덕 안의 세로줄. 묶음에 가릴 것이 없으면 통째로 건너뜀
        if (f.lo[b * f.bw + (j >> 4)] >= u) continue;
        for (var q = j, q1 = Math.min(e, (j | 15) + 1); q < q1; q++) { v = M[c + q]; if (v >= u) continue; if (!any) { any = true; COL.fill(9999, 0, n); } v += z; if (v < COL[q - a]) COL[q - a] = v; }
      }
    }
    return any;
  }
  function body(X, Y, h, hw, fn, ghost) { // 몸 하나: 높이만큼 들어 그리고, 앞 언덕에 가린 곳은 잘라 냄 (ghost = 가린 곳에 비치는 그림)
    if (!near.length || !P.on) return fn(); hw = Math.min(190, hw);
    if (!mask(X, Y, h, hw)) return up(h, fn);
    var g = P.q, n = hw * 2, x = Math.round(X / P.U) - hw + P.ox, i, j, lo, top = Math.round(Y / P.U) - Math.round(h) - hw * 3, seen = false; if (ghost) up(h, ghost);
    for (i = hw >> 1; i < n - (hw >> 1); i++) if (COL[i] > top) { seen = true; break; } if (!seen && ghost) return; // 통째로 가렸으면 비치는 그림만
    g.save(); g.beginPath(); for (i = 0; i < n; i = j) { lo = COL[i]; for (j = i + 1; j < n && Math.abs(COL[j] - COL[i]) < 3; j++) if (COL[j] < lo) lo = COL[j]; g.rect(x + i, -400, j - i, Math.min(P.h, lo + P.oy) + 400); } g.clip(); up(h, fn); g.restore(); // 높이 차이가 2도트 안이면 한 칸으로 묶음
  }
  function hid(X, Y) { return near.length && P.on && mask(X, Y, of({ x: X, y: Y - 18 }), 3); } // 작은 것(혼 조각 · 장비)이 언덕 뒤에 있나
  function draw() { // 바닥 바로 다음에
    var T = P.land.at(W); near.forEach(function (h) {
      var f = h.f, x = h.x + f.x0 + P.ox, y = h.y + f.y0 - f.top + P.oy; if (x > P.w || y > P.h || x + f.w < 0 || y + f.d + f.top < 0) return; P.q.drawImage(bake(h.s, h.n, T), x, y);
    });
  }
  function things(W, L, T) { // 언덕 위에 놓인 것
    near.forEach(function (h) { H.seal.stand(h, L); h.s.set.forEach(function (t, i) { P.land.put(W, L, T, t[0], h.x + t[1], h.y + t[2], "h" + h.x + "," + h.y + i); }); });
  }
  function free(x, y) { // 볼거리를 놓아도 되는 평평한 자리인가 (도트)
    if (H.room.near(x, y)) return false; for (var i = 0; i < near.length; i++) { var h = near[i], f = h.f; if (x > h.x + f.x0 - 34 && x < h.x + f.x0 + f.w + 34 && y > h.y + f.y0 - 6 && y < h.y + f.y0 + f.d + 26) return false; } return true;
  }
  H.hill = {
    reset: function (w) { W = w; W.z = W.vz = W.gz = W.cz = 0; HILLS = {}; near = []; at = null; if (P.on) look(true); }, warm: function (st) { var T = P.land.at({ st: st }); SHAPES.forEach(function (s, i) { bake(s, i, T); }); },
    off: function () { near = []; W.z = W.vz = W.gz = W.cz = 0; }, step: step, walk: walk, z: z, tall: tall, of: of, up: up, lifted: lifted, body: body, hid: hid, draw: draw, things: things, free: free, bake: bake, near: function () { return near; }, SHAPES: SHAPES
  };
})();
