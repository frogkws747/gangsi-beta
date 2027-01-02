/**
 * 이계 도트 스킬 (hunt_pxart) — 술법 · 부적 · 맞은 자리 · 튕기는 혼 · 부하의 장판을 도트로. 힘과 범위는 hunt_arts.js 그대로
 * - 넓이를 키우면 고리 · 결계도 진짜 닿는 넓이만큼 커짐
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, TAU = Math.PI * 2, HUE = {};
  var PAL = { seal: "165,95,240", ice: "108,198,245", gold: "242,179,52" };
  function ax(x) { return Math.round(x / P.U) + P.ox; }
  function ay(y) { return Math.round(y / P.U) + P.oy; }
  function px(v) { return v / P.U; }
  function lifted(fn) { return H.hill.lifted(fn); } // 언덕 위의 것은 그 높이만큼 들어서
  function raise(o, fn) { return function () { H.hill.up(H.hill.of(o), fn); }; }
  // 빛깔 → 준비된 다섯 색 가운데 가장 가까운 것
  function hue(c) {
    if (HUE[c]) return HUE[c]; var v = c.split(",").map(Number), L = { gold: [255, 205, 70], red: [255, 75, 60], blue: [80, 175, 255], green: [90, 235, 130], purple: [190, 110, 255] }, b = "gold", bd = 1e9;
    for (var k in L) { var d = Math.pow(L[k][0] - v[0], 2) + Math.pow(L[k][1] - v[1], 2) + Math.pow(L[k][2] - v[2], 2); if (d < bd) { bd = d; b = k; } } return (HUE[c] = b);
  }
  function band(g, x, y, R, u, c, sy, gua) { // 퍼지는 고리: 바깥은 어둡고 가운데 선이 밝음
    var r = R * (1 - Math.pow(1 - u, 2.4)), th = (1 - u) * 8 + 1.5, m = P.ramp(c);
    [[1.7, 0, 1], [1.15, 0, 2], [0.8, 0, 3], [0.5, 0.05, 4], [0.3, 0.12, 6]].forEach(function (b) { g.fillStyle = m[b[2]]; P.ring(g, x, y, r - th * b[0], r - th * b[1], sy); });
    if (gua && r > 24 && u < 0.9) { g.fillStyle = m[4]; P.gua(g, x, y, r * 0.7, 3, 5, u * 0.5, sy); }
  }
  function wave(x, y, R, u, c, sy, gua) { // 작은 고리는 열 장면으로 그려 두고 돌려씀 (떼를 때리면 한꺼번에 수십 개가 뜸)
    var g = P.q, k; u = Math.max(0, Math.min(0.99, u)); g.globalAlpha = u > 0.8 ? 0.4 : u > 0.6 ? 0.7 : 1;
    if (R > 150) band(g, x, y, R, u, c, sy, gua);
    else { k = waved(R, u, c, sy, gua); g.drawImage(k, x - (k.width >> 1), y - (k.height >> 1)); }
    g.globalAlpha = 1;
  }
  function waved(R, u, c, sy, gua) { R = Math.max(3, Math.round(R / 3) * 3); u = (Math.floor(u * 10) + 0.5) / 10; var w = R + 2, h = Math.ceil(R * sy) + 2; return P.paint("wave" + R + c + sy + (gua ? "g" : "") + u, w * 2, h * 2, function (q) { band(q, w, h, R, u, c, sy, gua); }); }
  function waves(R, c, sy, gua) { if (R <= 150) for (var i = 0; i < 10; i++) waved(R, (i + 0.5) / 10, c, sy, gua); } // 한 물결의 열 장면을 미리
  function sealArt(R, i) { // 결계 한 장면 (여덟 장면이 이어짐)
    R = Math.max(18, Math.round(R)); var sy = 0.82, w = R * 2 + 26, h = Math.ceil(R * sy) * 2 + 26;
    return P.paint("seal" + R + "s" + i, w, h, function (g) {
      var m = P.ramp(PAL.seal), cx = w >> 1, cy = h >> 1, rot = i / 8 * TAU / 8, k, q, V = [], x, y, D = Math.ceil(R * sy);
      g.fillStyle = m[1]; for (y = -D; y < D; y += 2) for (x = -R + (y & 2); x < R; x += 4) if (x * x + y * y / sy / sy < R * R) g.fillRect(cx + x, cy + y, 1, 1);
      g.fillStyle = m[2]; P.ring(g, cx, cy, R - 1.6, R + 1.6, sy); P.ring(g, cx, cy, R * 0.8 - 0.7, R * 0.8 + 0.7, sy); g.fillStyle = m[4]; P.ring(g, cx, cy, R - 1, R + 0.4, sy);
      for (k = 0; k < 8; k++) V.push([cx + Math.cos(k / 8 * TAU + rot) * R * 0.78, cy + Math.sin(k / 8 * TAU + rot) * R * 0.78 * sy]);
      g.fillStyle = m[2]; for (k = 0; k < 8; k++) { q = V[(k + 3) % 8]; P.line(g, V[k][0], V[k][1], q[0], q[1]); }
      V.forEach(function (v) { g.fillStyle = m[3]; P.dot(g, v[0] - 2, v[1] - 2, 5); g.fillStyle = m[i % 4 < 2 ? 6 : 5]; P.dot(g, v[0] - 1, v[1] - 1, 3); });
      g.fillStyle = m[4]; P.gua(g, cx, cy, R * 0.86, Math.max(2, R * 0.06), Math.max(4, R * 0.083), TAU / 16 - rot, sy, R > 88 ? 3 : R > 66 ? 2 : 1);
      var c = Math.min(22, R * 0.36); g.fillStyle = m[1]; P.ring(g, cx, cy, 0, c, sy); g.fillStyle = m[4]; P.ring(g, cx, cy, c - 1.1, c + 1.1, sy); P.taeguk(g, cx, cy, c * 0.84, i / 8 * TAU, m[5], m[1], sy);
      for (k = 0; k < 26; k++) { var t = (k * 0.618 % 1) * TAU, ph = (i / 8 + k * 0.37) % 1, L = Math.floor(11 * Math.sin(Math.PI * ph)), bx = cx + Math.cos(t) * R, by = cy + Math.sin(t) * R * sy; for (q = 0; q < L; q++) { g.fillStyle = m[q < 2 ? 6 : q < L * 0.6 ? 4 : 3]; P.dot(g, bx, by - q - ph * 5); } }
    });
  }
  function zig(a, b, seed, c, w) { // 적 사이를 잇는 번개
    var g = P.q, dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, n = Math.max(2, Math.ceil(m / 9)), i, pts = [a], R = P.ramp(c);
    for (i = 1; i < n; i++) { var j = Math.sin(seed * 5 + i * 12.9) * Math.min(6, m * 0.1); pts.push([a[0] + dx * i / n - dy / m * j, a[1] + dy * i / n + dx / m * j]); } pts.push(b);
    [[w + 2, 2], [w, 3], [Math.max(1, w - 2), 6]].forEach(function (l) { g.fillStyle = R[l[1]]; for (i = 1; i < pts.length; i++) P.line(g, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], l[0]); });
  }

  var art = P.art = { waves: waves };
  // 바닥에 깔리는 것
  art.under = function (W) {
    var s = H.arts.state(), g = P.q, x = ax(W.x), y = ay(W.y - 8) - Math.round(W.z);
    s.Z.forEach(lifted(function (z) { // 결계
      var k = sealArt(px(z.r), Math.floor(W.t * 10) % 8), a = Math.min(1, z.t * 5, (z.max - z.t) * 3); g.globalAlpha = Math.ceil(a * 4) / 4; g.drawImage(k, ax(z.x) - (k.width >> 1), ay(z.y) - (k.height >> 1)); g.globalAlpha = 1;
    }));
    s.A.forEach(lifted(function (a) {
      var u = a.t / a.max;
      if (a.k === "bell") { wave(x, y, px(a.r), Math.min(0.99, u * 1.25), PAL.gold, 0.86, true); if (a.evo && u > 0.15) wave(x, y, px(a.r) * 0.86, Math.min(0.99, u - 0.1), "245,64,62", 0.86); }
      else if (a.k === "snow") wave(x, y, px(a.r), u, PAL.ice, 0.82, true);
      else if (a.k === "steam") wave(ax(a.x), ay(a.y), px(a.r), u, a.c, 0.86);
      else if (a.k === "spark" && a.r > 40) wave(ax(a.x), ay(a.y), px(a.r), u, "255,210,60", 0.6);
      else if (a.k === "fire") P.light("255,110,40", x, y, px(a.r) + 34, 0.5 * (1 - u), 0.82);
    }));
    W.zones.forEach(lifted(function (z) { // 부하의 장판: 뿌리 · 안개 (slam = 본체의 혼불 기둥)
      if (z.slam) { H.boss.pillar(z); return; }
      var on = z.t > z.arm, u = Math.min(1, z.t / z.arm), a = Math.min(1, (z.max - z.t) * 3), m = P.ramp(z.c), r = px(z.r), cx = ax(z.x), cy = ay(z.y), i;
      g.globalAlpha = (on ? 0.4 : 0.18) * a; g.fillStyle = m[2]; P.ring(g, cx, cy, 0, r, 0.8); g.globalAlpha = a; g.fillStyle = m[1]; P.ring(g, cx, cy, r - 2, r + 1, 0.8); g.fillStyle = m[4]; P.ring(g, cx, cy, r - 1, r, 0.8);
      if (!on) { g.fillStyle = m[5]; P.ring(g, cx, cy, r * u - 1, r * u + 0.5, 0.8); }
      else if (z.ill === "root") for (i = 0; i < 9; i++) { var t = i / 9 * TAU, h = 23 * Math.min(1, (z.t - z.arm) * 9) * a, x0 = cx + Math.cos(t) * r * 0.75, y0 = cy + Math.sin(t) * r * 0.6, x1 = cx + Math.cos(t) * r * 0.8, y1 = y0 - h * 0.6, x2 = cx + Math.cos(t) * r * 0.35, y2 = cy + Math.sin(t) * r * 0.32 - h; g.fillStyle = m[0]; P.line(g, x0, y0, x1, y1, 5); P.line(g, x1, y1, x2, y2, 4); g.fillStyle = m[2]; P.line(g, x0, y0, x1, y1, 3); P.line(g, x1, y1, x2, y2, 2); g.fillStyle = m[4]; P.line(g, x0 - 1, y0, x1 - 1, y1); }
      else for (i = 0; i < 7; i++) { var q = i / 7 * TAU + W.t * 0.4, qr = r * (0.35 + (i % 3) * 0.2); P.light(z.c, cx + Math.cos(q) * qr, cy + Math.sin(q) * qr * 0.8 - 3, 12, 0.35 * a, 0.6); }
      g.globalAlpha = 1;
    }));
    W.foes.forEach(lifted(function (f) { // 돌진 길 · 번쩍 · 시계
      if (f.dead) return; var c = f.foe.rgb || "255,90,70", x = ax(f.x), y = ay(f.y - 8), m;
      if ((f.mini && f.role.t === "rush" && f.act === "ready")) {
        var L = px(160), r = Math.round(px(f.r)), u = 1 - f.actT / 0.6; g.save(); g.translate(x, y); g.rotate(f.ang); g.fillStyle = "rgba(255,60,60,0.24)"; g.fillRect(0, -r, L, r * 2); g.fillStyle = "rgba(255,96,70,0.38)"; g.fillRect(0, -r, L * u, r * 2); g.fillStyle = "#ff6a50"; g.fillRect(0, -r, L, 1); g.fillRect(0, r - 1, L, 1); for (var i = 0; i < 6; i++) { var q = (i / 6 + W.t * 1.4) % 1 * L; g.fillRect(q, -3, 2, 2); g.fillRect(q + 2, -1, 2, 2); g.fillRect(q, 1, 2, 2); } g.restore();
      }
      if (!f.mini) return; m = P.ramp(c);
      if (f.role.t === "flash" && f.act) { g.fillStyle = m[4]; P.ring(g, x, ay(f.y - 20), px(150) - 1, px(150), 1); g.globalAlpha = 0.24 * (1 - f.actT / 0.8); P.ring(g, x, ay(f.y - 20), 0, px(150), 1); g.globalAlpha = 1; }
      if (f.role.t === "clock") { g.globalAlpha = 0.3 + W.pulse * 0.4; g.fillStyle = m[3]; P.ring(g, x, y, px(140) - 1, px(140), 0.8); for (var k = 0; k < 12; k++) { var t = k / 12 * TAU + W.t * 0.5; P.dot(g, x + Math.cos(t) * px(132) - 1, y + Math.sin(t) * px(132) * 0.8 - 1, 3); } g.globalAlpha = 1; }
    }));
  };
  // 몸들과 앞뒤가 섞이는 것: L 에 [발 자리 y, 그리는 함수]
  art.stand = function (W, L) {
    var s = H.arts.state(), x = ax(W.x), y = ay(W.y - 8) - Math.round(W.z);
    s.A.forEach(function (a) {
      var u = a.t / a.max, i, n;
      if (a.k === "fire") { // 불길 고리
        var R = px(a.r) * (1 - Math.pow(1 - u, 3)), nm = a.evo ? "fire_evo" : "fire"; n = Math.max(10, Math.min(40, Math.round(px(a.r) / (a.evo ? 4.4 : 3.8))));
        for (i = 0; i < n; i++) { (function (t, k) { var f = P.at(nm, u) - k; if (f < 0) return; L.push([W.y - 8 + Math.sin(t) * R * 0.82 * P.U + 6, function () { P.fx(nm, f, Math.round(x + Math.cos(t) * R), Math.round(y + Math.sin(t) * R * 0.82) + 4, true); }]); })(i / n * TAU + 0.1, i % 2); }
      } else if (a.k === "ice") { var fy = a.y + a.r * 0.667; n = a.lo ? "ice_evo" : "ice"; L.push([fy + 1, raise(a, function () { P.fx(n, P.at(n, u), ax(a.x), ay(fy) + (a.lo ? 14 : 7), true); })]); }
    });
    s.T.forEach(function (t) { // 회오리
      var nm = "wind", z = Math.max(0.75, Math.round(t.r / 32 * 4) / 4), end = Math.min(t.t * 6, (t.max - t.t) * 4); if (end < 1) z *= Math.max(0.3, end);
      L.push([t.y + 2, raise(t, function () { P.fx(nm, P.loop(nm, W.t + t.vx, 15), ax(t.x), ay(t.y) + 5, true, z); })]);
    });
    if (s.S.L) for (var k = 0; k < s.n; k++) (function (t) { var nm = s.S.evo ? "bead_evo" : "bead", by = Math.sin(t) * s.R * 0.8; L.push([W.y + by, raise(W, function () { var x = ax(W.x + Math.cos(t) * s.R), y = ay(W.y - 20 + by); P.light(s.S.evo ? "255,215,110" : "255,150,70", x, y, 13, 0.6); P.fx(nm, P.loop(nm, W.t + t, 8), x, y); })]); })(s.ang + k / s.n * TAU);
  };
  // 몸들보다 앞
  art.over = function (W) {
    var s = H.arts.state(), g = P.q;
    s.A.forEach(lifted(function (a) {
      var u = a.t / a.max, nm;
      if (a.k === "bolt" && a.gy) { nm = a.wide ? "bolt_evo" : "bolt"; if (u < 0.4) P.light(a.wide ? "120,160,255" : "255,225,110", ax(a.b[0]), ay(a.gy), 40, 0.55, 0.7); P.fx(nm, P.at(nm, u), ax(a.b[0]), ay(a.gy) + 11, true); }
      else if (a.k === "bolt") { if (u < 0.75) zig([ax(a.a[0]), ay(a.a[1])], [ax(a.b[0]), ay(a.b[1])], Math.floor(a.t * 30), a.c, 3); }
      else if (a.k === "bell") { nm = a.evo ? "bell_evo" : "bell"; P.fx(nm, P.at(nm, u), ax(W.x), ay(W.y - 92), true); }
      else if (a.k === "steam") P.fx("r_steam", P.at("r_steam", u), ax(a.x), ay(a.y));
      else if (a.k === "blast") P.fx("r_blast", P.at("r_blast", u), ax(a.x), ay(a.y));
      else if (a.k === "shatter") P.fx("r_shatter", P.at("r_shatter", u), ax(a.x), ay(a.y));
    }));
  };
  // 날아가는 부적
  art.shot = function (W, s) {
    if (s.lift && s.t < P.ki.gather) return;
    var x = ax(s.x), y = ay(s.y - (s.lift || 0) * Math.max(0, 1 - s.t / 0.26)), a = Math.atan2(s.vy, s.vx), big = s.pierce > 20 || s.r >= 28 && !s.home && !s.boom, base = hue(s.c), nm = big ? "t_gold" : s.boom ? "t_octa" : s.home && s.max > 2 ? "t_soul" : "t_" + ({ gold: "blue", red: "purple" }[base] || base), z = Math.max(1, Math.round(s.r / (big ? 30 : 13) * 4) / 4) * Math.min(1, 0.5 + s.t * 6);
    P.light(s.c, x, y, big ? 40 : 20, 0.45); var left = Math.abs(a) > TAU / 4 + 0.01, d = Math.max(-4, Math.min(4, Math.round((left ? (a > 0 ? TAU / 2 - a : -TAU / 2 - a) : a) / TAU * 16))); // 아홉 방향 그림 (왼쪽은 뒤집음)
    P.fx(nm, (d + 4) * 4 + (Math.floor(W.t * 12) & 3), x, y, false, z, left);
  };
  // 날아오는 탄: 어두운 테두리 + 하얀 심지
  art.bad = function (W, s) {
    var c = s.c || "255,60,90", r = Math.max(4, Math.round(px(s.r)) + 0), on = Math.floor(W.t * 10) % 2, k = P.paint("bad" + c + r + on, r * 2 + 6, r * 2 + 6, function (g) { var m = P.ramp(c), o = r + 3; [[r + 2, 0], [r + 1, 2], [r, 3], [r - 2 + on, 4], [r - 3 + on, 6]].forEach(function (v) { g.fillStyle = m[v[1]]; P.ring(g, o, o, 0, v[0], 1); }); });
    P.light(c, ax(s.x), ay(s.y), r + 10, 0.55); P.q.drawImage(k, ax(s.x) - r - 3, ay(s.y) - r - 3);
  };
  function high(p) { return ay(p[1]) - Math.round(H.hill.z(p[0], p[1] + 18)); }
  function trail(W, pts, c, a) { var i, g = P.q; for (i = 1; i < pts.length; i++) { g.globalAlpha = Math.ceil(a * i / pts.length * 4) / 4; zig([ax(pts[i - 1][0]), high(pts[i - 1])], [ax(pts[i][0]), high(pts[i])], Math.floor(W.t * 18) + i, c, 3); } g.globalAlpha = 1; }
  art.chain = function (W) { // 꾹 누르는 동안 튕겨 다니는 혼
    var c = W.chain; if (!c) return; trail(W, c.path, c.c, 1); var y = high([c.x, c.y]); P.light(c.c, ax(c.x), y, 30, 0.9); P.fx("hit_" + hue(c.c), 1 + Math.floor(W.t * 14) % 2, ax(c.x), y);
  };
  // 맞은 자리: 세게 맞으면 가시별, 약하면 작은 불꽃 + 튀는 점
  art.hits = function (W) {
    var s = H.fx.state(), g = P.q;
    s.B.forEach(lifted(function (b) {
      var u = b.t / b.max, n = hue(b.c), x = ax(b.x), y = ay(b.y);
      if (b.p < 0.66) P.fx("spk_" + n, P.at("spk_" + n, u), x, y);
      else if (b.p >= 2.4) { P.fx("r_blast", P.at("r_blast", u), x, y, false, b.p > 3.5 ? 2 : 1); wave(x, y, 34 * b.p, u, b.c, 0.9); }
      else P.fx("hit_" + n, P.at("hit_" + n, u), x, y, false, b.p >= 1.6 ? 1.5 : 1);
    }));
    s.P.forEach(lifted(function (p) { var u = p.t / p.max, m = P.ramp(p.c), z = p.w > 2.6 && u < 0.5 ? 2 : 1; g.fillStyle = m[u < 0.3 ? 6 : u < 0.6 ? 4 : 3]; P.dot(g, ax(p.x), ay(p.y), z); if (u < 0.7) { g.fillStyle = m[3]; P.dot(g, ax(p.x - p.vx * 0.02), ay(p.y - p.vy * 0.02), z); g.fillStyle = m[2]; P.dot(g, ax(p.x - p.vx * 0.04), ay(p.y - p.vy * 0.04)); } }));
  };
  // 세상의 작은 효과 (글자는 hunt_px.js 가 또렷하게 따로 씀)
  art.bits = function (W) {
    var g = P.q;
    W.fx.forEach(lifted(function (p) {
      var u = p.t / p.max, x = ax(p.x), y = ay(p.y), m = p.c && P.ramp(p.c);
      if (p.k === "dot") { g.fillStyle = m[u < 0.4 ? 4 : 3]; P.dot(g, x, y, p.r > 2.4 && u < 0.6 ? 2 : 1); }
      else if (p.k === "ring") { if (p.boom) P.fx("boom", P.at("boom", u), x, y, false, Math.max(1, Math.round(px(p.r) / 32 * 4) / 4)); wave(x, y, px(p.r), u, p.c, 0.9); }
      else if (p.k === "path") trail(W, p.pts, p.c, 1 - u);
      else if (p.k === "soul") { // 정화: 금빛이 되어 위로 길게 풀려 올라감
        var f = p.f, by = ay(p.y + p.h * 0.4) - Math.round(u * u * 26), i; if (f && f.px) { g.globalAlpha = u < 0.25 ? 1 : u < 0.45 ? 0.75 : u < 0.65 ? 0.5 : u < 0.85 ? 0.25 : 0.1; P.chr(f.px[0], f.px[1], x, by, { flip: f.px[2], sx: 1 - u * 0.55, sy: 1 + u * 0.3, c: u < 0.25 ? "#fff" : "#ffe7a0" }); g.globalAlpha = 1; }
        for (i = 0; i < (p.boss ? 26 : 7); i++) { var t = (i * 0.618 + 0.3) % 1, v = Math.min(1, u * (0.8 + t * 0.6)); g.fillStyle = v < 0.5 ? "#fff8cf" : "#f2b934"; P.dot(g, x + (t - 0.5) * px(p.h) * 0.7 + Math.sin(v * 7 + i) * 2, by - v * px(p.h) * (0.5 + t), i % 3 || v > 0.6 ? 1 : 2); }
      }
    }));
  };
  art.hue = hue; art.wave = wave;
})();
