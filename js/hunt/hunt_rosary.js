/**
 * 명상수련 백팔염주 (hunt_rosary) — 염주의 완성형: 백여덟 알 긴 염주가 둘레를 돌다가, 올가미처럼 날아가 적 무리를 감고 조임
 * - 둘레를 돌 때: 두 바퀴로 엇갈려 돌며 닿는 적을 침. 열두 번 칠 때마다 생명 +1 (지키는 술법)
 * - 네 번 맞히면 던짐: 날아가 크게 퍼졌다가 → 박자마다 조여들며 안의 적을 끌어모으고 → 네 번째 박자에 딱! 하고 터진 뒤 이단에게 돌아옴
 * - 꾹 누르는 동안(누르기 콤보): 줄이 툭 풀려 구슬이 한 알씩 사방으로 흩어짐. 알마다 4분의 1박에 한 번 적이나 화면 끝에 부딪혀 다른 쪽으로 튕김. 정박에는 더 세게. 떼면 한 알씩 제자리로 돌아와 다시 꿰임
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 고리 넓이 · 개수 = 던질 때까지 덜 기다림. 숫자는 hunt_rules.js 의 ROSARY
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, TAU = Math.PI * 2, W = null, Q = null, hits = 0, C = X.ARTS.bead.c, NUM = 108, SY = 0.72, TIGHT = [1, 0.66, 0.4, 0.2];
  function home() { return Math.min(X.ROSARY.r * H.cards.stat("bead").size, 175); }
  function wide() { return Math.min(X.ROSARY.wide * H.cards.stat("bead").size, 185); }
  function touch(f, k) { H.world.hurt(f, K.dmg("bead", k, Q.p), C, f.x - Q.x, f.y - Q.y || 1, true); if (++hits % 12 === 0) W.hp = Math.min(W.max, W.hp + 1); }
  function go(perfect) {
    var r = wide(), s = K.spot(r, [], 0, 0.8); if (!s.f) return; Q.m = "out"; Q.b0 = Math.round(K.b); Q.n = 0; Q.p = perfect; Q.fx = W.x; Q.fy = W.y; Q.tx = s.x; Q.ty = s.y; Q.R = r; Q.all = []; H.sfx.rosary("go"); H.fx.shake(3);
  }
  function tighten(n) { // 박자마다: 1 = 떨어져 에워쌈 · 2, 3 = 조임 · 4 = 딱
    Q.n = n; Q.x = Q.tx; Q.y = Q.ty; if (n === 1) K.near(Q.x, Q.y, Q.R, function (f) { if (K.light(f)) Q.all.push(f); });
    if (n < 4) { H.sfx.rosary("tight", n); H.fx.shake(3 + n); Q.jolt = 1; K.near(Q.x, Q.y, Q.R * (n === 1 ? 1 : 0.8), function (f) { H.world.hurt(f, K.dmg("bead", X.ROSARY.squeeze, Q.p), C, 0, 0, true); }); return; }
    var i, a, c = 0; H.sfx.rosary("snap"); H.fx.stop(0.07); H.fx.shake(12); H.fx.punch(0.05); H.fx.frame("line", C); H.buzz([26, 14, 36]); W.fx.push({ k: "wave", x: Q.x, y: Q.y, c: C, t: 0, max: 0.4, r: Q.R });
    for (i = 0; i < 40; i++) { a = i * 2.4; c = 60 + Math.random() * 260; K.chip({ k: "bead", x: Q.x, y: Q.y, z: 8 + Math.random() * 30, vx: Math.cos(a) * c, vy: Math.sin(a) * c * 0.7, vz: 80 + Math.random() * 180, max: 0.45 + Math.random() * 0.4, hz: Q.hz, i: i }); }
    c = 0; K.near(Q.x, Q.y, Q.R * 0.85, function (f) { c++; f.stun = 0; H.world.hurt(f, K.dmg("bead", X.ROSARY.snap, Q.p), C, f.x - Q.x, f.y - Q.y || 1, true); }); if (c > 6) K.say(Q.x, Q.y - 70, c + "마리 묶음!", "255,214,140");
    Q.m = "back"; Q.t = 0; Q.wait = 0; Q.all = [];
  }
  // ---------- 흩어짐: 꾹 누르는 동안 알마다 4분의 1박에 한 번씩 튕김 ----------
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function hill(x, y) { return P.on ? H.hill.z(x, y) : 0; }
  function spill(n) { // 줄에서 n 알이 떨어져 나감: 제자리에서 바깥으로 곧게 (자리가 고루 섞여 있어 사방으로 퍼짐)
    var R = X.ROSARY, most = Math.min(NUM, R.most + H.cards.stat("bead").num * 4), i, q, b; for (; n > 0 && Q.B.length < most; n--) {
      i = Q.k++ * 67 % NUM; q = i / NUM * TAU * Q.laps + Q.rot; Q.off[i] = 1; b = { i: i, a: q, x: W.x + Math.cos(q) * Q.r, y: W.y + Math.sin(q) * Q.r * SY, h: 20, hz: Q.hz || 0, hit: null, fresh: true, turn: i & 1 ? 1 : -1 }; b.from = { x: b.x, y: b.y, h: b.h, hz: b.hz }; Q.B.push(b); aim(b);
    }
  }
  function aim(b) { // 날아가는 쪽에 있는 가까운 적. 이미 다른 알이 노리는 적은 덜. 없으면 곧게 가다가 화면 끝에 부딪힘
    var L = Q.L, best = null, bs = 1e9, i, f, dx, dy, d, g, s, ca = Math.cos(b.a), sa = Math.sin(b.a), w = H.view.w / 2 - 16, h = H.view.h / 2 - 26, v, x, y; for (i = 0; i < L.length; i++) { f = L[i]; if (f === b.hit || f.dead) continue; dx = f.x - b.x; dy = f.y - b.y; g = dx * ca + dy * sa; if (g <= 0 || g > 240) continue; d = Math.sqrt(dx * dx + dy * dy); g /= d || 1; if (d > 240 || g < 0.45) continue; s = d * 0.5 + (1 - g) * 130 + (f.nb || 0) * 70 + (d < 40 ? 60 : 0); if (s < bs) { bs = s; best = f; } }
    if (!best && !b.hit && !b.fresh) for (i = 0; i < L.length; i++) { f = L[i]; if (f.dead) continue; d = Math.hypot(f.x - b.x, f.y - b.y) + (f.nb || 0) * 20; if (d < bs && d < 420) { bs = d; best = f; } } // 허공을 한 번 짚은 알은 방향을 틀어 가까운 적에게 돌아옴
    b.fresh = false; if (best) { best.nb = (best.nb || 0) + 1; b.to = { x: best.x, y: best.y, h: best.h * 0.45, hz: best.hz || 0, f: best }; b.a = Math.atan2(best.y - b.y, best.x - b.x); return; }
    x = b.x + ca * 120; y = b.y + sa * 92; v = { x: Math.max(W.x - w, Math.min(W.x + w, x)), y: Math.max(W.y - h, Math.min(W.y + h, y)), h: 20, f: null }; v.wx = v.x !== x; v.wy = v.y !== y; v.hz = hill(v.x, v.y); b.to = v;
  }
  function scatter() { Q.x = W.x; Q.y = W.y; Q.m = "zip"; Q.q = Math.floor(K.b * 4); Q.all = []; Q.wait = 0; Q.z = Q.coil = Q.k = 0; Q.laps = 2; Q.B = []; Q.off = {}; Q.jolt = 1; look(); spill(X.ROSARY.first); H.sfx.rosary("go"); H.fx.shake(5); }
  function look() { Q.L = W.foes.filter(function (f) { f.nb = 0; return K.seen(f); }); }
  function pop(b, big) { if (Q.pop.length > 60) Q.pop.shift(); Q.pop.push({ x: b.x, y: b.y, h: b.h, hz: b.hz, t: 0, big: big, v: b.i % 3 }); }
  function bounce() { // 박의 4분의 1 마디: 모든 알이 한꺼번에 딱 부딪히고 다른 쪽으로 튐
    var beat = Q.q % 4 === 0, M = [], R = X.ROSARY, n = 0; if (beat) Q.jolt = 1; look();
    Q.B.forEach(function (b) { var v = b.to, f = v.f; b.x = v.x; b.y = v.y; b.h = v.h; b.hz = v.hz; b.from = v;
      if (f) { if (!f.dead) { if (!f.nh) { f.nh = 0; M.push(f); f.na = b.a; } f.nh++; pop(b, beat); } b.hit = f; b.turn = -b.turn; b.a = wrap(b.a + Math.PI + b.turn * (0.5 + Math.random() * 0.95)); } // 맞은 쪽에서 비스듬히 되튐
      else { b.hit = null; if (v.wx || v.wy) { if (v.wx) b.a = Math.PI - b.a; if (v.wy) b.a = -b.a; b.a = wrap(b.a + (Math.random() - 0.5) * 0.5); pop(b, false); } }
    });
    M.forEach(function (f) { // 같은 적에 여러 알이 맞으면 한 번에 셈 (pile 알까지만, 보스가 녹지 않게). 숫자는 정박에 모아서 (화면이 숫자로 덮이지 않게)
      var d = K.dmg("bead", R.zip * (beat ? R.beat : 1) * (1 + (Math.min(f.nh, R.pile) - 1) * 0.5), Q.p), t = W.txt, h0 = f.hp; f.nh = 0; W.txt = 99; H.world.hurt(f, d, C, Math.cos(f.na), Math.sin(f.na), "dot"); W.txt = t; f.ns = (f.ns || 0) + d; if (f.dead || !beat) return;
      if (!f.boss && !f.bind) { f.vx = Math.cos(f.na) * 70; f.vy = Math.sin(f.na) * 50; } if (n++ < 16) W.fx.push({ k: "text", num: 1, hz: f.hz, x: f.x, y: f.y - f.h - 4, text: Math.max(1, Math.round(f.ns)), c: C, t: 0, max: 0.6, pop: 1 }); f.ns = 0;
    });
    if (beat && M.length) { H.fx.shake(4); H.fx.punch(0.014); } H.sfx.rosary("zip", Q.q); look(); Q.B.forEach(aim); spill(R.more);
  }
  function zip() {
    var u = K.b * 4, i = Math.floor(u); if (i > Q.q) { Q.q = i; bounce(); } u = Math.max(0, Math.min(1, u - i));
    Q.B.forEach(function (b) { var v = b.to, o = b.from; if (v.f && !v.f.dead) { v.x = v.f.x; v.y = v.f.y; v.hz = v.f.hz || 0; } b.px = b.x; b.py = b.y; b.x = o.x + (v.x - o.x) * u; b.y = o.y + (v.y - o.y) * u; b.h = o.h + (v.h - o.h) * u + Math.sin(u * Math.PI) * 9; b.hz = o.hz + (v.hz - o.hz) * u; });
  }
  function strike(perfect) { if (W.over || !Q) return; Q.p = perfect; if (W.chain || Q.m === "zip") return; Q.jolt = 1; if (Q.m === "orbit" && ++Q.wait >= Math.max(2, X.ROSARY.wait - H.cards.stat("bead").num)) go(perfect); }
  function step(dt) {
    if (!Q) { if (W.over) return; Q = { m: "back", x: W.x, y: W.y, r: 0, rot: 0, laps: 2, coil: 0, z: 0, t: 0, wait: 0, jolt: 0, all: [], B: [], off: {}, pop: [], L: [], warm: 0, room: W.room, p: false }; H.fx.slow(0.7, 0.5); H.fx.frame("heavy", C); H.fx.shake(12); H.sfx.rosary("snap"); } if (W.over) { if (flying()) gather(); return; }
    if (Q.warm >= 0 && P.on) warm(); Q.jolt *= Math.exp(-dt * 6); Q.rot += dt * (1.5 + Q.jolt * 5); Q.t += dt; Q.pop = Q.pop.filter(function (o) { return (o.t += dt) < 0.13; }); if (Q.room !== W.room) { Q.room = W.room; gather(); Q.m = "back"; Q.t = 0; Q.wait = 0; Q.all = []; }
    if (W.chain && Q.m !== "zip") scatter(); if (Q.m === "zip") { Q.r += (home() - Q.r) * Math.min(1, dt * 10); Q.hz = W.z || 0; if (W.chain) return zip(); Q.m = "home"; Q.t = 0; Q.wait = 0; Q.B.forEach(function (b, i) { b.from = { x: b.x, y: b.y, h: b.h, hz: b.hz }; b.at = i / Q.B.length * 0.22; }); H.sfx.rosary("go"); }
    if (Q.m === "home") { // 한 알씩 제자리로 돌아와 다시 꿰임
      Q.x = W.x; Q.y = W.y; Q.hz = W.z || 0; Q.r += (home() - Q.r) * Math.min(1, dt * 10);
      Q.B = Q.B.filter(function (b) { var u = Math.max(0, (Q.t - b.at) / 0.22), q = b.i / NUM * TAU * Q.laps + Q.rot, o = b.from; if (u >= 1) { delete Q.off[b.i]; return false; } u *= u; b.x = o.x + (W.x + Math.cos(q) * Q.r - o.x) * u; b.y = o.y + (W.y + Math.sin(q) * Q.r * SY - o.y) * u; b.h = o.h + (20 - o.h) * u; b.hz = o.hz + (Q.hz - o.hz) * u; b.a = Math.atan2(W.y - b.y, W.x - b.x); return true; });
      if (Q.B.length) return; gather();
    }
    var k = 1 - Math.exp(-dt * 13), u, r = Q.r, lp = 2, co = 0;
    if (Q.m === "out") {
      u = K.b - Q.b0; if (u < 1) { u = Math.max(0, u); var e = u * u * (3 - 2 * u); Q.x = Q.fx + (Q.tx - Q.fx) * e; Q.y = Q.fy + (Q.ty - Q.fy) * e; Q.z = Math.sin(u * Math.PI) * 46; r = u < 0.5 ? 40 : Q.R; K.lift(Q, dt); }
      else { Q.z *= Math.exp(-dt * 20); if (Math.floor(u) > Q.n) { tighten(Math.floor(u)); if (Q.m !== "out") return; } r = Q.R * TIGHT[Q.n - 1]; lp = [2, 3, 4.5, 7][Q.n - 1]; co = Q.n > 1 ? 1 : 0.4; }
      Q.all = Q.all.filter(function (f) { return !f.dead && !f.bind; }); Q.all.forEach(function (f, i) { var dx = f.x - Q.x, dy = f.y - Q.y, d = Math.hypot(dx, dy / SY) || 1, m = Math.max(6, Q.r * (0.35 + 0.5 * (i * 0.618 % 1))); f.vx = f.vy = 0; f.stun = Math.max(f.stun || 0, 0.15); if (d > m) { f.x -= dx * (1 - m / d) * Math.min(1, dt * 12); f.y -= dy * (1 - m / d) * Math.min(1, dt * 12); } });
    } else {
      Q.x = W.x; Q.y = W.y; Q.z = 0; Q.hz = W.z || 0; r = home() * (1 + Q.jolt * 0.06); if (Q.m === "back" && Q.t > 0.45) Q.m = "orbit"; if (Q.m === "back" && Q.t < 0.05) { Q.r = 0; Q.laps = 2; Q.coil = 0; }
      W.foes.slice().forEach(function (f) { if (f.dead || f.born < 0.1 || f.bt > W.t || W.over) return; var d = Math.hypot(f.x - Q.x, (f.y - Q.y) / SY * 0.9); if (Math.abs(d - Q.r) < 17 + f.r * 0.8) { f.bt = W.t + 0.45; touch(f, X.ROSARY.k); } });
    }
    Q.r += (r - Q.r) * k; Q.laps += (lp - Q.laps) * k; Q.coil += (co - Q.coil) * k;
  }
  function gather() { Q.m = "orbit"; Q.x = W.x; Q.y = W.y; Q.B = []; Q.off = {}; }
  function small(v) { // 나무 구슬 한 알 (7도트): v = 어두운 쪽(뒤) · 밝은 쪽(앞) · 번쩍
    return P.paint("bead108" + v, 7, 7, function (g) { var T = [["#1c0907", "#3c140c", "#662512", "#8e3d1c", "#b8642e"], ["#2a0d08", "#6a2412", "#a8441c", "#e07a30", "#ffe2a8"], ["#7a3a12", "#d07a2a", "#ffb850", "#ffe6a0", "#ffffff"]][v], x, y, d, s; for (y = 0; y < 7; y++) for (x = 0; x < 7; x++) { d = Math.hypot(x - 3, y - 3); if (d > 3.3) continue; s = (x - 2) + (y - 2); g.fillStyle = d > 2.5 ? T[0] : s <= 0 && x < 3 && y < 3 ? T[4] : s < 2 ? T[3] : s < 4 ? T[2] : T[1]; g.fillRect(x, y, 1, 1); } });
  }
  K.beadArt = small;
  function seat(i, cx, cy, r) { // 둘레를 돌 때 i 번째 알의 자리 [x, y, 앞인가]
    var q = i / NUM * TAU * Q.laps + Q.rot, s = Math.sin(q), lp = i / NUM * Q.laps, z = (13 + Math.sin(q + Math.floor(lp) * Math.PI + W.t * 0.8) * 8) * (1 - Q.coil) + (4 + lp * 5) * Q.coil; return [Math.round(cx + Math.cos(q) * r), Math.round(cy + s * r * SY - z), s >= 0];
  }
  function gold(big) { big.forEach(function (p) { P.light("255,215,110", p[0], p[1], 15, 0.5 + Q.jolt * 0.4); P.fx("bead_evo", P.loop("bead_evo", W.t, 8), p[0], p[1]); }); }
  function half(front) {
    var g = P.q, cx = K.ax(Q.x), cy = K.ay(Q.y) - Math.round(Q.z / P.U), r = Q.r / P.U, i, p, big = [], dim = small(front ? 1 : 0), hot = small(2); if (r < 3) return;
    for (i = 0; i < NUM; i++) { p = seat(i, cx, cy, r); if (p[2] !== front || Q.off[i]) continue; if (i % 27 === 0) big.push(p); else g.drawImage(Q.jolt > 0.45 && (i + Math.floor(W.t * 20)) % 3 === 0 ? hot : dim, p[0] - 3, p[1] - 3); } gold(big);
  }
  var AMBER = [0, 0, [150, 62, 16], [216, 104, 26], [255, 172, 62], [255, 226, 142], [255, 255, 244]];
  function tail(d, t) { // 날아가는 알 하나: 날아온 길에 남는 빛 꼬리 + 구슬 (열여섯 방향, t = 구슬 빛깔, 0 = 금구슬 자리라 꼬리만)
    return P.paint("beadtail" + d + t, 62, 62, function (g) { var V = H.vfx, F = V.field(62, 62), a = d / 16 * TAU + Math.PI; V.spike(F, 31, 31, a, 0, 30, 3.4, 5.6); V.spike(F, 31, 31, a + 0.1, 0, 20, 1.2, 4); V.stamp(F, 31, 31, 2, 4, 7, 2.4); V.bake(F, g, AMBER); if (t) g.drawImage(small(t), 28, 28); });
  }
  function dir(a) { return ((Math.round(a / TAU * 16) % 16) + 16) % 16; }
  function warm() { // 처음 나올 때 한꺼번에 굽느라 멈칫하지 않게, 미리 한 장면에 한 장씩
    var n = Q.warm++; if (n < 48) tail(n % 16, Math.floor(n / 16)); else if (n < 66) spark(n % 3, n % 2, Math.floor((n - 48) / 6)); else Q.warm = -1;
  }
  function spark(n, big, v) { // 부딪힌 자리의 나무 불꽃: 뾰족한 살이 사방으로 튐
    return P.paint("beadpop" + n + (big ? "B" : "") + v, 64, 64, function (g) { var V = H.vfx, F = V.field(64, 64), R = V.dice(n * 7 + v * 31 + 5), k = big ? 13 : 8, r = (big ? [20, 30, 31] : [12, 17, 19])[n], i, a; for (i = 0; i < k; i++) { a = (i + R() * 0.8) / k * TAU + v; V.spike(F, 32, 32, a, n === 2 ? r * 0.5 : 0, r * (0.5 + R() * 0.5), [3, 2.4, 1.1][n], [6.8, 5.6, 3.8][n]); } V.bake(F, g, AMBER); });
  }
  function beads() { // 흩어진 알: 꼬리 → 구슬 (스물일곱째마다 금구슬)
    var g = P.q, big = [], V = H.vfx; Q.B.forEach(function (b) { b.sx = K.ax(b.x); b.sy = K.ay(b.y) - Math.round(b.h / P.U) - Math.round(b.hz || 0); if (b.sx < -32 || b.sy < -32 || b.sx > P.w + 32 || b.sy > P.h + 32) { b.sx = null; return; } var gd = b.i % 27 === 0; if (gd) big.push([b.sx, b.sy]); V.put(tail(dir(b.a), gd ? 0 : b.i % 3 ? 1 : 2), b.sx, b.sy, 31, 31, false, 1, false); }); gold(big);
    Q.pop.forEach(function (o) { V.put(spark(Math.min(2, Math.floor(o.t / 0.044)), o.big, o.v), K.ax(o.x), K.ay(o.y) - Math.round(o.h / P.U) - Math.round(o.hz || 0), 32, 32, false, o.big ? 1 : 0.8, true); });
  }
  function flying() { return !!Q && (Q.m === "zip" || Q.m === "home"); }
  H.rosary = K.add("bead", {
    reset: function (w) { W = w; Q = null; hits = 0; }, strike: strike, step: step, state: function () { return Q; },
    under: function () { if (Q && Q.B.length) { var g0 = P.q; g0.fillStyle = "#08050c"; g0.globalAlpha = 0.35; Q.B.forEach(function (b) { g0.fillRect(K.ax(b.x) - 2, K.ay(b.y) - Math.round(b.hz || 0) - 1, 5, 2); }); g0.globalAlpha = 1; } if (!Q || Q.r < 4) return; H.hill.up(Q.hz || 0, function () { var g = P.q, x = K.ax(Q.x), y = K.ay(Q.y), r = Q.r / P.U, m = P.ramp(C); g.globalAlpha = 0.45; g.fillStyle = "#08050c"; P.ring(g, x, y, r - 3, r + 2, SY); g.globalAlpha = 1; if (Q.m === "out" && Q.n) { P.light(C, x, y, Math.round(r + 8), 0.25 + Q.jolt * 0.35, SY); g.fillStyle = m[3]; P.gua(g, x, y, r * 0.55, 4, 7, -Q.rot * 0.5, SY, 1); } }); },
    over: function () { if (Q && P.on && (Q.B.length || Q.pop.length)) beads(); },
    stand: function (L) { if (!Q || Q.r < 4) return; var d = Q.r * SY; L.push([Q.y - d * 0.8, function () { H.hill.up(Q.hz || 0, half.bind(null, false)); }], [Q.y + d * 0.8, function () { H.hill.up(Q.hz || 0, half.bind(null, true)); }]); },
    plain: function (g) { if (Q) Q.B.forEach(function (b) { g.fillStyle = "#e07a30"; g.beginPath(); g.arc(b.x, b.y - b.h, 5, 0, TAU); g.fill(); }); if (!Q || Q.r < 4) return; for (var i = 0; i < NUM; i += 2) { if (Q.off[i]) continue; var q = i / NUM * TAU * Q.laps + Q.rot; g.fillStyle = i % 27 < 1 ? "#ffd76e" : "#b8561f"; g.beginPath(); g.arc(Q.x + Math.cos(q) * Q.r, Q.y + Math.sin(q) * Q.r * SY - 16, i % 27 < 1 ? 8 : 4, 0, TAU); g.fill(); } }
  });
})();
