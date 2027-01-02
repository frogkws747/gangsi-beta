/**
 * 명상수련 백귀행 (hunt_parade) — 추혼부의 완성형: 강시들이 기차처럼 한 줄로 서서, 박자를 맞힐 때마다 다 같이 콩 뛰어 적을 밟음
 * - 동료가 된 강시는 제 색으로, 아직 못 찾은 강시는 보랏빛 혼으로. 지금 곁에 데리고 다니는 동료는 행렬에 겹쳐 나오지 않음
 * - 맨 앞은 적이 가장 몰린 곳으로 뛰고, 뒤는 앞 강시가 있던 자리로 (박자를 놓치면 제자리에서 기다림)
 * - 보라 구슬 = 대행진: 부적 대신 더 높이, 더 멀리 뛰어 두 배로 세게 밟음
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 밟는 넓이 · 개수 = 강시 수
 * - 그림: assets/pixel/parade.webp (tools/parade_dots.py). 숫자는 hunt_rules.js 의 PARADE
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, W = null, PR = null, DUST = [], C = "205,130,255";
  var WHO = ["mimi", "yuna", "nabi", "riri", "sora", "hwarang", "pangpang", "kiki", "momo", "chacha", "dudu", "gong", "bong", "dal"], GAP = 0.1, SQ = 0.09;
  function alive(f) { return f && !f.dead; }
  function mine(id) { var R = window.GangsiLab.rewards; return !!(R && R.has(id === "mimi" || id === "yuna" ? id : "pet_" + id)); }
  function cast() { // 동료가 된 강시가 앞에, 그 뒤로 아직 못 찾은 강시
    var on = W.cfg.party.map(function (p) { return p.id; }), a = WHO.map(function (id, i) { return { k: i, own: mine(id), id: id }; }).filter(function (c) { return on.indexOf(c.id) < 0; });
    return a.filter(function (c) { return c.own; }).concat(a.filter(function (c) { return !c.own; }));
  }
  function body(i, x, y) { var c = PR.cast[i % PR.cast.length]; return { i: i, k: c.k, own: c.own, x: x, y: y, tx: x, ty: y, sx: x, sy: y, m: "none", t: 0, z: 0, sq: 0, lit: 0, right: W.face !== "left", up: 0 }; }
  function make() { // 이단의 뒤쪽에 줄지어 솟아남
    PR = { t: 0, done: false, a: W.face === "right" ? Math.PI : W.face === "left" ? 0 : Math.PI, L: [], cast: [] }; PR.cast = cast(); var i, s;
    for (i = 0; i < X.PARADE.n; i++) { s = i % 2 ? 1 : -1; PR.L.push(body(i, W.x + (i - 3) * 46, W.y + (Math.abs(i - 3) < 2 ? 46 : 46 - Math.abs(i - 3) * 12) + s * 5)); } PR.L.reverse(); H.fx.slow(0.95, 0.5);
  }
  function puff(x, y, z, big) { DUST.push({ x: x, y: y, t: 0, z: z, big: big }); if (DUST.length > 30) DUST.shift(); }

  // 박자를 맞힘. big = 보라 구슬(대행진)
  function strike(perfect, big) {
    if (!PR || !PR.done || W.over) return; var S = H.cards.stat("purple"), R = X.PARADE, L = PR.L, h = L[0], vx = Math.min(R.reach, H.view.w / 2 - 30), vy = Math.min(R.reach, H.view.h / 2 - 46), best = null, bs = 0, F, a, D, st, last, was, i, n;
    L.forEach(function (s) { if (s.m === "air") land(s); }); // 빠르게 이어 치면 바로 딛고 다시 뜀
    while (L.length < R.n + S.num) { last = L[L.length - 1]; L.push(body(L.length, last.x, last.y)); L[L.length - 1].m = "stand"; L[L.length - 1].lit = 0.2; }
    F = W.foes.filter(function (f) { return !f.dead && f.born > 0.2 && Math.abs(f.x - W.x) < vx && Math.abs(f.y - W.y) < vy; }); // 화면 안에서만
    F.forEach(function (f) { var c = f.boss ? 5 : 1; F.forEach(function (o) { if (o !== f && Math.abs(o.x - f.x) < 55 && Math.abs(o.y - f.y) < 45) c++; }); c /= Math.hypot(f.x - h.x, f.y - h.y) + 70; if (c > bs) { bs = c; best = f; } });
    D = Math.hypot(W.x - h.x, W.y - h.y); // 이단에게서 너무 멀면 돌아오고, 적이 없으면 둘레를 돎
    if (Math.abs(h.x - W.x) > vx + 40 || Math.abs(h.y - W.y) > vy + 40 || !best) { a = Math.atan2(W.y - h.y, W.x - h.x) + (D < 130 ? 1.75 : D < 200 ? 0.9 : 0); st = Math.max(60, D - Math.min(vx, vy)); }
    else { D = Math.hypot(best.x - h.x, best.y - h.y); a = D > 14 ? Math.atan2(best.y - h.y, best.x - h.x) : PR.a; st = Math.max(54, Math.min(big ? 125 : 88, D)); }
    n = around(h.x - W.x, (h.y - W.y) * 1.3, Math.cos(a) * st, Math.sin(a) * st * 1.17); n = [W.x + n[0], W.y + n[1] / 1.3];
    PR.a = Math.atan2(n[1] - h.y, n[0] - h.x); was = L.map(function (s) { return [s.x, s.y]; }); PR.big = big; PR.dur = Math.max(0.13, Math.min(big ? 0.3 : 0.24, H.music.bl * 0.52)); PR.hit = {}; PR.S = S;
    PR.d = H.world.power(null) * R.k * S.dmg * (perfect ? 1.15 : 1) * (big ? R.big : 1);
    L.forEach(function (s, i) { s.sx = s.x; s.sy = s.y; s.tx = i ? was[i - 1][0] : n[0]; s.ty = i ? was[i - 1][1] : n[1]; if (Math.abs(s.tx - s.sx) > 5) s.right = s.tx > s.sx; s.m = "air"; s.t = -i * 0.011; s.up = (big ? 40 : 22); });
    H.sfx.parade(big ? "big" : "hop");
  }
  function around(x, y, dx, dy) { // 뛰는 길이 이단을 지나면 둘레로 비켜 감 (이단이 가운데 0, 0)
    var L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, -(x * dx + y * dy) / L)), R = 66, a, s; if (Math.hypot(x + dx * u, y + dy * u) > R - 8) return [x + dx, y + dy];
    a = Math.atan2(y, x); s = x * dy - y * dx >= 0 ? 1 : -1; return [Math.cos(a + s * 1.05) * R, Math.sin(a + s * 1.05) * R];
  }
  function land(s) {
    var R = (PR.big ? 1.35 : 1) * X.PARADE.r * PR.S.size, L, first = true; s.m = "stand"; s.x = s.tx; s.y = s.ty; s.z = 0; s.sq = SQ; puff(s.x, s.y, R / 40, PR.big);
    L = W.foes.filter(function (f) { return !f.dead && Math.hypot(f.x - s.x, (f.y - s.y) * 1.25) < R + f.r; }).sort(function (a, b) { return Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y); });
    L.forEach(function (f) { // 한 강시마다 하나는 제대로 밟고, 둘레는 덜 아픔 · 같은 박자에 또 밟히면 덜 아픔
      if (!alive(f)) return; f._p = f._p && f._p[0] === PR.hit ? f._p : [PR.hit, 0]; var again = f._p[1]++; H.world.hurt(f, PR.d * (first ? 1 : X.PARADE.side) * (again ? X.PARADE.same : 1), C, f.x - s.x, f.y - s.y || 1, first && !again ? undefined : true); first = false;
    });
    if (!s.i || PR.big && s.i < 3) { H.fx.shake(PR.big ? 8 : 3); H.fx.kick(0, 1, PR.big ? 6 : 2.5); } H.sfx.parade("land", s.i, PR.big);
  }

  function step(dt) {
    DUST = DUST.filter(function (d) { return (d.t += dt) < 0.32; });
    if (!W.evo.purple) return; if (!PR) { if (W.over) return; make(); } PR.t += dt; var L = PR.L;
    if (!PR.done && !W.over) {
      L.forEach(function (s, n) { if (s.m === "none" && PR.t > 0.06 + n * GAP) { s.m = "rise"; s.t = 0; s.lit = 0.22; puff(s.x, s.y, 1.1); H.sfx.parade("born", n); H.fx.shake(4); } });
      if (PR.t > 0.06 + L.length * GAP + 0.24) { PR.done = true; H.fx.stop(0.1); H.fx.frame("heavy", C); H.fx.punch(0.08); H.sfx.parade("all"); H.buzz([40, 20, 60]); strike(true, true); }
    }
    L.forEach(function (s) {
      var u; s.lit = Math.max(0, s.lit - dt); s.sq = Math.max(0, s.sq - dt);
      if (s.m === "rise") { s.t += dt; s.z = -44 * Math.pow(1 - Math.min(1, s.t / 0.2), 2); if (s.t > 0.2) { s.m = "stand"; s.z = 0; s.sq = SQ; } }
      else if (s.m === "air") { s.t += dt; u = s.t / PR.dur; if (u <= 0) return; if (u >= 1) return land(s); s.x = s.sx + (s.tx - s.sx) * u; s.y = s.sy + (s.ty - s.sy) * u; s.z = s.up * Math.pow(4 * u * (1 - u), 0.72); } // 오래 떠 있다가 쿵 떨어짐
    });
  }

  // ---------- 그림 ----------
  function ax(x) { return Math.round(x / P.U) + P.ox; }
  function ay(y) { return Math.round(y / P.U) + P.oy; }
  function spr(im, s, x, y, h, sx, sy) { // h = 발밑에서 보이는 높이 (땅에서 솟을 때)
    var c = (s.k * 2 + (s.right ? 1 : 0)) * 56, r = s.own ? 0 : 52, w = Math.round(56 * sx), H1 = Math.round(h * sy); P.q.drawImage(im, c, r + 50 - 50, 56, h, x - Math.round(28 * sx), y - H1, w, H1);
  }
  function one(s) {
    if (s.m === "none") return; var g = P.q, x = ax(s.x), y = ay(s.y), z = Math.round(Math.max(0, s.z)), im = P.img("parade"), q = s.sq / SQ, idle = s.m === "stand" ? W.pulse * 0.04 : 0, up = s.m === "air" && s.t > 0 && s.t < PR.dur * 0.35 ? 0.06 : 0, sx = 1 + q * 0.13 + idle - up, sy = 1 - q * 0.17 - idle + up;
    P.shadow(x, y, Math.max(5, 10 - Math.round(z / 6))); if (s.own) P.light("255,205,90", x, y - 16, 24, 0.13); else P.light(C, x, y - 20 - z, 22, 0.34);
    if (s.m === "air" && s.t > 0) { g.globalAlpha = 0.28; spr(P.sil("parade", "#b06cf0"), s, ax(s.x - (s.tx - s.sx) * 0.16), y - Math.round(z * 0.72), 50, sx, sy); g.globalAlpha = 1; }
    if (s.z < 0) { spr(im, s, x, y, Math.max(4, 50 + Math.round(s.z)), 1, 1); if (s.lit > 0) spr(P.sil("parade", "#f0d8ff"), s, x, y, Math.max(4, 50 + Math.round(s.z)), 1, 1); return; }
    if (!s.own) g.globalAlpha = 0.86; spr(im, s, x, y - z, 50, sx, sy); g.globalAlpha = 1;
    if (s.lit > 0) { g.globalAlpha = Math.min(1, s.lit * 6); spr(P.sil("parade", "#f0d8ff"), s, x, y - z, 50, sx, sy); g.globalAlpha = 1; }
  }
  H.warm.add("purple", function () { return [P.sil.bind(null, "parade", "#b06cf0"), P.sil.bind(null, "parade", "#f0d8ff")]; });
  H.parade = {
    reset: function (w) { W = w; PR = null; DUST = []; }, strike: strike, step: step, state: function () { return PR; },
    under: function () { // 밟은 자리: 납작하게 퍼지는 고리와 먼지
      var g = P.q, m = P.ramp(C); DUST.forEach(H.hill.lifted(function (d) {
        var u = d.t / 0.32, e = 1 - (1 - u) * (1 - u), r = (9 + 21 * e) * d.z, n = Math.round(r * 1.5), x = ax(d.x), y = ay(d.y), i, a; g.fillStyle = m[u < 0.25 ? 5 : u < 0.55 ? 3 : 2];
        for (i = 0; i < n; i++) { if (u > 0.4 && (i * 7) % 10 < (u - 0.4) * 14) continue; a = i / n * Math.PI * 2; P.dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.42, u < 0.35 ? (d.big ? 3 : 2) : 1); }
        for (i = 0; i < (d.big ? 9 : 5); i++) { a = i * 2.4 + d.x; g.fillStyle = m[i % 2 ? 4 : 3]; P.dot(g, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.35 - Math.sin(u * Math.PI) * (6 + i % 3 * 4), u < 0.6 ? 2 : 1); }
      }));
    },
    stand: function (W, L) { if (!PR || W.over === "lose") return; PR.L.forEach(function (s) { L.push([s.y, function () { H.hill.body(s.x, s.y, s.hz || 0, 28, function () { one(s); }); }]); }); },
    plain: function (g) { // 도트 그림을 못 불러온 기기: 부적 붙은 혼
      if (!PR || W.over === "lose") return; PR.L.forEach(function (s) { if (s.m === "none") return; var y = s.y - Math.max(0, s.z) * 1.5; g.fillStyle = "rgba(" + C + ",0.85)"; g.beginPath(); g.moveTo(s.x - 13, y); g.lineTo(s.x - 13, y - 34); g.quadraticCurveTo(s.x, y - 58, s.x + 13, y - 34); g.lineTo(s.x + 13, y); g.fill(); g.fillStyle = "#ffd054"; g.fillRect(s.x - 4, y - 44, 8, 18); });
    }
  };
})();
