/**
 * 명상수련 천뢰 (hunt_dragon) — 낙뢰의 완성형: 번개로 된 용이 이단 둘레를 떠돌다가, 박자마다 적 사이를 훑고 지나가며 벼락을 내리침
 * - 평소: 둘레를 크게 돌며 떠 있음. 박자를 맞히면 가까운 적부터 차례로 꿰뚫는 길을 그어 날아감. 지나간 적마다 벼락 한 줄기
 * - 네 번째마다 포효: 화면의 적 여럿에게 한꺼번에 벼락
 * - 몸은 머리가 지나온 길을 그대로 따라감 (길에서 일정한 간격으로 마디를 놓음)
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 벼락이 퍼지는 넓이 · 개수 = 꿰뚫는 적 · 빠르기 = 포효가 더 자주. 숫자는 hunt_rules.js 의 DRAGON
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, TAU = Math.PI * 2, W = null, D = null, C = X.ARTS.bolt.c, BLUE = "110,160,255", SEG = 46, GAP = 6.2, SY = 0.66;
  var T = ["#070a24", "#141a5c", "#2338b8", "#3f6cff", "#6fa6ff", "#a8dcff", "#e8fbff", "#ffffff"];
  function ring() { return { a: Math.min(H.view.w * 0.38, 205), b: Math.min(H.view.h * 0.3, 190) * 0.8 }; }
  function orbit(q) { var r = ring(); return { x: W.x + Math.cos(q) * r.a, y: W.y + 10 + Math.sin(q) * r.b }; }
  function bolt(f, d, r) {
    H.arts.state().A.push({ k: "bolt", a: [f.x + (Math.random() - 0.5) * 60, f.y - 280], b: [f.x, f.y - f.h * 0.4], c: C, t: 0, max: 0.4, wide: true, gy: f.y }); H.world.hurt(f, d, C, 0, 1, true); H.arts.mark(f, "bolt", d);
    K.near(f.x, f.y, r, function (o) { if (o !== f) H.world.hurt(o, d * 0.5, C, o.x - f.x, o.y - f.y || 1, true); });
  }
  // 길: 머리 → 적들 → 둘레 길로 돌아가는 곡선 (지나는 점을 모두 통과하는 부드러운 선)
  function path(list) {
    var p = [{ x: D.x - Math.cos(D.h) * 40, y: D.y - Math.sin(D.h) * 40 }, { x: D.x, y: D.y }].concat(list.map(function (f) { var lx = H.view.w / 2 - 62, ly = H.view.h / 2; return { x: Math.max(W.x - lx, Math.min(W.x + lx, f.x)), y: Math.max(W.y - ly + 120, Math.min(W.y + ly - 60, f.y)), f: f }; })), e = p[p.length - 1], b = p[p.length - 2], q = Math.atan2((e.y + (e.y - b.y) * 0.3 - W.y) / SY, e.x + (e.x - b.x) * 0.3 - W.x), v = Math.sign((e.x - W.x) * (e.y - b.y) - (e.y - W.y) * (e.x - b.x)) || 1, o = [], s = 0, i, k, j;
    D.turn = v; D.q = q + v * 0.9; p.push(orbit(q + v * 0.45), orbit(D.q), orbit(D.q + v * 0.4));
    for (i = 1; i < p.length - 2; i++) for (k = 0; k < 14; k++) { j = k / 14; var a = p[i - 1], m = p[i], n = p[i + 1], z = p[i + 2], j2 = j * j, j3 = j2 * j, c = [-0.5 * j3 + j2 - 0.5 * j, 1.5 * j3 - 2.5 * j2 + 1, -1.5 * j3 + 2 * j2 + 0.5 * j, 0.5 * j3 - 0.5 * j2], x = a.x * c[0] + m.x * c[1] + n.x * c[2] + z.x * c[3], y = a.y * c[0] + m.y * c[1] + n.y * c[2] + z.y * c[3]; if (o.length) s += Math.hypot(x - o[o.length - 1].x, y - o[o.length - 1].y); o.push({ x: x, y: y, s: s, f: k ? null : m.f }); }
    D.P = o; D.L = s; D.s = 0; D.pt = 0; D.at = 0; D.dur = Math.max(0.34, Math.min(0.75, H.music.bl * 0.95));
  }
  function strike(perfect) {
    if (W.over || !D) return; var S = H.cards.stat("bolt"), m = Math.min(X.DRAGON.aim + S.num + (perfect ? 1 : 0), 8), F = W.foes.filter(K.seen), L = [], c = { x: D.x, y: D.y }, i, b, big = ++D.n >= Math.max(2, Math.round(X.DRAGON.every / S.spd)); D.p = perfect; D.zap = 1;
    for (i = 0; i < m && F.length; i++) { b = F.reduce(function (a, f) { return !a || Math.hypot(f.x - c.x, f.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y) ? f : a; }, null); F.splice(F.indexOf(b), 1); L.push(b); c = b; } // 가까운 적부터 차례로
    if (L.length) path(L); H.sfx.dragon("go", big); H.fx.shake(big ? 9 : 3);
    if (big) { D.n = 0; D.roar = 1; H.fx.punch(0.05); H.fx.frame("line", C); H.buzz(30); var d = K.dmg("bolt", X.DRAGON.roar, perfect); W.foes.filter(K.seen).sort(function () { return Math.random() - 0.5; }).slice(0, X.DRAGON.many).forEach(function (f) { bolt(f, d, X.DRAGON.r * S.size); }); }
  }
  function step(dt) {
    if (!D) { if (W.over) return; var o = orbit(-2.4); D = { x: o.x, y: o.y - 330, h: Math.PI / 2, z: 40, q: -2.4, turn: 1, n: 0, t: 0, zap: 1, roar: 1, T: [], P: null, face: -1, room: W.room }; H.fx.slow(0.95, 0.5); H.fx.stop(0.1); H.fx.frame("heavy", C); H.fx.punch(0.1); H.fx.shake(16); H.sfx.dragon("born"); H.buzz([40, 20, 60]); for (o = 0; o < 90; o++) D.T.push({ x: D.x, y: D.y - o * 5, z: 40 }); }
    if (W.over) return; D.t += dt; D.zap *= Math.exp(-dt * 4); D.roar = Math.max(0, D.roar - dt * 2); var x = D.x, y = D.y, d, i, o2, S;
    if (D.room !== W.room) { D.room = W.room; o2 = orbit(D.q); D.P = null; D.x = x = o2.x; D.y = y = o2.y; D.T = []; for (i = 0; i < 90; i++) { var q = orbit(D.q - D.turn * i * 0.022); D.T.push({ x: q.x, y: q.y, z: 30 }); } }
    if (D.P) {
      D.pt += dt / D.dur; d = D.L * (1 - Math.pow(1 - Math.min(1, D.pt), 1.9)); S = H.cards.stat("bolt");
      while (D.at < D.P.length - 1 && D.P[D.at].s <= d) { var f = D.P[D.at].f; D.P[D.at].f = null; if (f && !f.dead) bolt(f, K.dmg("bolt", X.DRAGON.k, D.p), X.DRAGON.r * S.size); D.at++; if (W.over) return; }
      var a = D.P[Math.max(0, D.at - 1)], b = D.P[D.at], k = b.s > a.s ? Math.min(1, (d - a.s) / (b.s - a.s)) : 1; D.x = a.x + (b.x - a.x) * k; D.y = a.y + (b.y - a.y) * k; if (D.pt >= 1) D.P = null;
    } else { D.q += D.turn * dt * 1.15; o2 = orbit(D.q); k = 1 - Math.exp(-dt * 5); D.x += (o2.x - D.x) * k; D.y += (o2.y - D.y) * k; }
    D.z += (((P.on ? H.hill.z(D.x, D.y) : 0) + (D.P ? 20 : 34) + Math.sin(D.t * 2.6) * 7) - D.z) * Math.min(1, dt * 7); d = Math.hypot(D.x - x, D.y - y); if (d > 0.3) { i = Math.atan2(D.y - y, D.x - x); D.h += Math.atan2(Math.sin(i - D.h), Math.cos(i - D.h)) * Math.min(1, dt * 20); if (Math.abs(Math.cos(D.h)) > 0.16) D.face = Math.cos(D.h) > 0 ? 1 : -1; }
    if (!D.T.length || Math.hypot(D.x - D.T[0].x, D.y - D.T[0].y) > 3) { D.T.unshift({ x: D.x, y: D.y, z: D.z }); if (D.T.length > 130) D.T.length = 130; }
  }

  // ---------- 그림 ----------
  function body() { // 길을 따라 GAP 도트마다 한 마디 [x, y, 굵기, 위쪽(등) 방향]
    var out = [], tr = D.T, need = 0, s = 0, i, a, b, l, g = GAP * P.U, px = D.x, py = D.y, pz = D.z; for (i = 0; i < tr.length && out.length < SEG; i++) { a = { x: px, y: py, z: pz }; b = tr[i]; l = Math.hypot(b.x - a.x, b.y - a.y); while (l > 0 && s + l >= need && out.length < SEG) { var k = (need - s) / l; out.push([a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k]); need += g; } s += l; px = b.x; py = b.y; pz = b.z; }
    return out.map(function (p, j) { // 물결치는 몸: 길의 옆으로 구불구불 (목에서는 작게, 가운데에서 크게)
      var u = j / SEG, r = u < 0.12 ? 9 + u * 22 : 12 * Math.pow(1 - (u - 0.12) / 0.88, 0.62) + 1.2, e = out[Math.max(0, j - 2)], f = out[Math.min(out.length - 1, j + 2)], dx = e[0] - f[0], dy = e[1] - e[2] * P.U - f[1] + f[2] * P.U, l = Math.hypot(dx, dy) || 1, w = Math.sin(D.t * 5.5 - j * 0.36) * Math.min(1, j / 9) * (D.P ? 9 : 13);
      return [Math.round(K.ax(p[0]) - dy / l * w), Math.round(K.ay(p[1]) - p[2] + dx / l * w), Math.max(2, Math.round(r)), p[0], p[1]];
    });
  }
  function orb(r, v) { // 몸 한 마디: 위는 밝고 아래는 배 (v = 0 보통 · 1 비늘 줄 · 2 번개가 지나감)
    return P.paint("drb" + r + "/" + v, r * 2 + 1, r * 2 + 1, function (g) { var x, y, d, s, c; for (y = -r; y <= r; y++) for (x = -r; x <= r; x++) { d = Math.hypot(x, y) / (r + 0.3); if (d > 1) continue; s = y / r; c = s > 0.5 ? (v === 1 ? 4 : 5) : s > 0.32 ? 1 : s < -0.62 ? 4 : s < -0.25 ? 3 : 2; if (v === 1 && c > 1 && c < 4) c--; if (v === 2) c = Math.min(7, c + 3); g.fillStyle = T[c]; g.fillRect(x + r, y + r, 1, 1); } });
  }
  function rim(r) { return P.paint("drr" + r, r * 2 + 5, r * 2 + 5, function (g) { g.fillStyle = T[0]; P.ring(g, r + 2, r + 2, 0, r + 2, 1); }); }
  function fin(h, e, c) { return P.paint("drf" + h + "/" + e + "/" + c, 21, 16, function (g) { g.fillStyle = T[0]; K.poly(g, [[6, 15], [14, 15], [10 + e, 10 - h]]); g.fillStyle = T[c]; K.poly(g, [[7, 15], [13, 15], [10 + e * 0.9, 12 - h]]); }); }
  function spark(g, B, i, j) { // 몸에서 몸으로 튀는 번개
    var q = Math.random() < 0.5 ? -1 : 1, a = [B[i][0], B[i][1] + q * B[i][2]], b = [B[j][0], B[j][1] + q * B[j][2]], k, x = a[0], y = a[1], nx, ny; for (k = 1; k <= 5; k++) { nx = a[0] + (b[0] - a[0]) * k / 5 + (k < 5 ? (Math.random() - 0.5) * 22 : 0); ny = a[1] + (b[1] - a[1]) * k / 5 + (k < 5 ? (Math.random() - 0.5) * 22 + q * 6 : 0); g.fillStyle = "#6fa6ff"; P.line(g, x, y, nx, ny, 2); g.fillStyle = k & 1 ? "#ffffff" : "#ffe98a"; P.line(g, x, y, nx, ny); x = nx; y = ny; }
  }
  function leg(g, B, i, s) { var b = B[i], n = B[i - 1] || b, dx = n[0] - b[0], dy = n[1] - b[1], l = Math.hypot(dx, dy) || 1, sw = Math.sin(D.t * 7 + i) * 3, x = b[0], y = b[1] + b[2] - 3, kx = x - dx / l * 5 + s * 4, ky = y + 6, fx = kx - dx / l * 7 + sw, fy = ky + 5; dx /= l; [[T[0], 3], [T[3], 1]].forEach(function (c) { g.fillStyle = c[0]; P.line(g, x, y, kx, ky, 3 + c[1]); P.line(g, kx, ky, fx, fy, 2 + c[1]); }); g.fillStyle = T[7]; [-3, 0, 3].forEach(function (q) { P.line(g, fx, fy, fx + q + dx * 3, fy + 4); }); }
  function draw() {
    var g = P.q, B = body(), i, b, r, hot = (1 - D.zap) * SEG * 1.6, im, e, t, x, y, n = B.length; if (!n) return; var near = B.some(function (q, j) { return j % 4 === 0 && Math.abs(q[0] - K.ax(W.x)) < 16 && q[1] > K.ay(W.y) - W.z - 46 && q[1] < K.ay(W.y) - W.z + 4; }); D.a = D.a === undefined ? 1 : D.a + ((near ? 0.5 : 1) - D.a) * 0.25; g.globalAlpha = D.a; // 이단을 덮으면 비쳐 보임
    for (i = 3; i < n; i += 6) P.light(BLUE, B[i][0], B[i][1], 34, (0.3 + D.zap * 0.4) * D.a); g.globalAlpha = D.a;
    for (i = n - 1; i >= 0; i--) { b = B[i]; im = rim(b[2]); g.drawImage(im, b[0] - b[2] - 2, b[1] - b[2] - 2); }
    for (i = n - 2; i > 3; i -= 2) { b = B[i]; t = B[i + 1]; e = Math.max(-5, Math.min(5, Math.round((t[0] - b[0]) * 0.9 + Math.sign(t[0] - b[0]) * 3))); im = fin(3 + Math.round(b[2] * 0.5), e, i % 4 ? 5 : 6); g.drawImage(im, b[0] - 10, b[1] - b[2] - 12); } // 등지느러미
    if (n > 30) { leg(g, B, 29, 1); leg(g, B, 11, 1); }
    for (i = n - 1; i >= 0; i--) { b = B[i]; im = orb(b[2], Math.abs(i - hot) < 3 && D.zap > 0.05 ? 2 : i % 3 === 0 ? 1 : 0); g.drawImage(im, b[0] - b[2], b[1] - b[2]); }
    if (n > 30) { leg(g, B, 30, -1); leg(g, B, 12, -1); } b = B[n - 1]; t = B[Math.max(0, n - 4)]; e = Math.atan2(b[1] - t[1], b[0] - t[0]); [-0.7, -0.25, 0.2, 0.65].forEach(function (q, j) { x = b[0] + Math.cos(e + q) * (11 + (j & 1) * 5); y = b[1] + Math.sin(e + q) * (11 + (j & 1) * 5); g.fillStyle = T[0]; P.line(g, b[0], b[1], x, y, 4); g.fillStyle = T[j & 1 ? 6 : 5]; P.line(g, b[0], b[1], x, y, 2); }); // 꼬리 깃
    for (e = 0; e < (D.zap > 0.4 ? 2 : 1); e++) { i = 3 + Math.floor(Math.random() * 32); t = i + 5 + Math.floor(Math.random() * 6); if (B[t]) spark(g, B, i, t); }
    var up = Math.atan2(-Math.sin(D.h), Math.abs(Math.cos(D.h))), f = Math.max(0, Math.min(8, 4 + Math.round(up / (Math.PI / 8)))); b = B[0]; K.pic("dragon", f, b[0], b[1], { flip: D.face > 0 }); if (D.zap > 0.75 && Math.floor(D.t * 30) & 1) { g.globalCompositeOperation = "lighter"; K.pic("dragon", f, b[0], b[1], { flip: D.face > 0 }); g.globalCompositeOperation = "source-over"; } g.globalAlpha = 1;
    x = b[0] + Math.cos(D.h) * 40; y = b[1] + Math.sin(D.h) * 40; if (D.zap > 0.15 || D.roar) P.light("190,225,255", x, y, 30 + Math.round(D.roar * 16), 0.3 + D.zap * 0.5); if (D.roar > 0.1) { g.fillStyle = "#e8fbff"; r = 18 + (1 - D.roar) * 60; g.globalAlpha = D.roar; P.ring(g, Math.round(x), Math.round(y), r - 2, r, 1); P.ring(g, Math.round(x), Math.round(y), r * 0.7 - 1, r * 0.7, 1); g.globalAlpha = 1; }
  }
  H.dragon = K.add("bolt", {
    reset: function (w) { W = w; D = null; }, strike: strike, step: step, state: function () { return D ? { D: D, x: D.x, y: D.y, c: { x: D.T.reduce(function (s, p) { return s + p.x; }, 0) / D.T.length, y: D.T.reduce(function (s, p) { return s + p.y; }, 0) / D.T.length } } : null; },
    under: function () { if (!D) return; var g = P.q, tr = D.T, i, p; g.fillStyle = "#04030c"; g.globalAlpha = 0.34; for (i = 0; i < tr.length; i += 5) { p = tr[i]; P.ring(g, K.ax(p.x), K.ay(p.y) - Math.round(P.on ? H.hill.z(p.x, p.y) : 0), 0, Math.max(3, 11 - i * 0.1), 0.45); } g.globalAlpha = 1; },
    over: function () { if (D && P.on) draw(); },
    plain: function (g) { if (!D || D.T.length < 2) return; [["#141a5c", 24], ["#3f6cff", 16], ["#e8fbff", 5]].forEach(function (c) { g.strokeStyle = c[0]; g.lineWidth = c[1]; g.lineCap = g.lineJoin = "round"; g.beginPath(); D.T.slice(0, 90).forEach(function (p, i) { if (i) g.lineTo(p.x, p.y - p.z); else g.moveTo(p.x, p.y - p.z); }); g.stroke(); }); g.fillStyle = "#3f6cff"; g.beginPath(); g.arc(D.x, D.y - D.z, 22, 0, TAU); g.fill(); g.fillStyle = "#ffe06a"; g.beginPath(); g.arc(D.x + Math.cos(D.h) * 10, D.y - D.z - 6, 5, 0, TAU); g.fill(); }
  });
})();
