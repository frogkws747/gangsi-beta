/**
 * 명상수련 이기어검 (hunt_sword) — 삼재부의 완성형: 벼락 맞은 나무 검 다섯 자루가 등 뒤에 떠서, 박자를 맞힐 때마다 날아가 벰
 * - 소환: 벼락이 다섯 번 떨어지며 바깥에서 가운데로 한 자루씩 나타남 → 다 모이면 둘레를 밀어냄
 * - 한 번의 베기: 당김(PULL) → 찌름(DASH) → 뚫고 지나감(THRU) → 한 바퀴 돌며 돌아옴. 박자마다 다섯 자루가 조금씩 어긋나게 출발하고, 다음 박자 전에 등 뒤로 다 모이게 돌아오는 빠르기를 노래에 맞춤
 * - 초록 구슬 = 벼락 베기: 부적 대신 검이 두 배로 세게 베고 그 자리에 벼락이 떨어짐
 * - 키운 것은 그대로: 힘 = 피해 · 넓이 = 지나가며 베는 폭과 벼락 넓이 · 개수 = 한 번 더 베는 검의 수
 * - 그림: assets/pixel/sword.webp (tools/sword_dots.py). 24방향 × 오방색 다섯. 숫자는 hunt_rules.js 의 SWORD
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, TAU = Math.PI * 2, W = null, SW = null, CUT = [], C = "130,195,255";
  var HOME = [-70, -35, 0, 35, 70], ORDER = [0, 4, 1, 3, 2], BORN = 0.08, GAP = 0.085, PULL = 0.05, DASH = 0.085, THRU = 0.055;
  var TAS = [["#1c4aa0", "#5aa8ff"], ["#8c1222", "#ff5a4a"], ["#a86808", "#ffd84a"], ["#8292aa", "#f2f6ff"], ["#2c1c4c", "#8a68d0"]];
  function U() { return P.on ? P.U : 1.5; }
  function turn(a, b) { return ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; }
  function alive(f) { return f && !f.dead; }
  function spot(f) { return [f.x, f.y - f.h * 0.45]; }

  // 등 뒤 부채꼴 자리: 박자에 맞춰 살짝 벌어지고, 옆을 보면 등 쪽으로 옮겨 감
  function rest(s) {
    var u = U(), a = s.h + Math.sin(SW.t * 1.7 + s.i) * 0.035, r = (43 + W.pulse * 5) * u, dx = (W.face === "left" ? 7 : W.face === "right" ? -7 : 0) * u;
    return { x: W.x + dx + Math.sin(a) * r, y: W.y - 30 * u - Math.cos(a) * (r + 9 * u) + Math.sin(SW.t * 2.3 + s.i * 1.3) * 1.6 * u, a: a };
  }
  function make() {
    SW = { t: 0, done: false, L: HOME.map(function (h, i) { return { i: i, h: h / 360 * TAU, x: W.x, y: W.y, a: h / 360 * TAU, m: "none", t: 0, lit: 0, q: [], old: [], vx: 0, vy: 0 }; }) };
    H.fx.slow(0.95, 0.5);
  }
  function born(s, n) { // 벼락과 함께 한 자루
    var r = rest(s); s.m = "home"; s.x = r.x; s.y = r.y; s.a = r.a; s.lit = 0.2; H.sfx.sword("born", n); H.fx.shake(6);
    bolt(r.x, r.y + 20 * U());
  }
  function bolt(x, gy) { H.arts.state().A.push({ k: "bolt", a: [x, gy - 260], b: [x, gy], c: X.ARTS.bolt.c, t: 0, max: 0.4, wide: true, gy: gy }); }
  function gather() { // 다섯 자루가 다 모임
    SW.done = true; var y = W.y - 32 * U(), R = X.SWORD.gather, d = H.world.power(null) * X.SWORD.k * H.cards.stat("green").dmg * 2;
    W.fx.push({ k: "ring", x: W.x, y: y, r: R, c: C, t: 0, max: 0.45 }); SW.L.forEach(function (s) { s.lit = 0.14; });
    H.fx.stop(0.12); H.fx.frame("heavy", C); H.fx.punch(0.1); H.fx.shake(16); H.sfx.sword("all"); H.buzz([40, 20, 60]);
    W.foes.slice().forEach(function (f) { if (alive(f) && Math.hypot(f.x - W.x, f.y - W.y) < R + f.r) H.world.hurt(f, d, C, f.x - W.x, f.y - W.y, true); });
  }

  // 박자를 맞힘: 등 뒤에 있거나, 돌아오던 검 · 막 벤 검이 저마다 적 하나씩. big = 초록 구슬(벼락 베기)
  function strike(perfect, big) {
    if (!SW || !SW.done || W.over) return; var S = H.cards.stat("green"), R = X.SWORD, n = {}, free, F, d, i, s;
    F = W.foes.filter(function (f) { f._d = Math.hypot(f.x - W.x, f.y - W.y); return !f.dead && f.born > 0.2 && f._d < R.reach; }).sort(function (a, b) { return a._d - b._d; });
    free = SW.L.filter(function (s) { return s.m === "home" || s.m === "back" || s.m === "thru" && !s.q.length; }); if (!F.length || !free.length) return;
    d = H.world.power(null) * R.k * S.dmg * (perfect ? 1.15 : 1) * (big ? R.big : 1);
    function give(s, j) { var k = j % F.length; n[k] = (n[k] || 0) + 1; s.q.push([F[k], d * (n[k] > 1 ? R.same : 1)]); } // 같은 적을 또 베면 덜 아픔
    for (i = 0; i < free.length; i++) { s = free[i]; s.q = []; give(s, i); s.big = big; s.w = (big ? 1.4 : 1) * 15 * S.size; s.R = 40 * S.size; s.back = Math.max(0.1, H.music.bl * 0.86 - PULL - DASH - THRU - 0.055); aim(s, -i * 0.013, PULL); }
    for (i = 0; i < S.num; i++) give(free[i % free.length], free.length + i);
    H.sfx.sword("go"); if (big) { H.fx.frame("line", C); H.fx.punch(0.02); }
  }
  function aim(s, t, p) { s.to = s.q.shift(); s.m = "aim"; s.t = t; s.pull = p; s.fx = s.x; s.fy = s.y; s.fa = s.a; s.p = spot(s.to[0]); }
  function hit(s) {
    var f = s.to[0], d = s.to[1], dx = Math.sin(s.a), dy = -Math.cos(s.a), x0 = s.sx, y0 = s.sy, x1 = s.p[0], y1 = s.p[1], L = Math.hypot(x1 - x0, y1 - y0) || 1;
    CUT.push({ x: x1, y: y1, a: s.a + (s.i % 2 ? 0.9 : -0.9), t: 0, z: s.big ? 1.6 : 1 }); if (CUT.length > 24) CUT.shift();
    if (alive(f)) H.world.hurt(f, d, C, dx, dy);
    W.foes.slice().forEach(function (o) { // 지나간 길에 있던 적
      if (o === f || o.dead) return; var ox = o.x - x0, oy = o.y - o.h * 0.45 - y0, k = (ox * dx + oy * dy); if (k < 0 || k > L + 20) return;
      if (Math.abs(ox * dy - oy * dx) < s.w + o.r * 0.6) H.world.hurt(o, d * X.SWORD.line, C, dx, dy, true);
    });
    if (s.big && !W.over) { bolt(f.x, f.y); W.fx.push({ k: "ring", x: x1, y: y1, r: s.R, c: C, t: 0, max: 0.25 }); if (alive(f)) H.arts.mark(f, "bolt", d * 0.5);
      W.foes.slice().forEach(function (o) { if (o !== f && !o.dead && Math.hypot(o.x - x1, o.y - o.h * 0.45 - y1) < s.R + o.r) H.world.hurt(o, d * 0.5, C, o.x - x1, o.y - y1, true); }); }
    H.fx.kick(dx, dy, s.big ? 4 : 2.4); H.fx.shake(s.big ? 6 : 2.5); H.sfx.sword("cut", s.i);
  }

  function step(dt) {
    CUT = CUT.filter(function (c) { return (c.t += dt) < 0.2; });
    if (!W.evo.green) return; if (!SW) { if (W.over) return; make(); }
    SW.t += dt; if (!SW.done && !W.over) { ORDER.forEach(function (i, n) { if (SW.L[i].m === "none" && SW.t >= BORN + n * GAP) born(SW.L[i], n); }); if (SW.t >= BORN + 5 * GAP + 0.1) gather(); }
    SW.L.forEach(function (s) {
      if (s.m === "none") return; var r, u, e, a, x = s.x, y = s.y, G = U(); s.lit = Math.max(0, s.lit - dt); s.t += dt;
      if (s.m !== "home" && s.t > 0) { s.old.unshift([s.x, s.y, s.a]); s.old.length = Math.min(s.old.length, 4); } else if (s.old.length) s.old.pop();
      if (s.to && alive(s.to[0]) && (s.m === "aim" || s.m === "dash")) s.p = spot(s.to[0]);
      if (s.m === "home" || s.m === "aim" && s.t < 0) { r = rest(s); e = 1 - Math.exp(-dt * 16); s.x += (r.x - s.x) * e; s.y += (r.y - s.y) * e; s.a += turn(s.a, r.a) * e; if (s.m === "aim") { s.fx = s.x; s.fy = s.y; s.fa = s.a; } }
      else if (s.m === "aim") { u = Math.min(1, s.t / s.pull); a = Math.atan2(s.p[0] - s.fx, s.fy - s.p[1]); s.a = s.fa + turn(s.fa, a) * u; e = Math.sin(u * Math.PI / 2) * 11 * G; s.x = s.fx - Math.sin(a) * e; s.y = s.fy + Math.cos(a) * e; if (u >= 1) { s.m = "dash"; s.t = 0; s.sx = s.x; s.sy = s.y; } }
      else if (s.m === "dash") { u = Math.min(1, s.t / DASH); e = u * u * (0.4 + 0.6 * u); s.a = Math.atan2(s.p[0] - s.sx, s.sy - s.p[1]); s.x = s.sx + (s.p[0] - s.sx) * e; s.y = s.sy + (s.p[1] - s.sy) * e; if (u >= 1) { hit(s); s.m = "thru"; s.t = 0; } }
      else if (s.m === "thru") { u = Math.min(1, s.t / THRU); e = (1 - (1 - u) * (1 - u)) * 34 * G; s.x = s.p[0] + Math.sin(s.a) * e; s.y = s.p[1] - Math.cos(s.a) * e; if (u >= 1) { while (s.q.length && !alive(s.q[0][0])) s.q.shift(); if (s.q.length && !W.over) aim(s, 0, 0.03); else { s.m = "back"; s.t = 0; s.fx = s.x; s.fy = s.y; s.fa = s.a; s.k = s.i % 2 ? 1 : -1; } } }
      else { // 둥근 길로 한 바퀴 돌며 돌아옴
        r = rest(s); u = Math.min(1, s.t / s.back); e = u * u * (3 - 2 * u); var mx = (s.fx + r.x) / 2 + (r.y - s.fy) * 0.35 * s.k, my = (s.fy + r.y) / 2 - (r.x - s.fx) * 0.35 * s.k, v = 1 - e;
        s.x = v * v * s.fx + 2 * v * e * mx + e * e * r.x; s.y = v * v * s.fy + 2 * v * e * my + e * e * r.y; s.a = s.fa + (turn(s.fa, r.a) + TAU * s.k) * e; if (u >= 1) { s.m = "home"; s.a = r.a; }
      }
      if (dt > 0) { e = 1 - Math.exp(-dt * 12); s.vx += ((s.x - x) / dt - s.vx) * e; s.vy += ((s.y - y) / dt - s.vy) * e; } // 수술이 늦게 따라오게
    });
  }

  // ---------- 그림 ----------
  function ax(x) { return Math.round(x / P.U) + P.ox; }
  function ay(y) { return Math.round(y / P.U) + P.oy; }
  function spr(im, i, x, y, a) { var n = ((Math.round(a / TAU * 24) % 24) + 24) % 24; P.q.drawImage(im, n * 64, i * 64, 64, 64, ax(x) - 32, ay(y) - 32, 64, 64); }
  function tassel(s) { // 고리에 달린 수술: 아래로 늘어지고, 날아갈 때는 뒤로 휘날림
    var g = P.q, x = ax(s.x) - Math.sin(s.a) * 23, y = ay(s.y) + Math.cos(s.a) * 23, dx = -s.vx * 0.006 + Math.sin(SW.t * 3 + s.i * 2) * 0.22, dy = 1 - s.vy * 0.006, m = Math.hypot(dx, dy) || 1, k; dx /= m; dy /= m;
    g.fillStyle = "#1a0a12"; P.line(g, x, y, x + dx * 11, y + dy * 11, 5); g.fillStyle = TAS[s.i][0]; P.line(g, x + dx * 4, y + dy * 4, x + dx * 11, y + dy * 11, 3); g.fillStyle = TAS[s.i][1]; for (k = 3; k < 11; k += 1) P.dot(g, x + dx * k, y + dy * k); g.fillStyle = "#ffd054"; P.dot(g, x + dx * 2 - 1, y + dy * 2 - 1, 3);
  }
  function one(s) { H.hill.up(s.hz || 0, function () { draw(s); }); } // 언덕 높이만큼 들어서
  function draw(s) {
    var g = P.q, k; if (s.m === "none") return; var fly = s.m === "dash" || s.m === "thru";
    P.light(C, ax(s.x), ay(s.y), fly ? 30 : 24, fly ? 0.6 : 0.3 + W.pulse * 0.2);
    if (s.old.length) { var im = P.sil("sword", "#6fc4ff"); for (k = s.old.length - 1; k >= 0; k--) { g.globalAlpha = (fly ? 0.5 : 0.28) * (1 - k / s.old.length); spr(im, s.i, s.old[k][0], s.old[k][1], s.old[k][2]); } g.globalAlpha = 1; }
    tassel(s); spr(P.img("sword"), s.i, s.x, s.y, s.a);
    if (s.lit > 0 || s.m === "dash") { g.globalAlpha = s.m === "dash" ? 0.35 : Math.min(1, s.lit * 9); spr(P.sil("sword", "#fff"), s.i, s.x, s.y, s.a); g.globalAlpha = 1; }
    else if (Math.floor(SW.t * 9 + s.i * 3.7) % 11 === 0) { // 가끔 날 위로 전기가 튐
      var q = Math.floor(SW.t * 30), bx = ax(s.x) + Math.sin(s.a) * 8, by = ay(s.y) - Math.cos(s.a) * 8; g.fillStyle = "#dff6ff"; P.line(g, bx - 6 + q % 3, by - 5, bx + 1, by + q % 2, 1); P.line(g, bx + 1, by + q % 2, bx + 6, by + 5 - q % 3, 1);
    }
  }
  H.warm.add("green", function () { return [P.sil.bind(null, "sword", "#6fc4ff"), P.sil.bind(null, "sword", "#fff")]; });
  H.sword = {
    reset: function (w) { W = w; SW = null; CUT = []; }, strike: strike, step: step, state: function () { return { SW: SW, CUT: CUT }; },
    stand: function (W, L) { // 등 뒤에 있는 검: 앞을 보면 몸 뒤, 뒤를 보면 몸 앞
      if (!SW || W.over === "lose") return; var y = W.y + (W.face === "up" && !(W.ki && P.ki.on(W)) ? 0.6 : -0.6); L.push([y, function () { SW.L.forEach(function (s) { if (s.m === "home" || s.m === "aim" && s.t < 0) one(s); }); }]);
    },
    over: function (W) { // 날아가는 검과 벤 자국
      if (!SW || W.over === "lose") return; var g = P.q, m = P.ramp(C);
      SW.L.forEach(function (s) { if (s.m === "dash" || s.m === "thru") H.hill.up(s.hz || 0, function () { [[5, 2], [3, 3], [1, 6]].forEach(function (l) { g.fillStyle = m[l[1]]; P.line(g, ax(s.sx + (s.x - s.sx) * (s.m === "thru" ? 0.75 : 0.35)), ay(s.sy + (s.y - s.sy) * (s.m === "thru" ? 0.75 : 0.35)), ax(s.x), ay(s.y), l[0]); }); }); });
      SW.L.forEach(function (s) { if (s.m !== "home" && !(s.m === "aim" && s.t < 0)) one(s); });
      CUT.forEach(H.hill.lifted(function (c) { // 가늘고 긴 마름모: 하얗게 번쩍 → 푸르게 가늘어짐
        var u = c.t / 0.2, L = (20 + 12 * Math.min(1, u * 4)) * c.z, w = 7 * c.z * (1 - u) * (1 - u) + 0.6, dx = Math.sin(c.a), dy = -Math.cos(c.a), x = ax(c.x), y = ay(c.y), k, v;
        for (k = -L; k <= L; k++) { v = w * (1 - Math.abs(k) / L); g.fillStyle = m[u < 0.3 ? 5 : 3]; P.dot(g, x + dx * k - v / 2 - 0.5, y + dy * k - v / 2 - 0.5, Math.ceil(v) + 1); }
        for (k = -L * 0.8; k <= L * 0.8; k++) { v = w * 0.6 * (1 - Math.abs(k) / L); g.fillStyle = "#fff"; if (v > 0.3) P.dot(g, x + dx * k - v / 2, y + dy * k - v / 2, Math.ceil(v)); }
      }));
    },
    plain: function (g) { // 도트 그림을 못 불러온 기기
      if (!SW || W.over === "lose") return; g.save(); g.lineCap = "round"; SW.L.forEach(function (s) { if (s.m === "none") return; var dx = Math.sin(s.a), dy = -Math.cos(s.a); [["#c8743c", 10, -8, 34], ["#9fe4ff", 3, -6, 30], ["#ffd054", 8, -14, -10], ["#5e1a26", 5, -30, -14]].forEach(function (l) { g.strokeStyle = l[0]; g.lineWidth = l[1]; g.beginPath(); g.moveTo(s.x + dx * l[2], s.y + dy * l[2]); g.lineTo(s.x + dx * l[3], s.y + dy * l[3]); g.stroke(); }); }); g.restore();
    }
  };
})();
