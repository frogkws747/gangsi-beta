/**
 * 명상수련 벼락 (hunt_thunder) — 천뢰가 내리치는 벼락 한 번의 그림. 피해와 때는 hunt_dragon.js, 여기는 그리기만
 * - 예고: 용이 지나갈 길의 적 위로 가는 빛기둥 + 바닥의 푸른 고리
 * - 내리침: 빛기둥을 휘감는 굵은 벼락(길이 세 가지, 순간마다 바뀜) → 바닥에서 하얗고 붉은 폭발 + 긴 가로 빛줄 + 푸른 빛살 → 달아오른 금과 끊어진 고리가 식어 감
 * - 모두 미리 그려 두고 찍기만 함 (용이 등장하는 동안 한 장면에 한 장씩 준비). 빛은 "더하기"로 얹음
 */
(function () {
  var H = window.GangsiHunt, P = H.px, K = H.kit, TAU = Math.PI * 2, HIT = [], ready = 0;
  var CW = 132, CH = 200, CX = 66, CY = 186, BW = 224, BH = 92, BX = 112, BY = 58, RW = 136, RH = 52, SY = 0.34;
  var V = H.vfx, B4 = V.B4, dice = V.dice, field = V.field, stamp = V.stamp, jag = V.jag, trace = V.trace, put = V.put;
  var BLUE = [0, [8, 18, 84], [18, 50, 176], [36, 112, 246], [92, 200, 255], [196, 242, 255], [255, 255, 255]], PINK = [0, [34, 16, 96], [84, 52, 196], [176, 108, 244], [246, 168, 240], [255, 224, 248], [255, 255, 255]];
  var PATH = [ // 벼락이 감아 내려오는 길 [가로 -1~1, 세로 0~1]
    [[0.55, 0], [-0.1, 0.13], [-0.72, 0.24], [-0.95, 0.42], [-0.6, 0.6], [-0.3, 0.76], [0, 1]],
    [[-0.05, 0], [0.34, 0.12], [-0.9, 0.3], [0.5, 0.25], [-0.15, 0.42], [-0.72, 0.56], [-0.12, 0.74], [0, 1]],
    [[-0.45, 0], [-0.15, 0.17], [0.62, 0.22], [0.3, 0.4], [-0.62, 0.44], [0.2, 0.58], [-0.95, 0.72], [-0.3, 0.84], [0, 1]]
  ];
  function beam(F, x0, k, v) { [[-10, 0.5], [-7, 0.8], [-4, 0.62], [-2, 0.9], [0, 1.25], [2, 0.7], [5, 0.95], [8, 0.6], [11, 0.45]].forEach(function (b, j) { for (var y = 0; y < CY; y++) { var i = y * F.w + x0 + b[0], q = (2.3 * b[1] + Math.sin(y * 0.09 + j * 2) * 0.5) * v; if (q > F.a[i]) F.a[i] = q; } }); for (var y = 0; y < CY; y++) for (var x = -k; x <= k; x++) { var i = y * F.w + x0 + x, q = 1.15 * v * (1 - Math.abs(x) / k); if (q > F.a[i]) F.a[i] = q; } }
  function column(n, thin) { // 벼락 한 장면. thin = 꺼져 가는 가는 줄기
    return P.paint("bolt" + n + (thin ? "t" : ""), CW, CH, function (g) {
      var F = field(CW, CH), R = dice(n + 3), L = [], A = PATH[n].map(function (p) { return [CX + p[0] * 50, p[1] * CY]; }), i, k, a, b, q, x, y; L.push(A[0]); for (i = 1; i < A.length; i++) jag(A[i - 1], A[i], 20, R, L);
      beam(F, CX, 15, thin ? 0.72 : 1); trace(F, L, thin ? 0 : 1.1, thin ? 4.2 : 6, thin ? 1.3 : 2.5);
      for (i = 0; i < (thin ? 3 : 6); i++) { a = L[Math.floor((0.1 + 0.75 * R()) * L.length)]; k = R() < 0.5 ? -1 : 1; b = [a[0] + k * (16 + R() * 30), a[1] + 14 + R() * 40]; q = [a]; jag(a, b, 16, R, q); trace(F, q, 0, thin ? 3.4 : 4.6, 0.8); } // 잔가지
      if (!thin) [[0, 74, 4.2, 6.6], [-6, 50, 2.2, 4.8], [6, 56, 2, 4.6], [-10, 32, 1.5, 3.8], [11, 36, 1.4, 3.6]].forEach(function (c) { for (i = 0; i <= c[1]; i++) { a = i / c[1]; b = c[2] * Math.pow(Math.sin(Math.PI * Math.pow(a, 0.8)), 0.8) + 0.4; x = CX + c[0] * a; for (k = -Math.ceil(b); k <= Math.ceil(b); k++) { q = (CY - i) * CW + Math.round(x + k); y = c[3] * (1 - a * 0.55) - Math.max(0, Math.abs(k) - b * 0.4) * 1.3; if (y > F.a[q]) F.a[q] = y; } } }); // 바닥에 꽂힌 빛의 송곳 다섯
      V.bake(F, g, BLUE, null, 26);
    });
  }
  function pillar() { return P.paint("boltpre", 30, CH, function (g) { var F = field(30, CH), y; beam(F, 15, 12, 1); for (y = 0; y < 46; y++) stamp(F, 15, 24 + y, y < 16 ? 1.6 : 0.8, 5 - y * 0.05, 4, 2.5); V.bake(F, g, BLUE, null, 26); }); }
  function burst(n) { // 바닥 폭발 네 장면: 빛살을 모아 만든 납작한 별 + 위로 부챗살 + 긴 가로 빛줄
    return P.paint("boltgnd" + n, BW, BH, function (g) {
      var F = field(BW, BH), R = dice(n * 5 + 31), rx = [34, 62, 72, 0][n], len = [64, 111, 104, 0][n], core = [10, 17, 15, 0][n], x, y, i, a, b, q, k;
      if (n === 1 || n === 2) { b = n === 1 ? 52 : 46; V.dome(F, BX, BY, Math.round(b * 1.5), b, n === 1 ? 2.1 : 1.5); // 푸른 기운
        for (i = 0; i < 26; i++) { a = Math.PI + (i + R()) / 26 * Math.PI; V.spike(F, BX, BY, a, 8, (n === 1 ? 30 : 38) * (0.5 + R() * 0.95) * (0.75 + 0.5 * Math.abs(Math.cos(a))), 2.4, n === 1 ? 4.4 : 3.3); } }
      if (n < 3) { k = n === 1 ? 64 : 46; for (i = 0; i < k; i++) { a = (i + R() * 0.9) / k * TAU; b = rx * (0.45 + 0.55 * R()) * (i % 4 ? 0.82 : 1.15); V.spike(F, BX, BY, a, 0, b, n === 2 ? 2.2 : n ? 4.6 : 3, n === 2 ? 4.9 : 7.4, { sy: SY, p: n === 2 ? 0.95 : 1.1 }); } for (y = -Math.ceil(core * SY); y <= core * SY; y++) for (x = -core; x <= core; x++) { a = Math.hypot(x, y / SY) / core; if (a < 1) { k = (BY + y) * BW + BX + x; F.a[k] = Math.max(F.a[k], 6.7 - a * 1.6); } } }
      else for (i = 0; i < 30; i++) { a = (i + R() * 0.8) / 30 * TAU; b = 44 + R() * 8; for (k = 0; k < 6 + R() * 15; k++) { q = 4.4 - k * 0.24; x = BX + Math.cos(a) * (b + k); y = BY + Math.sin(a) * (b + k) * SY; if (q > 1) stamp(F, x, y, 0, q, 1.2, q * 0.4); } } // 흩어지는 빛 부스러기
      if (len) V.line(F, BX, BY, len, 6);
      V.bake(F, g, BLUE, PINK);
    });
  }
  function crack(n) { // 달아오른 금 네 장면 (하얗게 → 주황 → 검붉게 → 그을음)
    return P.paint("boltcrk" + n, RW, RH, function (g) {
      var R = dice(77), C = [["#5a2110", "#ff9a3c", "#fff3cc"], ["#47180f", "#f0661f", "#ffc163"], ["#2c0f10", "#8f2c14", "#d4551f"], ["#150a12", "#2a1016", "#4a1a16"]][n], cx = RW >> 1, cy = RH >> 1, L = [], i, k, a, b, q, p, x, y;
      g.fillStyle = C[0]; for (y = -cy; y < cy; y++) for (x = -cx; x < cx; x++) { a = Math.hypot(x, y / SY / 1.06) / 50; if (a < 1 && (1 - a) * (n < 3 ? 1.25 : 0.8) > B4[(y & 3) << 2 | x & 3]) g.fillRect(cx + x, cy + y, 1, 1); } // 그을린 바닥
      for (i = 0; i < 12; i++) { a = (i + 0.2 + R() * 0.6) / 12 * TAU; b = 38 + R() * 24; p = [[cx, cy]]; jag([cx, cy], [cx + Math.cos(a) * b, cy + Math.sin(a) * b * SY], 9, R, p); L.push(p); k = p[p.length >> 1]; q = [k]; a += R() < 0.5 ? -0.6 : 0.6; jag(k, [k[0] + Math.cos(a) * 15, k[1] + Math.sin(a) * 15 * SY], 5, R, q); L.push(q); }
      [1, 2].forEach(function (s) { g.fillStyle = C[s]; L.forEach(function (p, j) { for (k = 1; k < p.length; k++) { if (s === 2 && (j & 1 || k > p.length * 0.7)) continue; P.line(g, p[k - 1][0], p[k - 1][1], p[k][0], p[k][1], s === 1 && n < 2 && !(j & 1) && k < p.length * 0.5 ? 2 : 1); } }); });
      if (n < 2) for (i = 0; i < 9; i++) { a = (i + R() * 0.5) / 9 * TAU; b = 0.24 + R() * 0.26; g.fillStyle = n ? "#2f7fb8" : "#7df0ff"; for (k = 0; k < 6; k++) P.line(g, cx + Math.cos(a + b * k / 6) * 62, cy + Math.sin(a + b * k / 6) * 62 * SY, cx + Math.cos(a + b * (k + 1) / 6) * 62, cy + Math.sin(a + b * (k + 1) / 6) * 62 * SY); P.line(g, cx + Math.cos(a + b) * 62, cy + Math.sin(a + b) * 62 * SY, cx + Math.cos(a + b + 0.06) * 53, cy + Math.sin(a + b + 0.06) * 53 * SY); } // 끊어진 푸른 고리. 끝은 안으로 꺾임
    });
  }
  function halo(n) { return P.paint("boltaim" + n, 54, 24, function (g) { for (var i = 0; i < 6; i++) for (var k = 0; k < 5; k++) { var a = (i + k / 9 + n / 3) / 6 * TAU, b = a + TAU / 54, r = 23 - (i & 1) * 4; g.fillStyle = k === 4 ? "#e8fbff" : "#3f9cff"; P.line(g, 27 + Math.cos(a) * r, 12 + Math.sin(a) * r * 0.42, 27 + Math.cos(b) * r, 12 + Math.sin(b) * r * 0.42); } }); }
  var ALL = [function () { pillar(); halo(0); halo(1); halo(2); }]; [0, 1, 2].forEach(function (n) { ALL.push(function () { column(n); }, function () { column(n, true); }); }); [0, 1, 2, 3].forEach(function (n) { ALL.push(function () { burst(n); }, function () { crack(n); }); });
  H.thunder = {
    reset: function () { HIT = []; ready = 0; },
    hit: function (x, y, big, late) {
      var n = 0, near = false; HIT.forEach(function (b) { if (b.t > 0.14) return; if (!b.thin) n++; if (Math.hypot(b.x - x, (b.y - y) * 1.6) < 62) near = true; }); // 겹치거나 너무 많으면 가는 줄기만 (화면이 하얗게 덮이지 않게)
      HIT.push({ thin: near || n >= 6, x: x, y: y, big: big, t: -(late || 0), v: Math.floor(Math.random() * 3), f: Math.random() < 0.5 }); if (HIT.length > 46) HIT.shift();
    },
    step: function (dt) { if (P.on && ready < ALL.length) ALL[ready++](); HIT = HIT.filter(function (b) { return (b.t += dt) < 1.25; }); },
    list: function () { return HIT; },
    under: function () { HIT.forEach(H.hill.lifted(function (b) { if (b.thin) return; var t = b.t - 0.05, n = t < 0.16 ? 0 : t < 0.42 ? 1 : t < 0.8 ? 2 : 3; if (t > 0) put(crack(n), K.ax(b.x), K.ay(b.y) + 2, RW >> 1, RH >> 1, b.f, t > 0.95 ? (1.2 - t) * 3.6 : 0.92); })); },
    aim: function (f, t) { var x = K.ax(f.x), y = K.ay(f.y) - Math.round(f.hz || 0); put(halo(Math.floor(t * 20) % 3), x, y + 1, 27, 12, false, 0.9, true); put(pillar(), x, y, 15, CY, false, Math.floor(t * 30) & 1 ? 0.95 : 0.7, true); },
    over: function () {
      HIT.forEach(H.hill.lifted(function (b) {
        var t = b.t, x = K.ax(b.x), y = K.ay(b.y) + 2; if (t < 0 || t > 0.3 || x < -110 || x > P.w + 110) return;
        if (b.thin) { if (t < 0.16) put(column((b.v + (t < 0.07 ? 0 : 1)) % 3, true), x, y, CX, CY, b.f, 0.8, true); return; }
        if (b.big) { if (t < 0.28) put(burst(t < 0.035 ? 0 : t < 0.11 ? 1 : t < 0.19 ? 2 : 3), x, y, BX, BY, b.f, t < 0.19 ? 1 : 0.85, true); } else if (t < 0.16) put(burst(t < 0.06 ? 0 : 3), x, y, BX, BY, b.f, 0.8, true);
        if (t < 0.05) put(column(b.v), x, y, CX, CY, b.f, 1, true); else if (t < 0.12) put(column((b.v + 1) % 3), x, y, CX, CY, b.f, b.big ? 1 : 0.7, true); else if (t < 0.19) put(column((b.v + 2) % 3, !b.big), x, y, CX, CY, !b.f, 0.8, true); else put(column(b.v, true), x, y, CX, CY, b.f, (0.3 - t) * 8, true);
      }));
    }
  };
})();
