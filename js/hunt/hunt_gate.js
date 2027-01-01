/**
 * 이계의 문 (hunt_gate) — 수련을 시작할 때: 명상 → 촛불이 꺼지고 암전 → 뒤에서 이계의 문이 열림 → 빨려 들어감 → 착지
 * - 작은 도트 화면(H.px.q)에 그려서 정수배로 키움. 전투 규칙 · 시간과는 상관없음 (끝난 뒤에 전투가 시작됨)
 * - 처음 한 번은 전부, 그 뒤 준비 화면에서 다시 시작하면 문이 열리는 데부터. 누르면 바로 넘어감
 */
(function () {
  var H = window.GangsiHunt, P = H.px, TAU = Math.PI * 2, T = 0, said = 0, done = null, seen = false, born = 0, bits = [], tun = null, out = null, PAT = {};
  // 때 (초)
  var OUT = [1.5, 1.95, 2.4], DARK = 2.5, SLIT = 3.6, GATE = 3.95, OPEN = 5, EYE = 5.45, PULL = 6.1, IN = 7.35, HIT = 8.45, END = 8.75;
  var CANDLE = [[70, 12], [97, -3], [119, -17]], B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var CUES = [[0.35, "breath"], [1.5, "puff"], [1.95, "puff"], [2.4, "puff"], [2.95, "heart"], [3.6, "slit"]].concat([0, 1, 2, 3].map(function (i) { return [GATE + 0.1 + i * 0.17, "sign", i]; }), [[OPEN, "door"], [EYE, "eye"], [PULL - 0.1, "pull"], [HIT, "land"]]);

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function part(a, b) { return clamp((T - a) / (b - a)); }
  function soft(v) { return v * v * (3 - 2 * v); }
  function box(c, x, y, w, h) { P.q.fillStyle = c; P.q.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  // ---------- 점무늬 어둠: k = 0(안 보임) ~ 16(꽉 참) ----------
  function veil(c, k) {
    k = Math.round(clamp(k) * 16); if (!k) return; if (k > 15) { box(c, 0, 0, P.w, P.h); return; }
    var key = c + k; P.q.fillStyle = PAT[key] || (PAT[key] = P.q.createPattern(P.paint("veil" + key, 4, 4, function (g) { g.fillStyle = c; for (var i = 0; i < 16; i++) if (B4[i] < k) g.fillRect(i & 3, i >> 2, 1, 1); }), "repeat")); P.q.fillRect(0, 0, P.w, P.h);
  }

  // ---------- 명상하는 방 ----------
  function room(cx, fy) {
    P.q.drawImage(P.paint("room" + P.w + "x" + P.h, P.w, P.h, function (g) {
      var x, y, k, i, top = fy - 30, b = function (c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); };
      b("#1b1322", 0, 0, P.w, top); for (y = 0; y < top; y += 3) for (x = (y * 7) % 11; x < P.w; x += 11) b("#211829", x, y, 2, 1);
      // 창호문 넷: 달빛이 비침
      for (k = -3; k <= 2; k++) {
        var x0 = cx + k * 66 + 2, h = 150, y0 = top - h - 2; b("#0c0710", x0 - 2, y0 - 2, 66, h + 4); b("#4a2c2a", x0 - 1, y0 - 1, 64, h + 2); b("#6a4236", x0 - 1, y0 - 1, 64, 1); b("#6a4236", x0 - 1, y0 - 1, 1, h + 2);
        b(k === -1 || k === 0 ? "#4d5c8c" : "#36406a", x0 + 4, y0 + 4, 54, h - 34);
        for (y = 0; y < h - 34; y++) for (x = 0; x < 54; x++) { var d = Math.hypot(x0 + 4 + x - cx, y0 + 4 + y - (top - 112)) / 96; if (1 - d > B4[(y & 3) * 4 + (x & 3)] / 16) b(d < 0.33 ? "#a9bbe0" : "#7286b8", x0 + 4 + x, y0 + 4 + y, 1, 1); }
        for (i = 0; i < 7; i++) b("#3a2224", x0 + 4 + i * 9, y0 + 4, 1, h - 34); [8, 13, 18, 52, 57, 62, 98, 103, 108].forEach(function (v) { b("#3a2224", x0 + 4, y0 + 4 + v, 54, 1); });
        b("#3a2224", x0 + 5, y0 + h - 25, 52, 21); b("#54332e", x0 + 7, y0 + h - 23, 48, 17);
      }
      // 마루
      b("#5a3830", 0, top, P.w, 2); b("#2a1820", 0, top + 2, P.w, P.h - top);
      for (y = top + 3, i = 0; y < P.h; i++) { var hh = 5 + i * 2; b("#38222a", 0, y, P.w, hh - 1); b("#4a2e30", 0, y, P.w, 1); for (x = (i * 53) % 90 - 90; x < P.w; x += 90 + i * 6) b("#1d1018", x, y, 1, hh - 1); for (x = (i * 31) % 37; x < P.w; x += 37) b("#422830", x, y + 2 + i % 3, 14, 1); y += hh; }
      // 방석
      g.fillStyle = "#120a14"; P.ring(g, cx, fy - 4, 0, 60, 0.3); g.fillStyle = "#5c2038"; P.ring(g, cx, fy - 6, 0, 58, 0.28); g.fillStyle = "#8a3348"; P.ring(g, cx, fy - 8, 0, 55, 0.25); g.fillStyle = "#c98a4a"; P.ring(g, cx, fy - 8, 48, 50, 0.25);
    }), 0, 0);
  }
  function gloom(cx, y, r, key) { // 촛불이 닿는 데만 보이고 나머지는 점무늬로 어두워짐
    P.q.drawImage(P.paint("gloom" + key + P.w + "x" + P.h, P.w, P.h, function (g) {
      var I = g.createImageData(P.w, P.h), d = I.data, i = 0, X, Y; for (Y = 0; Y < P.h; Y++) for (X = 0; X < P.w; X++, i += 4) { var v = Math.hypot(X - cx, (Y - y) * 1.1) / r, a = Math.floor(clamp((v - 0.35) / 0.65) * 5 + B4[(Y & 3) * 4 + (X & 3)] / 16) / 5; d[i] = 5; d[i + 1] = 3; d[i + 2] = 14; d[i + 3] = Math.min(1, a) * 250; } g.putImageData(I, 0, 0);
    }), 0, 0);
  }

  // ---------- 이계 소용돌이: 각도 · 깊이 표를 한 번 만들어 두고 색만 돌림 ----------
  function tunnel() {
    if (tun && tun.w === P.w && tun.h === P.h) return tun;
    var w = P.w, h = P.h * 2, A = new Uint8Array(w * h), D = new Uint8Array(w * h), M = new Uint8Array(w * h), i = 0, x, y, tex = new Uint8Array(256 * 256), pal = [[8, 6, 26], [22, 16, 60], [48, 34, 112], [30, 88, 138], [38, 158, 172], [104, 222, 214], [214, 255, 246], [255, 255, 255]], C = new Uint32Array(8);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++, i++) { var dx = x + 0.5 - w / 2, dy = y + 0.5 - h / 2, r = Math.hypot(dx, dy); A[i] = Math.floor((Math.atan2(dy, dx) / TAU + 1) * 256) & 255; D[i] = Math.floor(Math.log(r + 3) * 42) & 255; M[i] = Math.min(255, Math.floor(150 / (1 + r * 0.05)) + B4[(y & 3) * 4 + (x & 3)] * 2); }
    var one = function (a, d) { var t = a / 256 * TAU, u = d / 256 * TAU; return 0.5 + 0.26 * Math.sin(t * 3 + u * 2) + 0.16 * Math.sin(t * 7 - u * 3 + 1.3 * Math.sin(u * 2)) + 0.14 * Math.sin(t * 13 + u * 5 + 2 * Math.sin(t * 2)); };
    for (var d = 0; d < 256; d++) for (var a = 0; a < 256; a++) tex[d * 256 + a] = Math.floor(Math.pow(clamp(one(a, d)), 1.5) * 172);
    pal.forEach(function (c, k) { C[k] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]; });
    return (tun = { w: w, h: P.h, A: A, D: D, M: M, tex: tex, C: C, I: P.q.createImageData(P.w, P.h) });
  }
  function swirl(x0, y0, x1, y1, cy, t, cx) { // 네모 안에만, 가운데(cx, cy)로 빨려 드는 소용돌이 (cx 가 없으면 화면 가운데)
    var u = tunnel(), sx = cx === undefined ? 0 : (P.w >> 1) - Math.round(cx); x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(P.w, Math.round(x1)); y1 = Math.min(P.h, Math.round(y1)); if (x1 <= x0 || y1 <= y0) return;
    var w = x1 - x0, h = y1 - y0, I = u.I, d = new Uint32Array(I.data.buffer), i, x, y, up = u.h - Math.round(cy), dt = Math.floor(t * 95) & 255, at = Math.floor(t * 26) & 255;
    for (y = y0; y < y1; y++) { var row = Math.max(0, Math.min(u.h * 2 - 1, y + up)) * u.w + x0 + sx; i = y * P.w + x0; for (x = 0; x < w; x++, i++, row++) { var dd = u.D[row], v = (u.tex[((dd + dt) & 255) * 256 + ((u.A[row] + dd + at) & 255)] + u.M[row]) >> 5; d[i] = u.C[v > 7 ? 7 : v]; } }
    P.q.putImageData(I, 0, 0, x0, y0, w, h);
  }

  // ---------- 문 ----------
  function spr(name, x, y, z, a) { var r = window.GangsiPxData.chars.gate[name]; if (a !== undefined) P.q.globalAlpha = a; P.q.drawImage(P.img("gate"), r[0], r[1], r[2], r[3], Math.round(x), Math.round(y), Math.round(r[2] * z), Math.round(r[3] * z)); P.q.globalAlpha = 1; }
  function leaf(side, hx, y, z, turn) { // 경첩(hx)을 두고 안쪽으로 돌아가는 문짝: 세로줄마다 따로 그려서 비스듬하게
    var r = window.GangsiPxData.chars.gate[side < 0 ? "doorL" : "doorR"], c = Math.cos(turn), s = Math.sin(turn), W = Math.max(2, Math.round(56 * z * c)), im = P.img("gate"), i;
    for (i = 0; i < W; i++) {
      var u = (i + 0.5) / W, sx = Math.min(55, Math.floor(u * 56)), k = 1 - u * s * 0.24, h = Math.round(130 * z * k), yy = Math.round(y + 130 * z * (1 - k) * 0.5), x = side < 0 ? hx + i : hx - 1 - i;
      P.q.drawImage(im, r[0] + (side < 0 ? sx : 55 - sx), r[1], 1, r[3], x, yy, 1, h);
      if (s > 0.05) { P.q.fillStyle = "rgba(6,4,20," + (Math.round(s * (0.75 - u * 0.45) * 8) / 8) + ")"; P.q.fillRect(x, yy, 1, h); }
    }
    if (s > 0.05) box("#d8fff4", side < 0 ? hx + W - 1 : hx - W, y + 130 * z * s * 0.12, 1, 130 * z * (1 - s * 0.24));
  }
  function spill(cx, y, open) { // 문틈에서 쏟아지는 빛: 이계의 돌바닥이 그만큼만 보임
    var im = P.img("floor"), q = P.q, w0 = 56 * open, yy, n = P.h - y; if (open <= 0) return;
    for (yy = 0; yy < n; yy++) { var hw = Math.round(w0 + yy * 0.62 * open), f = 1 - yy / n, sy = Math.floor(yy * 1.5) % 256; q.globalAlpha = Math.ceil(f * 6) / 6; q.drawImage(im, 128 - Math.min(128, hw), sy, Math.min(256, hw * 2), 1, cx - hw, y + yy, hw * 2, 1); }
    q.globalCompositeOperation = "lighter"; for (yy = 0; yy < n; yy++) { var h2 = Math.round(w0 + yy * 0.62 * open); q.globalAlpha = Math.ceil((1 - yy / n) * 5) / 5 * 0.34; q.fillStyle = "#2ea7ac"; q.fillRect(cx - h2, y + yy, h2 * 2, 1); if (yy < 90) { q.globalAlpha *= Math.ceil((1 - yy / 90) * 6) / 6; q.fillStyle = "#6fe0d6"; q.fillRect(cx - (h2 >> 1), y + yy, h2, 1); } }
    q.globalAlpha = 1; q.globalCompositeOperation = "source-over";
  }

  // ---------- 알갱이 (연기 · 바람 · 부적) ----------
  function puff(x, y) { for (var i = 0; i < 9; i++) bits.push({ k: "smoke", x: x + Math.random() * 3 - 1.5, y: y - i * 1.4, vx: (Math.random() - 0.5) * 7, vy: -14 - Math.random() * 16, t: -i * 0.03, max: 0.9 + Math.random() * 0.5 }); }
  function wind(cx, cy, dt) { // 문 쪽으로 빨려 드는 빛줄기와 부적
    if (T > IN || Math.random() > dt * 70) return; var a = Math.random() * TAU, r = Math.max(P.w, P.h) * (0.45 + Math.random() * 0.3), paper = Math.random() < 0.3;
    bits.push({ k: paper ? "paper" : "ray", a: a, r: r, r0: r, cx: cx, cy: cy, v: 150 + Math.random() * 160, t: 0, max: 3, c: ["#6fe0d6", "#d8fff4", "#8c7ae0"][bits.length % 3] });
  }
  function flow(dt) {
    var q = P.q; bits = bits.filter(function (p) {
      p.t += dt; if (p.t < 0) return true; if (p.t > p.max) return false;
      if (p.k === "smoke") { p.x += p.vx * dt + Math.sin(p.t * 9 + p.y * 0.2) * 0.25; p.y += p.vy * dt; q.globalAlpha = 1 - Math.floor(p.t / p.max * 4) / 4; box("#8d86a6", p.x, p.y, 2, 2); q.globalAlpha = 1; return true; }
      p.v += 620 * dt; p.r -= p.v * dt; p.a += dt * 1.5; if (p.r < 6) return false;
      var c = Math.cos(p.a), s = Math.sin(p.a), x = p.cx + c * p.r, y = p.cy + s * p.r;
      if (p.k === "paper") { var tw = Math.floor(p.t * 10 + p.a) & 3, ww = [9, 6, 3, 6][tw]; box("#3a1410", x - (ww >> 1) - 1, y - 8, ww + 2, 16); box(tw === 2 ? "#c98a3a" : "#ffe08a", x - (ww >> 1), y - 7, ww, 14); if (ww > 3) { box("#c2281f", x - (ww >> 1) + 1, y - 6, ww - 2, 1); box("#c2281f", x, y - 3, 1, 7); box("#c2281f", x - 1, y - 1, 3, 1); } }
      else { q.fillStyle = p.c; P.line(q, x, y, x + c * Math.min(26, p.v * 0.045), y + s * Math.min(26, p.v * 0.045), 1); }
      return true;
    });
  }

  // ---------- 이단 ----------
  function idan(name, x, y, z, rim) { // rim = 등 뒤 빛에 테두리가 빛나는 정도
    var o = { sx: z, sy: z }, k; if (rim) { P.q.globalAlpha = Math.ceil(rim * 4) / 4; [[-1, -1], [1, -1], [0, -2], [-1, 0], [1, 0]].forEach(function (d) { P.chr("gate", name, x + d[0], y + d[1], { sx: z, sy: z, c: "#8cf0e2" }); }); P.q.globalAlpha = 1; }
    P.chr("gate", name, x, y, o); if (rim) { k = { sx: z, sy: z, c: "#0a0a2a" }; P.q.globalAlpha = 0.34; P.chr("gate", name, x, y, k); P.q.globalAlpha = 1; }
  }

  // ---------- 장면 ----------
  function sit() { // 촛불 앞 명상
    var cx = P.w >> 1, fy = Math.round(P.h * 0.5) + 74, live = OUT.filter(function (t) { return T < t; }).length, br = Math.round(Math.sin(T * 2.6) * 0.9), q = P.q; room(cx, fy);
    [0.55, 1.35, 2.15].forEach(function (t) { var u = (T - t) / 1.1; if (u > 0 && u < 1) { q.globalAlpha = Math.ceil((1 - u) * 4) / 4 * 0.7; q.fillStyle = "#ffd98a"; P.ring(q, cx, fy - 6, 30 + u * 96, 31.5 + u * 96, 0.34); q.globalAlpha = 1; } });
    var put = function (i) { [-1, 1].forEach(function (s) { var on = T < OUT[i], x = cx + s * CANDLE[i][0], y = fy + CANDLE[i][1]; P.chr("gate", "candle" + (on ? (Math.floor(T * 9) + i + (s > 0 ? 2 : 0)) & 3 : 4), x, y); if (on) P.light("255,170,80", x, y - 36, 30 + (Math.floor(T * 7 + i) & 1) * 3, 0.5); }); };
    put(2); put(1); q.fillStyle = "#120a14"; idan("sit", cx, fy + br, 1); put(0);
    if (live) P.light("255,176,96", cx, fy - 40, 60 + live * 22, 0.16 + live * 0.05); gloom(cx, fy - 44, [96, 128, 160, 196][live], "" + live);
    veil("#04020a", Math.max(1 - T / 0.5, part(DARK, DARK + 0.45)));
  }
  function gate(dt) { // 암전 속의 문
    var q = P.q, cx = P.w >> 1, base = Math.round(P.h * 0.5) + 58, zoom = Math.max(P.w / 104, P.h / 118) * 1.08, zu = part(PULL + 0.3, IN), z = 1 + (zoom - 1) * zu * zu * zu, open = soft(part(OPEN, OPEN + 1.15));
    // 문 구멍: 200×214 그림 속 (44, 66)~(156, 196). 당겨질수록 구멍 가운데가 화면 가운데로
    var hy = base - 83 + (P.h / 2 - (base - 83)) * soft(zu), jolt = T > OPEN && T < PULL + 0.4 ? Math.round(Math.sin(T * 71) * (1.6 - part(OPEN, PULL) * 0.9)) : 0, gx = cx - 100 * z + jolt, gy = hy - 131 * z, floorY = Math.round(gy + 213 * z), k, i;
    box("#04020a", 0, 0, P.w, P.h);
    if (T > GATE) {
      if (floorY < P.h) spill(cx + jolt, floorY - 2, open);
      if (open > 0) { P.light("60,200,205", cx, hy, 150 + Math.floor(T * 8) % 2 * 6, 0.5 * open, 1); swirl(gx + 44 * z, gy + 66 * z, gx + 156 * z, gy + 196 * z, hy, T * (0.7 + zu * 0.5)); }
      var turn = open * 1.38; if (open < 1 || z < 3) { leaf(-1, Math.round(gx + 44 * z), gy + 66 * z, z, turn); leaf(1, Math.round(gx + 156 * z), gy + 66 * z, z, turn); }
      spr("frame", gx, gy, z);
      // 괘가 아래에서부터 하나씩 켜짐
      for (i = 0; i < 4; i++) { k = T - (GATE + 0.1 + i * 0.17); if (k > 0) [36, 164].forEach(function (x) { var y = gy + ([180, 146, 110, 76][i] + 1) * z; P.light("110,235,220", Math.round(gx + x * z), Math.round(y), Math.round((k < 0.18 ? 26 : 15) * Math.min(2, z)), k < 0.18 ? 1 : 0.5); }); }
      if (open < 0.12) P.light("80,225,215", cx, Math.round(gy + 129 * z), 46 + (Math.floor(T * 6) & 1) * 4, 0.3 + 0.5 * part(GATE + 0.75, OPEN)); // 문 가운데 태극
      var show = part(GATE, GATE + 0.75); if (show < 1) { veil("#04020a", 1 - show); }
    }
    // 어둠을 가르는 빛줄기 하나
    var s1 = part(SLIT, SLIT + 0.35), sl = T < OPEN + 0.25 ? (T > GATE + 0.3 ? 1 - part(GATE + 0.3, GATE + 0.8) * 0.45 : 1) : 0;
    if (s1 > 0 && sl > 0) { var hh = Math.round(65 * soft(s1)); q.globalAlpha = sl; box("#1f94a0", cx - 2, hy - hh, 4, hh * 2); box("#d8fff4", cx - 1, hy - hh + 2, 2, Math.max(0, hh * 2 - 4)); q.globalAlpha = 1; P.light("120,245,230", cx, Math.round(hy), 30 + Math.round(26 * (1 - part(SLIT, SLIT + 0.6))), 0.8 * sl); }
    if (T > OPEN + 0.5) wind(cx, hy, dt); flow(dt);
    // 이단: 앉음 → 눈 뜸 → 떠오름 → 돌아서며 빨려 듦
    if (T > GATE - 0.1) {
      var fy = base + 42, up = soft(part(PULL - 0.35, PULL + 0.45)), go = part(PULL + 0.45, IN - 0.05), g2 = go * go, y = fy - up * 26 + Math.round(Math.sin(T * 9) * up * 1.5), x = cx, sz = 1 - g2 * 0.72, nm = T < EYE ? "sit" : go > 0.04 ? "back" : "wake", mid = y - 57; mid += (hy - mid) * soft(go); y = Math.round(mid + 57 * sz);
      if (go <= 0 && open > 0) { q.globalAlpha = 0.6 * open; box("#04030c", cx - 36, fy - 8, 72, 6); for (i = 0; i < P.h - fy; i += 1) { q.globalAlpha = Math.max(0, Math.ceil((1 - i / 90) * 5) / 5) * 0.55 * open * (1 - up * 0.5); if (i < 90) box("#04030c", cx - 38 - i * 0.3, fy - 2 + i, 76 + i * 0.6, 1); } q.globalAlpha = 1; }
      if (T < OPEN) { q.globalAlpha = part(GATE, GATE + 0.6) || 0.01; P.chr("gate", "sit", x, y, { c: "#0c0a26" }); q.globalAlpha = part(GATE + 0.7, OPEN) * 0.55; idanRim(x, y); q.globalAlpha = 1; } else idan(nm, x, y, sz, 0.3 + open * 0.7);
      var e = T - EYE; if (e > 0 && e < 0.36) { [-12, 12].forEach(function (d) { P.light("170,255,240", cx + d, y - 83, 12, 0.7 * (1 - e / 0.36)); var L = Math.round(11 * (1 - e / 0.36)); box("#ffffff", cx + d - L, y - 84, L * 2 + 1, 1); box("#ffffff", cx + d, y - 84 - (L >> 1), 1, L + 1); }); }
    }
  }
  function idanRim(x, y) { [[-1, -1], [1, -1], [0, -2]].forEach(function (d) { P.chr("gate", "sit", x + d[0], y + d[1], { c: "#45c2c4" }); }); P.q.globalAlpha = 1; P.chr("gate", "sit", x, y, { c: "#0c0a26" }); }
  function fall() { // 소용돌이 속으로
    var q = P.q, cx = P.w >> 1, cy = P.h >> 1, u = part(IN, HIT), i, m = Math.max(P.w, P.h); swirl(0, 0, P.w, P.h, P.h / 2, T * 1.2 + u * u * 0.9);
    for (i = 0; i < 4; i++) { var f = (u * 1.7 + i / 4) % 1, r = 12 * Math.pow(m / 10, f); q.globalAlpha = Math.min(1, f * 4) * 0.85; q.fillStyle = i & 1 ? "#d8fff4" : "#b9a6ff"; P.gua(q, cx, cy, r, Math.max(2, r * 0.09), Math.max(2, r * 0.17), T * (i & 1 ? 1.1 : -0.9) + i, 1, Math.max(1, Math.round(r / 34))); }
    q.globalAlpha = 1; var z = 0.62 - u * 0.4, w = Math.sin(T * 7) * 6 * (1 - u); P.chr("gate", "back", Math.round(cx + w), Math.round(cy + 57 * z + Math.cos(T * 5) * 3), { sx: z, sy: z, rot: Math.round(Math.sin(T * 5) * 2) * 0.12 });
    var b = part(HIT - 0.22, END); if (b > 0) { var R = Math.round(6 + Math.hypot(P.w, P.h) * 0.62 * b * b); P.light("190,255,245", cx, cy, 60, 0.9); P.taeguk(q, cx, cy, R, T * 5, "#f4fffb", "#0f3a4c", 1); q.fillStyle = "#8cf0e2"; P.ring(q, cx, cy, R, R + 3, 1); }
    veil("#8cf0e2", part(HIT, HIT + 0.12) * 0.7); veil("#071526", part(HIT + 0.1, END - 0.02));
  }

  function end() { var f = done; done = null; H.gate.on = false; bits = []; seen = true; out = performance.now(); if (f) f(); }
  H.gate = {
    on: false, kit: { swirl: swirl, leaf: leaf, soft: soft, veil: veil }, out: function () { out = performance.now(); }, // 차원문(hunt_room.js)이 씀
    ready: function () { var m = P.img("gate"); return P.on && !P.off && m.decode ? m.decode().then(function () { return true; }, function () { return false; }) : Promise.resolve(false); },
    play: function (f) { done = f; T = seen ? OPEN - 0.75 : 0; said = CUES.filter(function (c) { return c[0] < T; }).length; bits = []; born = performance.now(); H.gate.on = true; H.draw.scene(function () { tunnel(); if (T < DARK) { var c = P.w >> 1, f = Math.round(P.h * 0.5) + 74; room(c, f); [96, 128, 160, 196].forEach(function (r, i) { gloom(c, f - 44, r, "" + i); }); } box("#04020a", 0, 0, P.w, P.h); }); },
    skip: function () { if (H.gate.on && performance.now() - born > 350 && T < HIT - 0.25) { T = HIT - 0.24; said = CUES.length - 1; bits = []; } },
    frame: function (dt) {
      T += dt; while (said < CUES.length && T >= CUES[said][0]) { var c = CUES[said++]; H.sfx.gate(c[1], c[2] || 0); if (c[1] === "puff") { var i = OUT.indexOf(c[0]), fy = Math.round(P.h * 0.5) + 74; [-1, 1].forEach(function (s) { puff((P.w >> 1) + s * CANDLE[i][0], fy + CANDLE[i][1] - 34); }); } }
      if (T >= END) { end(); return; }
      H.draw.scene(function () { if (T < DARK + 0.45) { sit(); flow(dt); if (T > DARK + 0.4) bits = []; veil("#04020a", part(DARK, DARK + 0.45)); } else if (T < IN) gate(dt); else fall(); }, T < HIT - 0.4 && T > 0.6 ? "화면을 누르면 건너뛰기" : "");
    },
    // 전투가 시작된 뒤 0.7초: 하얀 빛이 이단에게서 바깥으로 걷히고 발밑에 충격이 퍼짐 (hunt_px.js 의 world 끝에서 부름)
    reveal: function (x, y) {
      if (!out) return; var u = (performance.now() - out) / 700, q = P.q, m = Math.hypot(P.w, P.h); if (u >= 1) { out = null; return; }
      var r = m * 0.75 * u * u; [["#45c2c4", 0.45, 0], ["#d8fff4", 0.9, 10], ["#1f94a0", 1, 15], ["#071526", 1, 30]].forEach(function (c) { q.globalAlpha = c[1]; q.fillStyle = c[0]; P.ring(q, x, y, r + c[2] * (0.4 + u), m * 1.2, 0.86); }); q.globalAlpha = Math.ceil((1 - u) * 5) / 5; q.fillStyle = "#d8fff4"; P.ring(q, x, y, 20 + u * 100, 24 + u * 101, 0.5); q.globalAlpha = 1;
    }
  };
  window.addEventListener("pointerdown", function () { H.gate.skip(); }); window.addEventListener("keydown", function (e) { if (H.gate.on && !e.repeat) H.gate.skip(); });
})();
