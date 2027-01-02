/**
 * 명상수련 천뢰 (hunt_dragon) — 낙뢰의 완성형: 먹 차원문에서 나온 용이 이단 둘레를 떠돌다가, 박자마다 적 사이를 훑고 지나가며 벼락을 내리침
 * - 등장: 여덟 박 (hunt_inkgate.js). 그동안 박자를 맞히면 먹구름에서 벼락이 떨어짐
 * - 평소: 둘레를 크게 돌며 떠 있음. 박자를 맞히면 가까운 적부터 차례로 꿰뚫는 길을 그어 날아감. 지나간 적마다 벼락 한 줄기
 * - 네 번째마다 포효: 화면의 적 여럿에게 한꺼번에 벼락
 * - 몸은 머리가 지나온 길을 그대로 따라감. 그리기는 hunt_drake.js (받은 용 그림)
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 벼락이 퍼지는 넓이 · 개수 = 꿰뚫는 적 · 빠르기 = 포효가 더 자주. 숫자는 hunt_rules.js 의 DRAGON
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, TAU = Math.PI * 2, W = null, D = null, C = X.ARTS.bolt.c, BLUE = "90,170,255", SY = 0.66, KEEP = 300;
  function ring() { return { a: Math.min(H.view.w * 0.38, 205), b: Math.min(H.view.h * 0.3, 190) * 0.8 }; }
  function orbit(q) { var r = ring(); return { x: W.x + Math.cos(q) * r.a, y: W.y + 10 + Math.sin(q) * r.b }; }
  function bolt(f, d, r, small) { // 그림은 hunt_thunder.js
    if (P.on) H.thunder.hit(f.x, f.y, !small); else H.arts.state().A.push({ k: "bolt", a: [f.x + (Math.random() - 0.5) * 60, f.y - 280], b: [f.x, f.y - f.h * 0.4], c: C, t: 0, max: 0.4, wide: true, gy: f.y }); H.world.hurt(f, d, C, 0, 1, true); H.arts.mark(f, "bolt", d);
    K.near(f.x, f.y, r, function (o) { if (o !== f) H.world.hurt(o, d * 0.5, C, o.x - f.x, o.y - f.y || 1, true); });
  }
  // 길: 머리 → 적 떼를 한 번에 길게 훑음 → 건너편 둘레 길로 빠져나감 (지나는 점을 모두 통과하는 부드러운 선). 가까이 모인 적은 한 점으로 쳐서 좁은 데서 맴돌지 않음
  function path(list) {
    var lx = H.view.w / 2 - 62, ly = H.view.h / 2, cx = 0, cy = 0, m = [], p, e, b, q, v, o = [], s = 0, i, k, j; function fit(f) { return { x: Math.max(W.x - lx, Math.min(W.x + lx, f.x)), y: Math.max(W.y - ly + 120, Math.min(W.y + ly - 60, f.y)) }; }
    list.forEach(function (f) { cx += f.x / list.length; cy += f.y / list.length; }); cx -= D.x; cy -= D.y; if (Math.hypot(cx, cy) < 90) { cx = Math.cos(D.h); cy = Math.sin(D.h); } list.sort(function (a, c) { return (a.x - c.x) * cx + (a.y - c.y) * cy; });
    list.forEach(function (f) { var t = fit(f), l = m[m.length - 1]; if ((!l || Math.hypot(t.x - l.x, t.y - l.y) > 105) && Math.hypot(t.x - D.x, t.y - D.y) > 70) m.push(t); });
    p = [{ x: D.x - Math.cos(D.h) * 60, y: D.y - Math.sin(D.h) * 60 }, { x: D.x, y: D.y }].concat(m); e = p[p.length - 1]; b = p[p.length - 2]; q = Math.atan2((e.y + (e.y - b.y) * 0.3 - W.y) / SY, e.x + (e.x - b.x) * 0.3 - W.x); v = Math.sign((e.x - W.x) * (e.y - b.y) - (e.y - W.y) * (e.x - b.x)) || 1;
    D.turn = v; D.q = q + v * 1.5; p.push(orbit(q + v * 0.7), orbit(D.q), orbit(D.q + v * 0.5));
    for (i = 1; i < p.length - 2; i++) for (k = 0; k < 14; k++) { j = k / 14; var a = p[i - 1], r = p[i], n = p[i + 1], z = p[i + 2], j2 = j * j, j3 = j2 * j, c = [-0.5 * j3 + j2 - 0.5 * j, 1.5 * j3 - 2.5 * j2 + 1, -1.5 * j3 + 2 * j2 + 0.5 * j, 0.5 * j3 - 0.5 * j2], x = a.x * c[0] + r.x * c[1] + n.x * c[2] + z.x * c[3], y = a.y * c[0] + r.y * c[1] + n.y * c[2] + z.y * c[3]; if (o.length) s += Math.hypot(x - o[o.length - 1].x, y - o[o.length - 1].y); o.push({ x: x, y: y, s: s, f: [] }); }
    list.forEach(function (f) { var t = fit(f); o.reduce(function (a, c) { return Math.hypot(c.x - t.x, c.y - t.y) < Math.hypot(a.x - t.x, a.y - t.y) ? c : a; }).f.push(f); }); // 적마다 가장 가까이 지나는 자리에서 벼락
    D.P = o; D.L = s; D.s = 0; D.pt = 0; D.at = 0; D.dur = Math.max(0.34, Math.min(0.8, H.music.bl * 0.98));
  }
  // 등장하는 동안: 먹구름에서 가까운 적에게 벼락
  function rain(perfect) { var S = H.cards.stat("bolt"); H.inkgate.flash(1); H.fx.shake(3); W.foes.filter(K.seen).sort(function (a, b) { return Math.hypot(a.x - W.x, a.y - W.y) - Math.hypot(b.x - W.x, b.y - W.y); }).slice(0, 2 + S.num + (perfect ? 1 : 0)).forEach(function (f) { bolt(f, K.dmg("bolt", X.DRAGON.k, perfect), X.DRAGON.r * S.size); }); }
  // 지나는 점에서 벼락. 그 적이 먼저 쓰러졌으면 가장 가까운 적에게
  function hit(o) {
    var l = o.f, S = H.cards.stat("bolt"); o.f = []; l.forEach(function (f) { if (W.over) return; if (f.dead) { var x = f.x, y = f.y; f = W.foes.filter(K.seen).reduce(function (a, c) { var d = Math.hypot(c.x - x, c.y - y); return d < a.d ? { d: d, f: c } : a; }, { d: 190, f: null }).f; } if (f) bolt(f, K.dmg("bolt", X.DRAGON.k, D.p), X.DRAGON.r * S.size); });
  }
  function rest() { if (D.P) D.P.forEach(function (o) { if (o.f.length) hit(o); }); } // 다음 박자가 먼저 오면 남은 벼락을 마저 내리침
  function strike(perfect) {
    if (W.over || !D) return; if (D.G) { if (D.G.T < 0 || D.G.T > 8) return; rain(perfect); return; } var S = H.cards.stat("bolt"), m = Math.min(X.DRAGON.aim + S.num + (perfect ? 1 : 0), 8), F = W.foes.filter(K.seen), L = [], c = { x: D.x, y: D.y }, i, b, big = ++D.n >= Math.max(2, Math.round(X.DRAGON.every / S.spd)); rest(); D.p = perfect; D.zap = 1;
    for (i = 0; i < m && F.length; i++) { b = F.reduce(function (a, f) { return !a || Math.hypot(f.x - c.x, f.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y) ? f : a; }, null); F.splice(F.indexOf(b), 1); L.push(b); c = b; } // 가까운 적부터 차례로
    if (L.length) path(L); H.sfx.dragon("go", big); H.fx.shake(big ? 9 : 3);
    if (big) { D.n = 0; D.roar = 1; H.fx.punch(0.05); H.fx.frame("line", C); H.buzz(30); var d = K.dmg("bolt", X.DRAGON.roar, perfect); W.foes.filter(K.seen).sort(function () { return Math.random() - 0.5; }).slice(0, X.DRAGON.many).forEach(function (f) { bolt(f, d, X.DRAGON.r * S.size, true); }); }
  }
  function born() {
    D = { x: W.x, y: W.y, h: Math.PI / 2, z: 0, q: 0, turn: 1, n: 0, t: 0, zap: 0, roar: 0, T: [], P: null, room: W.room, d: 0, side: 1, F: [], view: "D", k: H.drake.K, G: null, last: -1, wx: W.x, wy: W.y };
    if (P.on) D.G = H.inkgate.start(W); else { var o = orbit(-2.4); D.q = -2.4; D.x = o.x; D.y = o.y; D.z = 34; fill(); H.sfx.dragon("born"); }
  }
  function fill() { D.T = []; D.F = []; D.d = 0; D.side = D.turn > 0 === Math.sin(D.q) > 0 ? 1 : -1; for (var i = 0; i < KEEP; i++) { var q = orbit(D.q - D.turn * i * 0.02); D.T.push({ x: q.x, y: q.y, z: 30, d: -i * 3, k: H.drake.K }); } } // 방을 옮겼을 때: 둘레 길 위에 온몸을 놓음
  function turn(c) { // 좌우가 바뀌면 배가 아래로 오게 몸을 꼼. 금방 되돌아오면 없던 일로
    var s = c > 0.3 ? -1 : c < -0.3 ? 1 : D.side; if (s === D.side) return; if (D.F.length && D.d - D.F[0] < 84) D.F.shift(); else D.F.unshift(D.d); D.side = s;
  }
  function lay(g, b) { // 지나온 길을 남김
    var p = D.T[0], l = p ? Math.hypot(D.x - p.x, D.y - p.y) + Math.abs(D.z - p.z) * 0.5 : 9; if (l < 3) return; D.d += p ? l : 0; D.T.unshift({ x: D.x, y: D.y, z: D.z, d: D.d, k: D.kk || H.drake.K, g: g, b: b }); if (D.T.length > KEEP) D.T.length = KEEP; while (D.F.length && D.T[D.T.length - 1].d > D.F[D.F.length - 1]) D.F.pop();
  }
  function enter(dt) { // 등장: 문에서 나와 이단을 휘감음. 모든 자리는 이단을 따라감
    var I = H.inkgate, dx = W.x - D.wx, dy = W.y - D.wy, T = I.step(dt), U = K.U(), h, x = D.x, y = D.y, i, m; D.wx = W.x; D.wy = W.y; D.T.forEach(function (p) { if (p.g) { p.x += dx; p.y += dy; } }); D.x += dx; D.y += dy; x += dx; y += dy;
    if (T >= 5 && T < 8) {
      if (D.last < 5) { h = I.head(); m = D.G.M; D.z = W.z; for (i = 0; i <= 14; i++) { D.x = W.x + m.x * U; D.y = W.y + (m.y + (h[1] - m.y) * i / 14) * U; D.kk = h[2] * I.near(m.x, m.y + (h[1] - m.y) * i / 14); lay(true, false); } roar(); }
      h = I.head(); D.z = W.z; var fx = W.x + h[0] * U, fy = W.y + h[1] * U, n = Math.max(1, Math.ceil(Math.hypot(fx - D.x, fy - D.y) / 9)), ox = D.x, oy = D.y; D.k = h[2]; for (i = 1; i <= n; i++) { D.x = ox + (fx - ox) * i / n; D.y = oy + (fy - oy) * i / n; D.kk = h[2] * I.near((D.x - W.x) / U, (D.y - W.y) / U); if (T > 5.3) lay(true, h[3]); }
      if (Math.hypot(D.x - x, D.y - y) > 0.4) { D.h = Math.atan2(D.y - y, D.x - x); }
    }
    if (T >= 8 && D.last < 8) { D.k = D.kk = H.drake.K; D.q = Math.atan2((D.y - W.y) / SY, D.x - W.x); D.turn = I.spin(); land(); }
    D.last = T; if (T > I.end) D.G = null;
  }
  function roar() { D.roar = 1.6; D.zap = 1; H.sfx.dragon("born"); H.fx.stop(0.14); H.fx.slow(0.55, 0.4); H.fx.frame("heavy", C); H.fx.punch(0.12); H.fx.shake(18); H.buzz([40, 20, 70]); H.inkgate.flash(1); }
  function land() { // 휘감기가 끝나는 박: 둘레로 벼락이 쏟아짐
    var S = H.cards.stat("bolt"), i, a, x, y, R = H.arts.state().A; D.roar = 1; D.zap = 1; for (i = 0; i < 9; i++) { if (P.on && i % 2) continue; a = i / 9 * TAU + 0.2; x = W.x + Math.cos(a) * 150; y = W.y + Math.sin(a) * 104; if (P.on) H.thunder.hit(x, y, true, i * 0.035); else R.push({ k: "bolt", a: [x + (Math.random() - 0.5) * 70, y - 300], b: [x, y], c: C, t: -i * 0.02, max: 0.42, wide: true, gy: y }); }
    W.foes.filter(K.seen).slice(0, X.DRAGON.many).forEach(function (f) { bolt(f, K.dmg("bolt", X.DRAGON.roar * 1.6, true), X.DRAGON.r * S.size, true); }); H.sfx.dragon("go", true); H.fx.stop(0.09); H.fx.frame("line", C); H.fx.punch(0.09); H.fx.shake(14); H.buzz(50);
  }
  function step(dt) {
    H.thunder.step(dt); if (!D) { if (W.over) return; born(); } if (W.over) { D.G = null; return; } D.t += dt; D.zap *= Math.exp(-dt * 4); D.roar = Math.max(0, D.roar - dt * 2); var x, y, d, i, o2, S, k;
    if (D.room !== W.room) { D.room = W.room; D.P = null; if (!D.G || D.G.T > 8) { o2 = orbit(D.q); D.x = o2.x; D.y = o2.y; fill(); D.wx = W.x; D.wy = W.y; } }
    if (D.G) { enter(dt); if (W.over || !D.G || D.G.T < 8) return; } x = D.x; y = D.y;
    if (D.P) {
      D.pt += dt / D.dur; d = D.L * (1 - Math.pow(1 - Math.min(1, D.pt), 1.9)); S = H.cards.stat("bolt");
      while (D.at < D.P.length - 1 && D.P[D.at].s <= d) { hit(D.P[D.at]); D.x = D.P[D.at].x; D.y = D.P[D.at].y; lay(); D.at++; if (W.over) return; }
      var a = D.P[Math.max(0, D.at - 1)], b = D.P[D.at]; k = b.s > a.s ? Math.min(1, (d - a.s) / (b.s - a.s)) : 1; D.x = a.x + (b.x - a.x) * k; D.y = a.y + (b.y - a.y) * k; if (D.pt >= 1) { rest(); D.P = null; }
    } else { D.q += D.turn * dt * 1.15; o2 = orbit(D.q); k = 1 - Math.exp(-dt * 5); D.x += (o2.x - D.x) * k; D.y += (o2.y - D.y) * k; }
    D.z += (((P.on ? H.hill.z(D.x, D.y) : 0) + (D.P ? 20 : 30) + Math.sin(D.t * 2.6) * 7) - D.z) * Math.min(1, dt * 7); d = Math.hypot(D.x - x, D.y - y); if (d > 0.3) { i = Math.atan2(D.y - y, D.x - x); D.h += Math.atan2(Math.sin(i - D.h), Math.cos(i - D.h)) * Math.min(1, dt * 20); } lay();
  }

  // ---------- 그림 ----------
  function spark(g, a, b, r) { // 몸에서 몸으로 튀는 번개
    var q = Math.random() < 0.5 ? -1 : 1, k, x = a.x + a.nx * r * q, y = a.y + a.ny * r * q, x0 = x, y0 = y, ex = b.x + b.nx * r * q, ey = b.y + b.ny * r * q, nx, ny; for (k = 1; k <= 5; k++) { nx = x0 + (ex - x0) * k / 5 + (k < 5 ? (Math.random() - 0.5) * 20 : 0); ny = y0 + (ey - y0) * k / 5 + (k < 5 ? (Math.random() - 0.5) * 20 : 0); g.fillStyle = "#4f9cff"; P.line(g, x, y, nx, ny, 2); g.fillStyle = "#ffffff"; P.line(g, x, y, nx, ny); x = nx; y = ny; }
  }
  var SPOT = []; function spot(i, x, y, d, k, b) { var o = SPOT[i] || (SPOT[i] = { x: 0.5, y: 0.5, d: 0.5, k: 0.5, b: false }); o.x = x; o.y = y; o.d = d; o.k = k; o.b = b; return o; }
  function ready() { // 이번 장면의 몸을 미리 그려 둠 (뒤쪽은 이단 뒤에, 앞쪽은 맨 위에 놓음)
    D.C = null; if (D.T.length < 4 || (D.G && D.G.T < 5)) return; var L = [], a = 0, b, c, i, p; if (!D.G || D.G.T > 5.3) { p = D.T[0]; L.push(spot(a++, D.x / P.U + P.ox, D.y / P.U + P.oy - D.z, D.d + 0.1, D.k, p.g ? p.b : p.y < W.y - 8)); } for (i = 0; i < D.T.length; i++) { p = D.T[i]; L.push(spot(a++, p.x / P.U + P.ox, p.y / P.U + P.oy - p.z, p.d, p.k, p.g ? p.b : p.y < W.y - 8)); }
    c = D.C = H.drake.curve(L, { k: D.k, t: D.t, wave: D.G && D.G.T < 8 ? 4 : D.P ? 6 : 9 }); if (c.length < 20) { D.C = null; return; } a = c[0]; b = c[Math.min(c.length - 1, 40)]; b = Math.atan2(a.y - b.y, a.x - b.x); D.a0 = b; a = Math.abs(Math.cos(b)); if (D.view === "S" ? a < 0.5 : a < 0.7) D.view = Math.sin(b) < 0 ? "U" : "D"; else D.view = "S"; if (D.G && D.G.T < 6.2) D.view = "D"; else turn(Math.cos(b)); // 화면에 그려지는 머리 방향으로 배를 아래로
    H.drake.paint(c, { side: D.side, F: D.F, view: D.view, hot: D.zap > 0.05 ? (1 - D.zap) * H.drake.LEN * 1.5 : -99, all: D.roar > 1.3 && Math.floor(D.t * 30) & 1, deep: !!D.G });
  }
  function draw() {
    var g = P.q, c, i, n, x, y, r, m, near; c = D.C; if (c) {
      n = c.length; x = K.ax(W.x); y = K.ay(W.y) - W.z - 22; near = (!D.G || D.G.T > 8) && c.some(function (p, j) { return j % 6 === 0 && !p.b && Math.abs(p.x - x) < 24 && Math.abs(p.y - y) < 34; }); D.a = D.a === undefined ? 1 : D.a + ((near ? 0.5 : 1) - D.a) * 0.25; // 이단을 덮으면 비쳐 보임
      for (i = 24; i < n; i += 62) P.light(BLUE, Math.round(c[i].x), Math.round(c[i].y), 36, (0.12 + D.zap * 0.16) * D.a); g.globalAlpha = D.a; H.drake.show(1); g.globalAlpha = 1;
      for (i = 0; i < (D.zap > 0.4 ? 3 : Math.floor(D.t * 14) % 3 ? 1 : 0); i++) { r = Math.floor(Math.random() * Math.max(1, n - 60)); m = Math.min(n - 1, r + 24 + Math.floor(Math.random() * 30)); spark(g, c[r], c[m], 9); }
      m = c[Math.min(n - 1, D.view === "S" ? 26 : 16)]; x = Math.round(m.x + Math.cos(D.a0) * 8); y = Math.round(m.y + Math.sin(D.a0) * 8); if (D.roar > 0.7) P.light("170,225,255", x, y, 36, (D.roar - 0.7) * 0.5); if (D.roar > 0.1) { g.fillStyle = "#e8fbff"; r = 24 + (1.6 - D.roar) * 90; g.globalAlpha = Math.min(1, D.roar); P.ring(g, x, y, r - 2, r, 0.92); P.ring(g, x, y, r * 0.66 - 1, r * 0.66, 0.92); g.globalAlpha = 1; }
    } if (D.G) H.inkgate.front();
  }
  H.warm.add("bolt", function () { return [H.drake.warm, H.inkgate.warm]; });
  H.dragon = K.add("bolt", {
    reset: function (w) { W = w; D = null; H.thunder.reset(); }, strike: strike, step: step, state: function () { return D && D.T.length ? { D: D, T: D.G ? D.G.T : 99, x: D.x, y: D.y, c: { x: D.T.reduce(function (s, p) { return s + p.x; }, 0) / D.T.length, y: D.T.reduce(function (s, p) { return s + p.y; }, 0) / D.T.length } } : null; },
    under: function () { if (!D || !P.on) return; H.thunder.under(); ready(); if (!D.C) return; var g = P.q, i, tr = D.T, p; g.fillStyle = "#04030c"; g.globalAlpha = 0.32; for (i = 2; i < tr.length && i < 190; i += 7) { p = tr[i]; if (p.g) continue; P.ring(g, K.ax(p.x), K.ay(p.y) - Math.round(H.hill.z(p.x, p.y)), 0, Math.max(3, 12 - i * 0.045), 0.42); } g.globalAlpha = 1; },
    stand: function (L) { if (D && P.on && D.G) L.push([W.y - 2, function () { if (D && D.G) H.inkgate.back(); }]); if (D && D.C && D.C.some(function (p) { return p.b; })) L.push([W.y - 1, function () { H.drake.show(0); }]); },
    over: function () { if (!D || !P.on) return; if (D.P) D.P.forEach(function (o) { o.f.forEach(function (f) { if (!f.dead) H.thunder.aim(f, D.t); }); }); draw(); H.thunder.over(); },
    plain: function (g) { if (!D || D.T.length < 2) return; [["#141a5c", 24], ["#3f6cff", 16], ["#e8fbff", 5]].forEach(function (c) { g.strokeStyle = c[0]; g.lineWidth = c[1]; g.lineCap = g.lineJoin = "round"; g.beginPath(); D.T.slice(0, 90).forEach(function (p, i) { if (i) g.lineTo(p.x, p.y - p.z); else g.moveTo(p.x, p.y - p.z); }); g.stroke(); }); g.fillStyle = "#3f6cff"; g.beginPath(); g.arc(D.x, D.y - D.z, 22, 0, TAU); g.fill(); g.fillStyle = "#ffe06a"; g.beginPath(); g.arc(D.x + Math.cos(D.h) * 10, D.y - D.z - 6, 5, 0, TAU); g.fill(); }
  });
})();
