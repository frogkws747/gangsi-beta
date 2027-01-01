/**
 * 이계의 땅 (hunt_pxland) — 바닥 빛깔 · 담장과 석상 · 떠다니는 것. 원귀가 진화하는 단(TIERS)마다 다른 곳으로
 * - 전부 지나다닐 수 있는 볼거리. 이단 · 적 · 위험한 자리를 가리면 비쳐 보임 → 싸움은 그대로
 * - 자리는 늘 같음 (칸마다 정해진 셈). 그림: assets/pixel/land.webp · 자리표: hunt_pxdata.js 의 land
 */
(function () {
  var H = window.GangsiHunt, P = H.px, D = window.GangsiPxData, C = 156, FADE = {}, NOW = 0;
  // acc = 틈에서 새는 빛 · tint = 돌 빛깔 · set = 놓이는 것(많이 적을수록 자주) · mote = 떠다니는 것 [모양, 빛깔 둘, 빠르기, 오르는 높이(음수는 내림), 흔들림, 수]
  var LAND = [
    { acc: "69,197,194", tint: [1, 1, 1], set: ["lantern", "lantern", "wall", "cairn", "stele"], mote: ["dot", "150,235,240", "70,170,180", 0.22, 30, 4, 26] },                    // 잔념
    { acc: "70,215,130", tint: [0.82, 1.1, 0.96], set: ["bamboo", "bamboo", "jang", "lantern", "cairn"], mote: ["leaf", "130,230,140", "60,150,90", 0.14, -80, 14, 20] },           // 집념: 대숲과 장승
    { acc: "255,105,170", tint: [1.16, 0.88, 1.06], set: ["lily", "lily", "lily", "stele", "wall", "lantern"], mote: ["petal", "255,150,195", "200,60,120", 0.13, -90, 18, 26] },  // 원념: 피안화 밭
    { acc: "175,100,255", tint: [1.02, 0.86, 1.2], set: ["eye", "eye", "tree", "tree", "lantern"], mote: ["dot", "205,150,255", "110,60,190", 0.1, 44, 20, 24] },                   // 악몽: 눈 달린 바위
    { acc: "255,120,35", tint: [1.24, 0.86, 0.76], set: ["burnt", "burnt", "fire_r", "wall", "cairn"], mote: ["dot", "255,200,90", "240,90,30", 0.34, 90, 10, 34] },                // 업화: 불탄 숲
    { acc: "255,200,75", tint: [1.14, 1, 0.8], set: ["haetae", "haetae", "lantern", "fire_r", "wall"], mote: ["dot", "255,235,150", "210,150,50", 0.18, 34, 5, 24] },               // 쌍혼: 해태 한 쌍
    { acc: "95,245,110", tint: [0.86, 1.08, 0.84], set: ["nachal", "skull", "skull", "fire_g", "tree"], mote: ["dot", "160,255,150", "50,170,80", 0.16, 60, 12, 24] },              // 나찰
    { acc: "255,60,55", tint: [1.26, 0.8, 0.84], set: ["sword", "sword", "flag", "skull", "burnt"], mote: ["ash", "150,120,130", "255,90,70", 0.12, -90, 22, 30] },                 // 수라: 싸움터
    { acc: "190,215,255", tint: [0.96, 1.03, 1.18], set: ["mirror", "munin", "munin", "stele", "lantern"], mote: ["dot", "235,245,255", "140,165,215", 0.1, -100, 16, 34] },       // 염라: 업경대
    { acc: "150,75,255", tint: [0.9, 0.84, 1.28], set: ["chain", "rock", "rock", "eye", "chain"], mote: ["ash", "190,140,255", "90,50,170", 0.1, 80, 6, 26] },                      // 무간: 쇠사슬
    { acc: "255,235,160", tint: [1.12, 1.06, 0.94], set: ["pagoda", "lotus", "lotus", "haetae", "lantern"], mote: ["petal", "255,215,235", "255,235,170", 0.12, -80, 16, 28] }      // 해탈: 석탑과 연꽃
  ];
  var GLOW = { lantern: [0, 48, 0.32, 14], eye: ["165,95,255", 34, 0.3, 24], burnt: ["255,110,40", 40, 0.26, 24], fire_r: ["255,140,50", 62, 0.42, 34], fire_g: ["80,255,130", 62, 0.36, 34], mirror: ["190,215,255", 48, 0.26, 46],
    pagoda: ["255,220,130", 48, 0.26, 34], lotus: ["255,170,210", 34, 0.3, 10], chain: ["150,90,255", 38, 0.24, 38], rock: ["150,90,255", 34, 0.26, 24], lily: ["255,70,110", 30, 0.2, 14] };
  var SH = { tree: 13, burnt: 13, flag: 5, bamboo: 15, lily: 12, lantern: 12, lotus: 1 }, FOOT = { flag: 9 }; // 그림자 넓이 · 발이 가운데가 아닌 것
  var FPS = { eye: 0, fire_r: 9, fire_g: 9, mirror: 5 };
  function hash(a, b, c) { var v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); }
  function at(W) { return W.room && W.room.T || LAND[Math.min(LAND.length - 1, W.st.tier || 0)]; }

  // ---------- 바닥 ----------
  function floor(T) { // 틈의 빛 · 새긴 괘 · 돌을 그 단의 빛깔로 (한 번만 칠해 두고 씀)
    return P.paint("ground" + T.acc, 256, 256, function (g) {
      g.drawImage(P.img("floor"), 0, 0); var I = g.getImageData(0, 0, 256, 256), d = I.data, a = T.acc.split(",").map(Number), t = T.tint, i, v, k;
      for (i = 0; i < d.length; i += 4) {
        v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        if (d[i + 1] > d[i] * 1.8 && d[i + 1] > 45) { k = Math.min(1, v / 165); d[i] = a[0] * k; d[i + 1] = a[1] * k; d[i + 2] = a[2] * k; }
        else for (k = 0; k < 3; k++) d[i + k] = Math.min(255, d[i + k] * t[k]);
      }
      g.putImageData(I, 0, 0); g.fillStyle = "rgba(16,11,34,0.5)"; g.fillRect(0, 0, 256, 256);
    });
  }
  function ground(W) {
    var N = 256, im = floor(at(W)), x, y, x0 = ((P.ox % N) + N) % N - N, y0 = ((P.oy % N) + N) % N - N;
    for (y = y0; y < P.h; y += N) for (x = x0; x < P.w; x += N) P.q.drawImage(im, x, y);
    H.hill.draw();
  }

  // ---------- 서 있는 것 ----------
  function lamp(i, T) { // 석등의 혼불도 그 단의 빛깔로
    return P.paint("lamp" + i + T.acc, 28, 50, function (g) {
      var r = D.fx.lantern[2][i], I, d, k, v, m = P.ramp(T.acc).map(function (c) { return c.match(/\d+/g).map(Number); }); g.drawImage(P.img("fx"), r[0], r[1], r[2], r[3], r[4], r[5], r[2], r[3]);
      I = g.getImageData(0, 0, 28, 50); d = I.data; for (k = 0; k < d.length; k += 4) if (d[k + 3] && d[k + 1] > d[k] + 24) { v = m[Math.min(6, 2 + Math.floor((d[k + 1] + d[k + 2]) / 110))]; d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; } g.putImageData(I, 0, 0);
    });
  }
  function hides(W, x, y, w, h) { // 이 자리(세상 좌표, 발 가운데)의 그림이 무언가를 가리나
    function in_(a, b, m) { return b < y && b > y - h - 6 && Math.abs(a - x) < w / 2 + m; }
    if (in_(W.x, W.y, 14)) return true;
    return W.foes.some(function (f) { return !f.dead && (in_(f.x, f.y, f.r) || (f.act === "ready" && Math.hypot(f.x - x, f.y - y) < (f.boss ? 330 : 200))); }) ||
      W.zones.some(function (z) { return Math.hypot(z.x - x, z.y - (y - h * 0.4)) < z.r + w * 0.6; });
  }
  function put(W, L, T, n, x, y, key, flip) { // 하나 놓기: x, y = 도트 좌표 (발 가운데)
    var lan = n === "lantern", s = lan ? [28, 50] : D.land[n], sx = x + P.ox, up = H.hill.tall(x, y), sy = y + P.oy - up, w = s[0], h = s[1], g = GLOW[n], r = hash(x, y, 9), ft = FOOT[n] || w >> 1, fl = n === "rock" ? 7 + Math.round(Math.sin(W.t * 1.4 + r * 6) * 3) : 0;
    if (sx < -w || sx > P.w + w || sy < -8 || sy > P.h + h + 12) return;
    if (g && !H.hill.hid(x * P.U, y * P.U)) P.light(g[0] || T.acc, sx, sy - g[3] - fl, g[1], g[2] + 0.05 * Math.sin(W.t * 3 + r * 9), 0.8);
    L.push([y * P.U, function () { H.hill.body(x * P.U, y * P.U, 0, (w >> 1) + 2, one); }]);
    function one() {
      var a = FADE[key], to = hides(W, x * P.U, y * P.U, w * P.U, h * P.U) ? 0.3 : 1, i, q = P.q; a = FADE[key] = a === undefined ? to : a + (to - a) * Math.min(1, NOW * 9);
      P.shadow(sx, sy - 1, SH[n] || Math.round(w * 0.42)); q.globalAlpha = Math.round(a * 8) / 8;
      if (lan) q.drawImage(lamp(P.loop("lantern", W.t + r * 5, 7), T), sx - 14, sy - 50);
      else {
        i = s[2].length < 2 ? 0 : n === "eye" ? [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 2, 3, 2, 0, 0, 0][Math.floor(W.t * 9 + r * 24) % 24] : n === "mirror" ? Math.min(3, Math.floor((W.t * 1.5 + r * 9) % 5 * 2)) : Math.floor(W.t * FPS[n] + r * 9) % s[2].length;
        i = s[2][i]; if (flip) { q.save(); q.translate(sx, 0); q.scale(-1, 1); q.drawImage(P.img("land"), i[0], i[1], w, h, -ft, sy - h - fl, w, h); q.restore(); } else q.drawImage(P.img("land"), i[0], i[1], w, h, sx - ft, sy - h - fl, w, h);
      }
      q.globalAlpha = 1;
    }
  }
  var lastT = 0;
  function stand(W, L) {
    if (W.t < lastT) FADE = {}; NOW = Math.max(0, Math.min(0.1, W.t - lastT)); lastT = W.t;
    var T = at(W), s = (W.st.tier || 0) * 17, i, j, i0 = Math.floor((-P.ox - 90) / C), i1 = Math.floor((P.w - P.ox + 90) / C), j0 = Math.floor((-P.oy - 10) / C), j1 = Math.floor((P.h - P.oy + 100) / C);
    for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) {
      if (hash(i, j, 1 + s) > 0.52) continue; var x = Math.round((i + 0.24 + hash(i, j, 2 + s) * 0.52) * C), y = Math.round((j + 0.24 + hash(i, j, 3 + s) * 0.52) * C), n = T.set[Math.floor(hash(i, j, 7 + s) * T.set.length)], k = i + "," + j; if (Math.hypot(x, y) < 80 || !H.hill.free(x, y)) continue;
      if (n === "wall") { put(W, L, T, "wall", x - 36, y, k + "a"); put(W, L, T, "wall2", x + 36, y, k + "b"); }
      else if (n === "jang") { put(W, L, T, "jang", x - 17, y, k + "a"); put(W, L, T, "jang2", x + 17, y + 2, k + "b"); }
      else if (n === "haetae") { put(W, L, T, n, x - 38, y, k + "a", true); put(W, L, T, n, x + 38, y, k + "b"); }
      else put(W, L, T, n, x, y, k, hash(i, j, 8 + s) > 0.5 && n !== "stele");
    }
    H.hill.things(W, L, T);
  }

  // ---------- 떠다니는 것 ----------
  function motes(W) {
    var g = P.q, T = at(W).mote, A = P.ramp(T[1]), B = P.ramp(T[2]), k, ph, x, y, tw;
    for (k = 0; k < T[6]; k++) {
      ph = (W.t * T[3] * (0.8 + hash(k, 5, 2) * 0.4) + hash(k, 1, 4)) % 1; x = ((hash(k, 2, 5) * P.w + P.ox) % P.w + P.w) % P.w + Math.sin(ph * 7 + k) * T[5]; y = ((hash(k, 3, 6) * P.h + P.oy) % P.h + P.h) % P.h - ph * T[4]; if (y > P.h) y -= P.h; 
      g.globalAlpha = ph < 0.15 || ph > 0.85 ? 0.4 : 0.85; g.fillStyle = ph < 0.5 ? A[3] : B[3]; tw = Math.floor(W.t * 5 + k) & 1;
      if (T[0] === "dot") P.dot(g, x, y, k % 4 ? 1 : 2);
      else if (T[0] === "rain") g.fillRect(Math.floor(x), Math.floor(y), 1, k % 3 ? 5 : 8);
      else if (T[0] === "ash") P.dot(g, x, y, k % 3 ? 1 : 2);
      else g.fillRect(Math.floor(x), Math.floor(y), tw ? 3 : 2, tw ? 1 : T[0] === "leaf" ? 1 : 2);
    }
    g.globalAlpha = 1;
  }
  P.land = { ground: ground, stand: stand, motes: motes, LAND: LAND, floor: floor, at: at, put: put, warm: function (st) { FADE = {}; lastT = 0; floor(at({ st: st })); H.hill.warm(st); H.room.warm(st); } };
})();
