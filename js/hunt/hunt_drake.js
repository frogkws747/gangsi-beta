/**
 * 천뢰의 용 그림 (hunt_drake) — 받은 용 그림을 곧게 편 띠(assets/pixel/dragon.webp · tools/dragon_dots.py)를 길을 따라 휘게 놓음
 * - 머리와 앞발은 나는 쪽에 따라 옆 · 위(등) · 아래(정면) 세 그림 가운데 하나, 몸은 옆 그림. 배가 늘 아래로 오게 몸을 한 번 꼬고 그 자리는 꼬인 몸 그림을 씀
 * - 그림 단위 A = 받은 그림의 한 칸 (머리 끝 0 → 꼬리 끝 609). 크기 k = A 한 칸이 몇 도트인지 (보통 0.6, 차원문에서 나올 때는 1)
 * - 점을 하나하나 찍음: 돌려도 흐려지지 않고 색이 그대로
 */
(function () {
  var H = window.GangsiHunt, P = H.px, LEN = 609, NECK = 205, FACE = 160, R = null, SC = [], K0 = 0.6, TW = [215, 325], job = null, POOL = [], XA = new Float32Array(0), YA, XB, YB, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // 띠마다: [시트의 x, y, 폭, 높이, 그림 한 칸이 몇 도트로 줄어 있는지]
  var CELL = { S1: [0, 0, 609, 136, 1], D1: [0, 136, 330, 136, 1], U0: [330, 136, 126, 81, 0.6], D0: [456, 136, 200, 81, 0.6], S0: [0, 272, 365, 81, 0.6] };
  function load() { if (!R) { job = job || loading(); while (!job.next().done); } }
  function* loading() {
    var im = P.img("dragon"), k = document.createElement("canvas"), g, n; k.width = im.naturalWidth; k.height = im.naturalHeight; g = k.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); var A = {};
    for (n in CELL) { var c = CELL[n], d = new Uint32Array(g.getImageData(c[0], c[1], c[2], c[3]).data.buffer), e = new Uint32Array(d.length), lo = new Int16Array(c[2]).fill(999), hi = new Int16Array(c[2]).fill(-1), x, y, v, i;
      for (y = 0; y < c[3]; y++) for (x = 0; x < c[2]; x++) { i = y * c[2] + x; v = d[i]; if (v >>> 24 < 128) { d[i] = 0; continue; } lo[x] = Math.min(lo[x], y); hi[x] = y; e[i] = lit(v); } A[n] = { w: c[2], z: c[4], c: 72 * c[4], d: d, e: e, lo: lo, hi: hi }; yield; }
    R = A;
  }
  function* warm() { if (R) return; job = job || loading(); while (!R && !job.next().done) yield; }
  function len(x, y) { return Math.sqrt(x * x + y * y); }
  function lit(v) { var r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255; r = Math.min(255, r * 1.15 + 34); g = Math.min(255, g * 1.25 + 62); b = Math.min(255, b * 1.3 + 96); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; } // 번개가 지나가는 자리
  function screen(i) { var s = SC[i]; if (!s || s.w !== P.w || s.h !== P.h) { s = SC[i] = { w: P.w, h: P.h, k: document.createElement("canvas"), b: null }; s.k.width = P.w; s.k.height = P.h; s.g = s.k.getContext("2d"); s.I = s.g.createImageData(P.w, P.h); s.d = new Uint32Array(s.I.data.buffer); } return s; }
  function wipe(s) { if (!s.b) return; for (var y = s.b[1]; y <= s.b[3]; y++) s.d.fill(0, y * s.w + s.b[0], y * s.w + s.b[2] + 1); s.g.clearRect(s.b[0], s.b[1], s.b[2] - s.b[0] + 1, s.b[3] - s.b[1] + 1); s.b = null; }
  // 길: L = 화면 도트 자리 [{x, y, d: 지나온 거리, k: 크기, b: 이단 뒤}] 머리부터. o = { k: 머리 크기, t, wave, max: 어디까지 }
  function curve(L, o) {
    if (XA.length < L.length) { i = L.length + 64; XA = new Float32Array(i); YA = new Float32Array(i); XB = new Float32Array(i); YB = new Float32Array(i); }
    var n = L.length, X = XA, Y = YA, i, j, m, r, a, out = [], z = 0, q, A = 0, s = 0, px, py, e, f, l, k, max = o.max || LEN; if (n < 3) return out; for (i = 0; i < n; i++) { X[i] = L[i].x; Y[i] = L[i].y; }
    for (r = 0; r < 2; r++) { var x2 = XB, y2 = YB; for (i = 0; i < n; i++) { x2[i] = X[i]; y2[i] = Y[i]; } for (i = 1; i < n - 1; i++) { m = Math.min(i, n - 1 - i, 7); px = py = 0; for (j = -m; j <= m; j++) { px += x2[i + j]; py += y2[i + j]; } X[i] = px / (m * 2 + 1); Y[i] = py / (m * 2 + 1); } }
    for (i = 0; i < n - 1 && A < max; i++) { e = X[i + 1] - X[i]; f = Y[i + 1] - Y[i]; l = Math.sqrt(e * e + f * f); while (s <= l && l > 0 && A < max) { a = s / l; k = L[i].k + (L[i + 1].k - L[i].k) * a; if (A < NECK) k = o.k; else if (A < NECK + 90) k = o.k + (k - o.k) * (A - NECK) / 90; q = POOL[z] || (POOL[z] = { x: 0.5, y: 0.5, d: 0.5, k: 0.5, b: false, A: 0.5, nx: 0.5, ny: 0.5 }); z++; q.x = X[i] + e * a; q.y = Y[i] + f * a; q.d = L[i].d + (L[i + 1].d - L[i].d) * a; q.k = k; q.b = L[i].b; q.A = A; out.push(q); A += 1 / k; s += 1; } s -= l; }
    n = out.length; if (n < 8) return out; for (i = 0; i < n - 1 && out[i].A < FACE; i++); // 얼굴과 여의주를 쥔 앞발은 휘지 않고 곧게
    a = out[Math.max(0, i - 16)]; f = out[Math.min(n - 1, i + 16)]; e = a.x - f.x; f = a.y - f.y; l = Math.hypot(e, f) || 1; e /= l; f /= l; for (j = 0; j < i; j++) { out[j].x = out[i].x + e * (i - j); out[j].y = out[i].y + f * (i - j); }
    normal(out, 5); if (o.wave) { out.forEach(function (p) { if (p.A < 120) return; var w = Math.sin(o.t * 5.2 - p.A * 0.0245) * Math.min(1, (p.A - 120) / 170) * o.wave; p.x += p.nx * w; p.y += p.ny * w; }); normal(out, 5); }
    return out;
  }
  function normal(o, m) { for (var i = 0, n = o.length; i < n; i++) { var a = o[Math.max(0, i - m)], b = o[Math.min(n - 1, i + m)], dx = b.x - a.x, dy = b.y - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1; o[i].nx = -dy / l; o[i].ny = dx / l; } } // 꼬리 쪽으로 가는 방향의 오른손 쪽 = 그림의 아래(배)
  // o = { side: 머리 쪽의 배 방향(1 = 왼쪽으로 날 때), F: [몸을 꼰 자리의 거리], view: "S|U|D", hot: 번개가 지나가는 A, all: 온몸 번쩍, deep: 길이 끊긴 쪽을 어둠 속으로 흐림 }
  function paint(C, o) {
    if (!R) load(); var s0 = screen(0), s1 = screen(1); wipe(s0); wipe(s1); var n = C.length, i, k, A, sg, F = [], W2 = P.w, H2 = P.h, x0 = [1e9, 1e9], y0 = [1e9, 1e9], x1 = [-1, -1], y1 = [-1, -1]; if (n < 8) return;
    o.F.forEach(function (d) { for (var a = 0; a < n && C[a].d > d; a++); if (a < n) { a = Math.max(C[a].A, NECK + 64); if (F.length && a - F[F.length - 1] < 118) F.pop(); else F.push(a); } }); // 꼬인 자리 (너무 가까운 둘은 서로 지움)
    // 한 조각을 찍음. w = 섞는 정도 (16 이면 모두, 그보다 작으면 도트를 골라서), th = 굵기
    function strip(i, key, dx, sg, w, th) {
      var p = C[i], q = C[i - 1], r = p.k > 0.8 && key !== "U" ? R[key + "1"] : R[key + "0"], k = p.k * th / r.z, col = Math.round((p.A + dx) * r.z); if (col < 0 || col >= r.w || r.hi[col] < 0) return;
      var f = p.b ? 0 : 1, s = f ? s1 : s0, B = s.d, ext = Math.max(Math.abs(r.lo[col] - r.c), Math.abs(r.hi[col] - r.c)) * k, hot = o.all ? 99 : 40 - Math.abs(p.A - o.hot), st = Math.min(1, 0.7 / k), j, y, v;
      if (o.deep && C[n - 1].A < LEN - 8) w = Math.min(w, (n - 1 - i) * 0.62); var m = Math.max(1, Math.ceil((len(q.x - p.x, q.y - p.y) + ext * len(q.nx - p.nx, q.ny - p.ny)) / 0.72));
      for (j = 0; j < m; j++) {
        var u = j / m, bx = p.x + (q.x - p.x) * u, by = p.y + (q.y - p.y) * u, nx = (p.nx + (q.nx - p.nx) * u) * sg * k, ny = (p.ny + (q.ny - p.ny) * u) * sg * k, cc = Math.max(0, Math.min(r.w - 1, Math.round((p.A + (q.A - p.A) * u + dx) * r.z)));
        var S = r.d, rw = r.w, rc = r.c, ya = r.lo[cc], yb = r.hi[cc] + 0.4, xa = bx + nx * (ya - rc), xb = bx + nx * (yb - rc), za = by + ny * (ya - rc), zb = by + ny * (yb - rc), X, Y; if (yb < ya) continue;
        v = Math.max(0, Math.floor(Math.min(xa, xb))); X = Math.min(W2 - 1, Math.ceil(Math.max(xa, xb))); y = Math.max(0, Math.floor(Math.min(za, zb))); Y = Math.min(H2 - 1, Math.ceil(Math.max(za, zb))); if (v > X || y > Y) continue; // 이 줄이 화면 밖이면 건너뜀
        if (v < x0[f]) x0[f] = v; if (X > x1[f]) x1[f] = X; if (y < y0[f]) y0[f] = y; if (Y > y1[f]) y1[f] = Y;
        if (st === 1 && w >= 16 && hot <= 0 && xa >= 0 && xb >= 0 && za >= 0 && zb >= 0 && Math.max(xa, xb) < W2 - 1 && Math.max(za, zb) < H2 - 1) { // 거의 모든 줄이 여기: 화면 안 · 섞지 않음 · 번개 없음 → 재지 않고 바로 찍음
          for (y = ya, v = ya * rw + cc, X = bx - nx * rc, Y = by - ny * rc; y <= yb; y++, v += rw) { var c = S[v]; if (c) B[((Y + ny * y + 0.5) | 0) * W2 + ((X + nx * y + 0.5) | 0)] = c; } continue;
        }
        for (y = ya; y <= yb; y += st) {
          var yr = Math.round(y), px; v = yr * rw + cc; px = S[v]; if (!px) continue; X = Math.round(bx + nx * (y - rc)); Y = Math.round(by + ny * (y - rc)); if (X < 0 || Y < 0 || X >= W2 || Y >= H2 || w < 16 && B4[(Y & 3) * 4 + (X & 3)] >= w) continue;
          B[Y * W2 + X] = hot > 0 && hot > (yr * 37 + cc * 17) % 31 ? r.e[v] : px;
        }
      }
    }
    var half = (TW[1] - TW[0]) / 2; for (i = n - 1; i > 0; i--) { // 꼬리 → 머리
      A = C[i].A; sg = o.side; for (k = 0; k < F.length && A > F[k]; k++) sg = -sg; var head = o.view === "S" ? 0 : (NECK + 9 - A) * 1.1, tw = 0; for (k = 0; k < F.length; k++) if (Math.abs(A - F[k]) < half) { tw = (half - Math.abs(A - F[k])) * 1.1; break; }
      if (head < 16 && tw < 16) strip(i, "S", 0, sg, 16, 1); // 몸 (경계에서는 밑에 깔고 위에 섞음)
      if (tw > 0 && head < 16) strip(i, "D", (TW[0] + TW[1]) / 2 - F[k], k & 1 ? o.side : -o.side, tw, A < 380 ? 1 : Math.max(0.2, 1 - (A - 380) / 260));
      if (head > 0) strip(i, o.view, 0, -o.side, head, 1);
    }
    [s0, s1].forEach(function (s, i) { if (x1[i] < 0) return; s.b = [x0[i], y0[i], x1[i], y1[i]]; s.g.putImageData(s.I, 0, 0, x0[i], y0[i], x1[i] - x0[i] + 1, y1[i] - y0[i] + 1); });
  }
  function show(i) { var s = SC[i], b = s && s.b; if (b) P.q.drawImage(s.k, b[0], b[1], b[2] - b[0] + 1, b[3] - b[1] + 1, b[0], b[1], b[2] - b[0] + 1, b[3] - b[1] + 1); }
  H.drake = { K: K0, LEN: LEN, NECK: NECK, curve: curve, paint: paint, show: show, warm: warm }; // curve 가 돌려준 점들은 다음에 부를 때까지만 쓸 수 있음
})();
