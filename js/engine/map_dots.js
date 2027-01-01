/**
 * 마을 도트 — 마을 사람과 지도를 점 그림으로 그린다. 순수 Canvas 2D
 * - person(im, 키) : 사람 그림을 그 키에 맞는 점 그림으로 한 번만 바꿔 두고 계속 씀 (원래 그림 파일은 그대로 두고, 새로 지어내는 것 없음)
 *                    색 120가지를 고르고 (44가지면 이가 청록색, 모자 띠가 사라짐) → 점마다 가장 많은 색 하나 → 테두리 한 점 진하게. 사람은 지도 한 칸 = 점 하나 (더 굵으면 눈 · 입이 뭉개짐)
 * - map(ctx, …)    : 미리 점으로 바꿔 둔 지도 (지도 두 칸 = 점 하나). 만드는 도구: tools/map_dots.py
 */
(function () {
  var M = window.Moshan || (window.Moshan = {}); M.engine = M.engine || {};
  var Z = 2, N = 120, SHARP = 1.0, FAR = 0.012, made = new WeakMap(), pals = {}, last = 0;

  function read(im) { var c = document.createElement("canvas"); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height); }
  // 점 하나에 들어갈 색: 평균을 내면 눈 · 입이 뭉개지고, 많은 색만 고르면 가는 선이 끊김 → 칸 가운데를 더 세게 보고, 또렷하게 만든 평균색에 가까운 색을 고른다
  function shrink(src, w, h, P) {
    var sw = src.width, sh = src.height, d = src.data, o = new Uint8Array(w * h).fill(255), kx = sw / w, ky = sh / h, idx = new Uint8Array(sw * sh).fill(255), i, j, x, y, k, q, memo = new Uint8Array(262144).fill(255);
    for (i = 0; i < idx.length; i++) if (d[i * 4 + 3] > 110) { q = i * 4; var m = (d[q] >> 2) << 12 | (d[q + 1] >> 2) << 6 | d[q + 2] >> 2; idx[i] = memo[m] === 255 ? memo[m] = near(P, d[q], d[q + 1], d[q + 2]) : memo[m]; }
    var avg = new Float32Array(w * h * 3), votes = [], at, n;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var mx = (x + 0.5) * kx, my = (y + 0.5) * ky, vote = {}, on = 0, all = 0; at = y * w + x; votes[at] = null;
      for (j = Math.floor(my - ky); j <= my + ky; j++) { if (j < 0 || j >= sh) continue; var fy = Math.max(0, 1 - Math.abs(j + 0.5 - my) / ky);
        for (i = Math.floor(mx - kx); i <= mx + kx; i++) { if (i < 0 || i >= sw) continue; var f = fy * Math.max(0, 1 - Math.abs(i + 0.5 - mx) / kx); k = idx[j * sw + i]; all += f; if (k === 255) continue; on += f; q = (j * sw + i) * 4; for (n = 0; n < 3; n++) avg[at * 3 + n] += d[q + n] * f; vote[k] = (vote[k] || 0) + f; } }
      if (!all || on < all * 0.5) continue; for (n = 0; n < 3; n++) avg[at * 3 + n] /= on; for (k in vote) vote[k] /= on; votes[at] = vote;
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      at = y * w + x; if (!votes[at]) continue; var T = [0, 0, 0], c = 0, best = -1, top = -1e9;
      for (j = -1; j < 2; j++) for (i = -1; i < 2; i++) if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h && votes[at + j * w + i]) { c++; for (n = 0; n < 3; n++) T[n] += avg[(at + j * w + i) * 3 + n]; }
      for (n = 0; n < 3; n++) T[n] = avg[at * 3 + n] + (avg[at * 3 + n] - T[n] / c) * SHARP; // 둘레와의 차이를 조금 키워 눈동자 · 입 선을 또렷하게
      for (k in votes[at]) { var C = P[k], far = Math.sqrt((C[0] - T[0]) * (C[0] - T[0]) * 0.3 + (C[1] - T[1]) * (C[1] - T[1]) * 0.59 + (C[2] - T[2]) * (C[2] - T[2]) * 0.11), s = votes[at][k] - far * FAR; if (s > top) { top = s; best = +k; } }
      o[at] = best;
    }
    return o;
  }
  // 색 고르기: 색 상자를 가장 넓은 쪽으로 반씩 나눔
  function pick(px, n) {
    // 상자마다 넓이를 한 번만 재 둔다 (나눌 때마다 전부 다시 재면 색을 늘렸을 때 폰에서 느림)
    function wide(b) { var r = { b: b, s: 0, e: 0 }; if (b.length < 2) return r; for (var e = 0; e < 3; e++) { var lo = 255, hi = 0; for (var k = 0; k < b.length; k++) { var v = b[k][e]; if (v < lo) lo = v; if (v > hi) hi = v; } var s = (hi - lo) * Math.pow(b.length, 0.35); if (s > r.s) { r.s = s; r.e = e; } } return r; }
    var all = [wide(px)], box;
    while (all.length < n) {
      var bi = 0; for (var i = 1; i < all.length; i++) if (all[i].s > all[bi].s) bi = i;
      if (!all[bi].s) break; var ax = all[bi].e, t = all[bi].b.sort(function (a, b) { return a[ax] - b[ax]; }), m = t.length >> 1; all.splice(bi, 1, wide(t.slice(0, m)), wide(t.slice(m)));
    }
    box = all.map(function (r) { return r.b; });
    return box.map(function (b) { var s = [0, 0, 0]; b.forEach(function (c) { s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; }); return s.map(function (v) { return Math.round(v / b.length); }); });
  }
  function near(P, r, g, b) { var k = 0, m = 1e9; for (var i = 0; i < P.length; i++) { var x = P[i][0] - r, y = P[i][1] - g, z = P[i][2] - b, d = x * x * 0.3 + y * y * 0.59 + z * z * 0.2; if (d < m) { m = d; k = i; } } return k; }

  function make(im, h) {
    var src = read(im), w = Math.max(1, Math.round(src.width / src.height * h)), px = [], q, D = src.data;
    var key = (im.src || "").replace(/\?.*/, "").replace(/_\d+\.\w+$/, ""), P = pals[key]; // 걷기 17장은 같은 색을 써야 안 깜빡임
    if (!P) { for (q = 0; q < D.length; q += 12) if (D[q + 3] > 200) px.push([D[q], D[q + 1], D[q + 2]]); P = pals[key] = pick(px, N); }
    var o = shrink(src, w, h, P), c = document.createElement("canvas"); c.width = w; c.height = h; var g = c.getContext("2d"), out = g.createImageData(w, h), E = out.data;
    function on(x, y) { return x >= 0 && y >= 0 && x < w && y < h && o[y * w + x] !== 255; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { if (!on(x, y)) continue; q = (y * w + x) * 4; var C = P[o[y * w + x]], edge = !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && (on(x, y + 1) || y === h - 1)), f = edge ? 0.55 : 1; E[q] = C[0] * f; E[q + 1] = C[1] * f; E[q + 2] = C[2] * f; E[q + 3] = 255; }
    g.putImageData(out, 0, 0); return c;
  }
  function person(im, height) {
    var h = Math.max(4, Math.round(height)), m = made.get(im); if (!m) made.set(im, m = {});
    if (m[h] === undefined && performance.now() - last < 40) return null; // 한꺼번에 여러 명이 나와도 한 장면에 한 명씩만 바꿈 (그동안은 원래 그림)
    if (m[h] === undefined) {
      try { m[h] = make(im, h); } catch (e) { m[h] = null; } // 못 읽으면 원래 그림으로
      last = performance.now(); // 새로 바꿨을 때만 시간을 적는다 (매번 적으면 다음 사람 차례가 안 옴)
    }
    return m[h];
  }
  // 미리 점으로 바꿔 둔 지도(assets/pixel/maps)는 가로 세로 절반 크기 → 두 배로, 번지지 않게 그림. 옛 그림(점 지도를 못 받았을 때)은 1:1
  function map(ctx, im, cx, cy, W, H, mapW) {
    var k = im.width / (mapW || im.width), sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, cx * k, cy * k, W * k, H * k, 0, 0, W, H); ctx.imageSmoothingEnabled = sm;
  }
  // 이단: 명상수련에서 걸어 다니는 도트를 그대로 (assets/pixel/idan.webp · 자리표는 hunt_pxdata.js 의 idan 과 같음). 점 하나 = 지도 두 칸
  var ID = {"cast":[0,0,60,59,30],"down0":[61,0,41,57,20],"down4":[103,0,41,57,20],"up0":[145,0,41,57,20],"up4":[187,0,41,57,20],"side0":[229,0,30,57,15],"side1":[260,0,30,57,15],"side2":[0,60,30,57,15],"side3":[31,60,30,57,15],"side4":[62,60,30,57,15],"side5":[93,60,30,57,15],"side6":[124,60,30,57,15],"side7":[155,60,30,57,15],"side8":[186,60,30,57,15],"side9":[217,60,30,57,15],"side10":[248,60,30,57,15],"side11":[0,118,30,57,15],"side12":[31,118,30,57,15],"side13":[62,118,30,57,15],"side14":[93,118,30,57,15],"side15":[124,118,30,57,15],"side16":[155,118,30,57,15],"front":[186,118,38,57,19],"back":[225,118,31,57,16],"right":[257,118,28,57,14],"down1":[0,176,41,56,20],"down3":[42,176,41,56,20],"down5":[84,176,41,56,20],"down7":[126,176,41,56,20],"up1":[168,176,41,56,20],"up3":[210,176,41,56,20],"up5":[252,176,41,56,20],"up7":[0,233,41,56,20],"down2":[42,233,41,55,20],"down6":[84,233,41,55,20],"up2":[126,233,41,55,20],"up6":[168,233,41,55,20]};
  var sheet = new Image(); sheet.src = "./assets/pixel/idan.webp?v=2";
  function idan(ctx, x, footY, facing, moving, step) { // step: 걸음 한 바퀴(두 걸음) 안에서 어디쯤인지 0~1
    if (!sheet.naturalWidth) return false;
    var side = facing === "left" || facing === "right", n = !moving ? (side ? "side8" : facing === "up" ? "back" : "front") : side ? "side" + Math.floor(step * 17) % 17 : (facing === "up" ? "up" : "down") + Math.floor(step * 8) % 8, r = ID[n];
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(Math.round(x), Math.round(footY)); if (facing === "left") ctx.scale(-1, 1);
    ctx.drawImage(sheet, r[0], r[1], r[2], r[3], -r[4] * Z, -r[3] * Z, r[2] * Z, r[3] * Z); ctx.restore(); return true;
  }
  // 대기 자세: 숨쉬기(윗몸 한 점) · 고개 돌리기(머리 한 점) · 이미 있는 동작 그림(action · action2)을 가끔. 새로 그린 그림은 없음
  // 달리기 · 칼 휘두르기처럼 가만히 서서 하면 이상한 동작은 뺌 (태호 · 소라 · 화랑 …)
  var DO = { park: ["action"], minwoo: ["action"], jisoo: ["action", "left"], han: ["action"], kang: ["action"], soonja: ["action"], chulsoo: ["action"], harin: ["action", "front"], taeho: ["front"], go: ["snap"],
    monk: ["action", "action2"], ranger: ["action", "action2"], couple_f: ["action", "action2"], couple_m: ["action", "action2"], simmani: ["action", "action2"], hiker: ["action2", "action"] };
  // 배추 · 지팡이를 머리 위로 든 그림은 그만큼 키워 그려야 몸 크기가 안 줄어듦
  var TALL = { "chulsoo action": 1.42, "hiker action": 1.18, "soonja action": 1.08, "simmani action": 1.04 };
  function idle(npc, t) {
    var seed = (npc.col || 0) * 1.7 + (npc.row || 0) * 2.3, u = t + seed, L = DO[npc.sprite], long = 11 + seed % 5, turnAt = (u * 0.23) % 1, n = Math.floor(u / long), o = { breath: Math.sin(u * 2.2) > 0.1 ? 1 : 0, turn: turnAt < 0.12 ? -1 : turnAt > 0.5 && turnAt < 0.62 ? 1 : 0, pose: null };
    if (L && u % long < 2.6) { o.pose = L[n % L.length]; o.turn = 0; } return o;
  }
  // 점 그림 찍기: 발은 그대로, 허리 위는 숨 쉴 때 한 점 아래로, 목 위는 고개 돌릴 때 옆으로 한 점
  function put(ctx, c, opt) {
    var w = c.width, h = c.height, x = -(w >> 1), b = opt.breath || 0, v = opt.turn || 0, neck = Math.round(h * (opt.neck || 0.46)), hip = Math.round(h * 0.64);
    ctx.imageSmoothingEnabled = false; if (!b && !v) { ctx.drawImage(c, x, -h); return; }
    ctx.drawImage(c, 0, hip, w, h - hip, x, hip - h, w, h - hip); ctx.drawImage(c, 0, neck, w, hip - neck, x, neck - h + b, w, hip - neck); ctx.drawImage(c, 0, 0, w, neck, x + v, b - h, w, neck);
  }
  M.engine.dots = { idle: idle, put: put, tall: function (id, pose) { return TALL[id + " " + pose] || 1; }, idan: idan, person: person, map: map, src: function (p) { return p.replace("assets/maps/", "assets/pixel/maps/") + (p.indexOf("?") < 0 ? "?" : "&") + "d=2"; } }; // d = 점 지도를 다시 만들 때마다 올림
})();
