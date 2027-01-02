/**
 * 명상수련 천풍 (hunt_storm) — 회오리의 완성형: 먹구름에서 내려온 토네이도가 판이 끝날 때까지 떠 있으면서, 박자를 맞힐 때마다 적이 몰린 곳으로 밀고 가 때림
 * - 소환: 먹구름이 모임(CLOUD) → 깔때기가 땅으로 내려옴(DROP) → 땅에 닿는 순간 벼락과 함께 둘레를 침
 * - 늘: 화면 넓게 적을 한곳으로 빨아들여 빙글빙글 돌리며 들어 올림 (본체와 떼 대장은 안 끌림, 이단은 비켜서 지나감). 아픈 것은 박자를 맞혔을 때만
 * - 박자: 훅 밀고 감(RUN) → 도착하는 순간 한 번 침. 네 번째마다 벼락까지 떨어지고 두 배로 아픔
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 닿는 넓이와 몸집 · 개수 = 곁에 생기는 새끼 회오리
 * - 둘레: 빛으로 된 작은 부적이 나선으로 올라가며 돌고, 박자를 맞히면 번쩍이며 퍼졌다 돌아옴 · 기왓장과 나뭇잎이 날아다님
 * - 그림: assets/pixel/storm.webp (tools/storm_dots.py). 열두 장면 × 크기 넷. 숫자는 hunt_rules.js 의 STORM
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, TAU = Math.PI * 2, W = null, ST = null, RING = [], C = X.ARTS.wind.c;
  var CLOUD = 0.34, DROP = 0.3, RUN = 0.11, AWAY = 72; // AWAY = 이단에게서 늘 이만큼은 떨어짐 (이단을 덮지 않게)
  // 그림 칸 [폭, 높이, 시트에서의 y, 먹구름까지의 높이]. 바닥 가운데 = (폭 / 2, 높이 - FOOT)
  var PIC = [[72, 92, 0, 54], [152, 184, 92, 130], [186, 222, 276, 161], [222, 260, 498, 192]], FOOT = 24;
  var BITS = ["tile", "leaf", "twig", "tile", "stone", "leaf", "tile", "stone", "twig", "leaf", "tile"];
  function U() { return P.on ? P.U : 1.5; }
  function alive(f) { return f && !f.dead; }
  function light(f) { return !f.boss && !f.mob; } // 끌려가는 적
  function radius(s, S) { return (s.i ? X.STORM.small : X.STORM.r) * S.size; }
  function body(i, x, y) { return { i: i, x: x, y: y, m: "none", t: 0, sx: x, sy: y, tx: x, ty: y, lx: 0, ly: 0, lit: 0, sq: 0, p: i * 1.7, to: null }; }

  // ---------- 어디로 갈까 ----------
  function room() { return [Math.min(X.STORM.reach, H.view.w / 2 - 30), Math.min(X.STORM.reach, H.view.h / 2 - 46)]; }
  function aim(s, taken) { // 화면 안에서 적이 가장 몰린 곳 (위는 먹구름이 화면 밖으로, 아래는 버튼 밑으로 안 들어가게 조금 가까이까지만). 새끼 회오리는 다른 회오리가 안 간 곳으로
    var v = room(), F = W.foes.filter(function (f) { return !f.dead && f.born > 0.2 && Math.abs(f.x - W.x) < v[0] && f.y - W.y < v[1] * 0.8 && W.y - f.y < v[1] * 0.6 && !taken.some(function (q) { return Math.hypot(q.x - f.x, (q.y - f.y) * 1.2) < 96; }); }), best = null, bs = 0;
    F.forEach(function (f) {
      var c = f.boss ? 6 : f.kind === "small" ? 1 : 2; F.forEach(function (o) { if (o !== f && Math.abs(o.x - f.x) < 64 && Math.abs(o.y - f.y) < 52) c++; });
      c *= H.cage.holds(f) ? 6 : 1; c /= Math.hypot(f.x - s.x, f.y - s.y) + 110; if (c > bs) { bs = c; best = f; }
    });
    return best;
  }
  function spot(f) { return [f.x, f.y - (f.boss ? 14 : 0)]; } // 본체는 회오리 앞에 보이게 조금 뒤에 섬
  function clear(s) { // 이단을 지나가지 않고 둘레로 미끄러짐
    var dx = s.x - W.x, dy = (s.y - W.y) * 1.25, d = Math.hypot(dx, dy), r = s.i ? 44 : AWAY; if (d >= r) return; if (d < 1) { dx = 1; dy = 0; d = 1; } s.x = W.x + dx / d * r; s.y = W.y + dy / d * r / 1.25;
  }
  function apart(s, dt) { // 새끼 회오리끼리, 큰 회오리와도 겹치지 않게
    ST.L.forEach(function (o) { if (o === s || o.i > s.i) return; var dx = s.x - o.x, dy = (s.y - o.y) * 1.3, d = Math.hypot(dx, dy) || 1, k = o.i ? 62 : 84; if (d < k) { s.x += dx / d * Math.min(k - d, 260 * dt); s.y += dy / d * Math.min(k - d, 260 * dt) || dt; } });
  }

  // ---------- 나타남 ----------
  function make() {
    var f = aim({ x: W.x, y: W.y }, []), a = f ? Math.atan2(f.y - W.y, f.x - W.x) : W.face === "left" ? Math.PI : 0;
    ST = { t: 0, beat: 0, done: false, n: 0, L: [body(0, W.x + Math.cos(a) * 125, W.y + Math.sin(a) * 90)] }; H.fx.slow(0.95, 0.5); H.sfx.storm("born");
  }
  function touch(s) { // 깔때기가 땅에 닿음
    var S = H.cards.stat("wind"), R = radius(s, S) * 1.5, d = H.world.power(null) * X.STORM.k * S.dmg * X.STORM.big; ST.done = true; s.m = "on"; s.lit = 0.2; s.sq = 1;
    RING.push({ x: s.x, y: s.y, r: R, t: 0, big: 1 }); H.fx.stop(0.12); H.fx.frame("heavy", C); H.fx.punch(0.1); H.fx.shake(16); H.sfx.storm("all"); H.buzz([40, 20, 60]); bolt(s.x, s.y); bolt(s.x - R * 0.5, s.y + 6); bolt(s.x + R * 0.5, s.y - 8);
    W.foes.slice().forEach(function (f) { if (alive(f) && Math.hypot(f.x - s.x, (f.y - s.y) * 1.2) < R + f.r) H.world.hurt(f, d, C, f.x - s.x, f.y - s.y, true); });
  }
  function bolt(x, gy) { H.arts.state().A.push({ k: "bolt", a: [x, gy - 260], b: [x, gy], c: X.ARTS.bolt.c, t: 0, max: 0.4, wide: true, gy: gy }); }

  // ---------- 박자를 맞힘 ----------
  function strike(perfect) {
    if (!ST || !ST.done || W.over) return; var S = H.cards.stat("wind"), R = X.STORM, L = ST.L; ST.beat = 0; var n = 1 + Math.min(R.most, S.num), taken = [], big = ++ST.n % 4 === 0, more = 1 + 0.12 * Math.max(0, S.num - R.most), v = room();
    L.forEach(function (s) { if (s.m === "run") hit(s); }); // 빠르게 이어 치면 바로 때리고 다시 감
    while (L.length < n) { var b = body(L.length, L[0].x + Math.cos(L.length * 2.2) * 60, L[0].y + Math.sin(L.length * 2.2) * 46); b.m = "on"; b.sq = 1; L.push(b); }
    L.forEach(function (s) {
      var f = aim(s, taken), far = big ? 180 : 130, p, dx, dy, m; s.to = f; if (f) { p = spot(f); dx = p[0] - s.x; dy = p[1] - s.y; } else { dx = W.x + Math.cos(s.p + W.t) * 110 - s.x; dy = W.y + Math.sin(s.p + W.t) * 80 - s.y; }
      if (Math.abs(s.x - W.x) > v[0] + 60 || Math.abs(s.y - W.y) > v[1] + 60) far = 400; // 이단이 멀리 걸어갔으면 한 번에 따라옴
      m = Math.hypot(dx, dy) || 1; dx *= Math.min(1, far / m); dy *= Math.min(1, far / m); s.sx = s.x; s.sy = s.y; s.tx = s.x + dx; s.ty = s.y + dy; s.m = "run"; s.t = -s.i * 0.018; s.big = big; taken.push({ x: s.tx, y: s.ty });
      s.R = radius(s, S) * (big ? 1.3 : 1); s.d = H.world.power(null) * R.k * S.dmg * more * (perfect ? 1.15 : 1) * (big ? R.big : 1) * (s.i ? R.child : 1);
    });
    H.sfx.storm(big ? "big" : "go");
  }
  function hit(s) {
    var n = 0, k; s.m = "on"; s.sq = 1; s.lit = s.big ? 0.2 : 0.1; RING.push({ x: s.x, y: s.y, r: s.R, t: 0, big: s.big && !s.i }); if (RING.length > 16) RING.shift();
    W.foes.slice().forEach(function (f) { // 도는 쪽으로 밀려남
      if (!alive(f)) return; var dx = f.x - s.x, dy = f.y - s.y; if (Math.hypot(dx, dy * 1.2) > s.R + f.r) return;
      n++; k = f.boss ? X.STORM.boss : H.cage.holds(f) ? X.CAGE.storm : 1; H.world.hurt(f, s.d * k, C, -dy * 0.9 - dx * 0.3, dx * 0.9 - dy * 0.3 || 1, true); if (s.big && light(f)) f.fly = Math.max(f.fly || 0, 30 + (f.ph * 0.618 % 1) * 34);
      if (s.big && !s.i && n < 4 && !W.over) bolt(f.x, f.y);
    });
    if (s.i) return; H.fx.shake(s.big ? 9 : n ? 3.5 : 1.5); if (s.big) { H.fx.kick(0, 1, 6); H.fx.punch(0.03); if (n) H.fx.stop(0.045); } H.sfx.storm("hit", n, s.big);
  }

  // ---------- 흐름 ----------
  function step(dt) {
    RING = RING.filter(function (r) { return (r.t += dt) < 0.36; });
    if (!W.evo.wind) return; if (!ST) { if (W.over) return; make(); } ST.t += dt; ST.beat += dt; var S = H.cards.stat("wind"), L = ST.L, F = W.foes, i, j;
    if (!ST.done) { var a = L[0]; if (a.m === "none") a.m = "cloud"; a.t += dt; if (a.m === "cloud" && a.t > CLOUD) { a.m = "drop"; a.t = 0; } else if (a.m === "drop" && a.t > DROP) { if (W.over) ST.done = true; else touch(a); } }
    for (i = 0; i < F.length; i++) F[i].air = F[i].drag = 0;
    L.forEach(function (s) {
      var x = s.x, y = s.y, u, e, p, dx, dy, m, R = radius(s, S) * (s.i ? X.STORM.pull * 0.6 : X.STORM.pull); s.lit = Math.max(0, s.lit - dt); s.sq *= Math.exp(-dt * 7);
      if (s.m === "run") { s.t += dt; u = Math.max(0, Math.min(1, s.t / RUN)); e = 1 - (1 - u) * (1 - u); s.x = s.sx + (s.tx - s.sx) * e; s.y = s.sy + (s.ty - s.sy) * e; clear(s); if (u >= 1) { if (W.over) s.m = "on"; else hit(s); } }
      else if (s.m === "on") { // 박자 사이: 맞힌 무리를 천천히 따라감. 적이 없으면 이단 둘레를 돎
        if (!alive(s.to)) s.to = null; p = s.to ? spot(s.to) : [W.x + Math.cos(s.p + W.t * 0.8) * (s.i ? 90 : 125), W.y + Math.sin(s.p + W.t * 0.8) * 85]; dx = p[0] - s.x; dy = p[1] - s.y; m = Math.hypot(dx, dy) || 1; e = Math.min(m, (s.to ? 46 : Math.max(46, m * 1.6)) * dt); s.x += dx / m * e; s.y += dy / m * e; if (s.i) apart(s, dt); clear(s);
      }
      if (dt > 0) { e = 1 - Math.exp(-dt * 7); s.lx += ((s.x - x) / dt * 0.085 - s.lx) * e; s.ly += ((s.y - y) / dt - s.ly) * e; } // 먹구름이 몸통보다 늦게 따라옴
      if (ST.done && !W.over) for (j = 0; j < F.length; j++) gather(s, F[j], R, dt);
    });
    for (i = 0; i < F.length; i++) { var o = F[i]; if (o.air > (o.fly || 0)) o.fly = (o.fly || 0) + Math.min(o.air - (o.fly || 0), 150 * dt); else if (o.fly) o.fly = Math.max(o.air, o.fly - 130 * dt); } // 떠오름 · 내려옴 (그림만)
  }
  function gather(s, f, R, dt) { // 한곳으로 빨아들임: 멀리서는 곧장 끌려오고, 가까이 오면 저마다 다른 거리와 높이에서 돎. 박자를 놓치면 힘이 빠짐
    var caged = H.cage.holds(f); if (f.dead || !light(f) || f.bind && !caged || f.born < 0.2) return; // 금강결계에 묶인 적은 벽 안에서 같이 돎
    var dx = s.x - f.x, dy = s.y - f.y, m = Math.hypot(dx, dy * 1.2) || 1; if (m > R) return;
    var sm = f.kind === "small", u = (f.ph * 0.618 + 0.31) % 1, p = s.i ? 20 + u * 18 : (sm ? 26 : 36) + u * 52, near = Math.max(0, 1 - (m - p) / 90), e = (sm ? 1 : 0.6) * (1 + s.sq * 0.9) * Math.max(0.2, Math.min(1, 1.9 - ST.beat * 1.3)), pull = Math.max(-1, Math.min(1, (m - p) / 24)) * (X.STORM.suck + 60 * Math.min(1, near)) * (1 - 0.45 * m / R) * e, turn = (30 + 170 * Math.min(1, near)) * e;
    var vx = dx / m * pull + dy / m * turn, vy = (dy / m * pull - dx / m * turn) * 0.85, qx = f.x - W.x, qy = f.y - W.y, q = Math.hypot(qx, qy) || 1, c;
    if (q < 56) { vx *= X.STORM.cling; vy *= X.STORM.cling; } // 이미 이단에게 붙은 적은 덜 끌려감 (서 있기만 해도 안전해지지 않게)
    else if (q < 84) { c = (vx * qx + vy * qy) / q; if (c < 0) { var side = -qy * dx + qx * dy > 0 ? 1 : -1; vx += -c * qx / q - qy / q * side * -c; vy += -c * qy / q + qx / q * side * -c; } } // 끌려오다 이단을 밟지 않고 둘레로 돌아서 감
    f.x += vx * dt; f.y += vy * dt; f.drag = m > p + 40 ? 1 : 0; f.dx = vx; f.dy = vy; f.air = Math.max(f.air, Math.min(1, near) * (sm ? 4 + u * 84 : 3 + u * 34) * (s.i ? 0.4 : 1));
  }
  function look(S) { return S.size < 1.25 ? 1 : S.size < 1.6 ? 2 : 3; }

  // ---------- 그림 ----------
  function ax(x) { return Math.round(x / P.U) + P.ox; }
  function ay(y) { return Math.round(y / P.U) + P.oy; }
  function bend(s, h, k) { return -s.lx * h * h * k + Math.sin(W.t * 2.3 + h * 3.4 + s.p) * 5 * h * k; } // 높이 h(0~1)에서 옆으로 휜 만큼
  function wide(h, k) { return (6 + 42 * Math.pow(h, 2.1)) * k; }
  function bit(g, kind, x, y, f) { // 날아다니는 것: f = 뒤집힌 모습 0 ~ 3
    x = Math.round(x); y = Math.round(y); function r(c, a, b, w, h) { g.fillStyle = c; if (f & 1) g.fillRect(x + b, y + a, h, w); else g.fillRect(x + a, y + b, w, h); }
    if (kind === "tile") { r("#0b0f22", -6, -3, 12, 7); r("#3d4c6e", -5, -2, 10, 5); r("#8fa3c8", -5, -2, f & 2 ? 3 : 10, 1); r("#8fa3c8", -5, -1, 2, 3); r("#232c48", -1, 1, 5, 2); } // 기왓장
    else if (kind === "leaf") { r("#12281c", -4, -2, 8, 4); r("#3f8a52", -3, -1, 6, 2); r("#9fe07a", f & 2 ? -3 : 0, -1, 3, 1); }
    else if (kind === "twig") { r("#1c1010", -7, -1, 14, 3); r("#9a6a44", -6, 0, 12, 1); r("#9a6a44", 1, -3, 1, 3); r("#9a6a44", -3, 1, 1, 2); }
    else { r("#14101e", -3, -3, 7, 6); r("#6d6680", -2, -2, 5, 4); r("#b8b2c8", -2, -2, 2, 1); }
  }
  function flying(g, s, k, hh, x, y, front) {
    for (var i = 0; i < BITS.length; i++) { var h = 0.06 + (i * 0.37 % 1) * 0.76, a = W.t * (6.2 - h * 2.6) + i * 2.4, sn = Math.sin(a); if (sn > 0 !== front) continue; var r = wide(h, k) + (7 + i % 3 * 4) * k; bit(g, BITS[i], x + bend(s, h, k) + Math.cos(a) * r, y - h * hh + sn * r * 0.3, Math.floor(W.t * 9 + i) & 3); }
  }
  // 빛으로 된 부적 (종이가 아님): 적에게 붙는 부적(hunt_px.js 의 tag)과 같은 글자를 테두리와 글씨만 빛나고 속은 비치게. w = 돌면서 좁아 보이는 폭, k = 훑고 지나가는 줄
  function ward(w, k, hot) {
    return P.paint("ward" + w + "/" + k + (hot ? "h" : ""), w + 2, 19, function (g) {
      g.fillStyle = hot ? "rgba(255,220,120,0.55)" : "rgba(255,190,70,0.42)"; g.fillRect(0, 1, w + 2, 17); g.fillRect(1, 0, w, 19); g.translate(1, 1);
      function r(c, x, y, a, h) { var l = Math.round(x * w / 11), e = Math.max(l + 1, Math.round((x + a) * w / 11)); g.fillStyle = c; g.fillRect(l, y, e - l, h); }
      r(hot ? "rgba(255,214,110,0.9)" : "rgba(255,160,40,0.3)", 0, 0, 11, 17); g.fillStyle = hot ? "#fff6d0" : "#ffe27a"; g.fillRect(0, 0, w, 1); g.fillRect(0, 16, w, 1); g.fillRect(0, 0, 1, 17); g.fillRect(w - 1, 0, 1, 17);
      if (w > 3) [[5, 3, 1, 11], [3, 4, 5, 1], [3, 7, 5, 1], [2, 10, 7, 1], [3, 12, 1, 2], [7, 12, 1, 2]].forEach(function (v) { r(hot ? "#c2281f" : "#ffffff", v[0], v[1], v[2], v[3]); });
      for (var y = k; y < 17; y += 4) { g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(-1, y, w + 2, 1); g.globalCompositeOperation = "source-over"; }
    });
  }
  function wards(g, s, k, hh, x, y, front) { // 회오리를 타고 나선으로 올라가며 돎. 박자를 맞히면 번쩍이며 바깥으로 퍼졌다 돌아옴
    var n = s.i ? 3 : 10, i, j, h, a, sn, r, w, q = Math.floor(W.t * 9) & 3, hot = s.sq > 0.45;
    for (i = 0; i < n; i++) {
      h = (i / n + W.t * 0.11) % 1; for (j = 2; j >= 0; j--) { // j = 지나온 자리에 남는 빛
        a = W.t * 3.1 + i * 2.513 - j * 0.17; sn = Math.sin(a); if (sn > 0 !== front) continue; w = Math.abs(sn); w = w < 0.25 ? 2 : w < 0.5 ? 5 : w < 0.8 ? 8 : 11; r = wide(0.1 + h * 0.72, k) + (21 + s.sq * 20) * (s.i ? 0.6 : k);
        g.globalAlpha = Math.min(1, h * 7, (1 - h) * 7) * (front ? 1 : 0.6) * (j ? 0.34 / j : 0.88 + 0.12 * Math.sin(W.t * 31 + i * 5)); g.drawImage(ward(w, q, hot && !j), Math.round(x + bend(s, 0.1 + h * 0.72, k) + Math.cos(a) * r - w / 2), Math.round(y - (0.1 + h * 0.72) * hh + sn * r * 0.3 - 8));
      }
    }
    g.globalAlpha = 1;
  }
  function veil(s, x, row, hw) { // 이단을 덮는 줄만 비쳐 보이게
    if (s.y < W.y - 4) return 1; var dx = Math.abs(ax(W.x) - x), y0 = ay(W.y) + Math.round((s.hz || 0) - W.z), d = row < y0 - 36 ? y0 - 36 - row : row > y0 + 10 ? row - y0 - 10 : 0;
    return 1 - 0.72 * Math.max(0, Math.min(1, (hw + 14 - dx) / 16)) * Math.max(0, 1 - d / 16);
  }
  function strip(g, im, p, q, to, y) { g.globalAlpha = q[3]; g.drawImage(im, 0, q[0], p[0], to - q[0], q[1] - (q[2] >> 1), y - p[1] + FOOT + q[0], q[2], to - q[0]); }
  function cell(z, fr) { var p = PIC[z]; return P.paint("storm" + z + "/" + fr, p[0], p[1], function (c) { c.drawImage(P.img("storm"), fr * p[0], p[2], p[0], p[1], 0, 0, p[0], p[1]); }); }
  function one(s) {
    if (s.m === "none") return; var S = H.cards.stat("wind"), g = P.q, z = s.i ? 0 : look(S), p = PIC[z], im, k = z ? p[3] / 130 : 0.46, x = ax(s.x), y = ay(s.y), fr = Math.floor(W.t * 17 + s.i * 5) % 12, top = p[1] - FOOT - p[3] + Math.round(18 * k), yy, h, w, o, al, run, grow = 1, end = p[1], n = z ? 3 : 2;
    if (s.m === "cloud") { grow = Math.min(1, s.t / CLOUD); grow = 1 - (1 - grow) * (1 - grow); end = top; } else if (s.m === "drop") { h = Math.min(1, s.t / DROP); end = top + Math.round((p[1] - top) * h * h); }
    if (s.m === "run" || s.m === "on") wards(g, s, k, p[3], x, y, false); if (s.m !== "cloud" && !s.i) flying(g, s, k, p[3], x, y, false);
    im = cell(z, fr);
    for (yy = 0; yy < end; yy += n) { // 세 줄씩 휘어진 만큼 옮겨 그림. 옮길 만큼과 폭, 비치는 정도가 같은 줄은 묶어서 한 번에
      h = Math.max(0, (p[1] - FOOT - yy) / p[3]); o = x + Math.round(bend(s, Math.min(1.1, h), k)); w = Math.round(p[0] * (0.25 + 0.75 * grow) * (1 + s.sq * (h > 0.85 ? 0.05 : 0.16)) / 2) * 2; al = Math.round((yy < top ? 0.78 : 0.94) * Math.min(1, grow * 1.4) * veil(s, o, y - p[1] + FOOT + yy, yy < top ? p[0] * 0.44 : wide(h, k)) * 16) / 16;
      if (!run || run[1] !== o || run[2] !== w || run[3] !== al) { if (run) strip(g, im, p, run, yy, y); run = [yy, o, w, al]; }
    }
    if (run) strip(g, im, p, run, end, y);
    g.globalAlpha = 1; if (s.i) { wards(g, s, k, p[3], x, y, true); if (s.lit > 0) P.light(C, x, y - 20, 34, 0.5); return; }
    o = Math.round(bend(s, 1, k)); var cy = y - p[3], f = Math.floor(W.t * 15); // 먹구름 속 번개: 칠 때는 세게, 쉴 때는 가끔
    if (s.lit > 0) { P.light("170,215,255", x + o, cy, Math.round(70 * k), Math.min(1, s.lit * 7) * 0.9, 0.5); P.light(C, x, y - p[3] * 0.4, Math.round(52 * k), 0.5); }
    else if (f % 23 < 2 || f % 41 === 7) P.light("150,180,255", x + o + (f % 5 - 2) * 9 * k, cy, Math.round(38 * k), 0.55, 0.5);
    if (s.m === "cloud") return; flying(g, s, k, p[3], x, y, true); if (s.m !== "drop") wards(g, s, k, p[3], x, y, true);
    g.globalAlpha = 0.55; g.fillStyle = "#a9cfe6"; for (yy = 0; yy < 14; yy++) { h = (W.t * 2.6 + yy * 0.377) % 1; w = ((yy * 0.618) % 1 - 0.5) * 112 * k; if (Math.abs(w) < wide(1 - h, k) + 4) continue; g.fillRect(Math.round(x + o + w - h * 10), Math.round(cy + 12 * k + h * (p[3] - 12 * k)), 1, 5); } g.globalAlpha = 1; // 먹구름 아래로만 내리는 비
  }
  H.warm.add("wind", function () { // 회오리 열두 장면 · 도는 부적 · 물결
    var S = H.cards.stat("wind"), A = [], i; for (i = 0; i < 12; i++) A.push(cell.bind(null, look(S), i)); if (S.num > 0) for (i = 0; i < 12; i++) A.push(cell.bind(null, 0, i));
    for (i = 0; i < 4; i++) A.push(function (k) { [2, 5, 8, 11].forEach(function (w) { ward(w, k, false); ward(w, k, true); }); }.bind(null, i)); [0, 1].forEach(function (i) { A.push(P.art.waves.bind(null, radius({ i: i }, S) / P.U, C, 0.74, false)); }); A.push(P.art.waves.bind(null, radius({ i: 0 }, S) / P.U, C, 0.74, true)); return A;
  });
  H.storm = {
    reset: function (w) { W = w; ST = null; RING = []; }, strike: strike, step: step, state: function () { return ST; },
    under: function () { // 땅의 그늘 · 안으로 감겨 드는 바람 자국(닿는 넓이) · 때린 자리의 고리
      if (!ST || W.over === "lose") return; var g = P.q, S = H.cards.stat("wind"), m = P.ramp(C);
      ST.L.forEach(H.hill.lifted(function (s) {
        if (s.m === "none" || s.m === "cloud") return; var x = ax(s.x), y = ay(s.y), R = radius(s, S) / P.U, i, j, a, u, r, n = s.i ? 7 : 13; P.shadow(x, y, Math.round(R * 0.62));
        for (i = 0; i < n; i++) { u = (W.t * 0.9 + i * 0.618) % 1; r = R * (1.12 - u * 0.72); a = i * 2.4 + W.t * 2.2 + u * 2.6; g.fillStyle = m[u < 0.2 || u > 0.85 ? 2 : i % 3 ? 3 : 4]; for (j = 0; j < (s.i ? 5 : 9); j++) P.dot(g, x + Math.cos(a - j * 1.6 / r) * (r + j * 0.35), y + Math.sin(a - j * 1.6 / r) * (r + j * 0.35) * 0.72, j < 3 ? 2 : 1); }
      }));
      var i2, b = ST.L[0], far = radius(b, S) * X.STORM.pull / P.U, k, d; // 빨려 드는 바람: 끌어들이는 넓이 끝에서부터 안으로
      if (ST.done) for (i2 = 0; i2 < 16; i2++) { k = (W.t * (0.7 + b.sq * 0.5) + i2 * 0.618) % 1; d = far * (1 - k * k * 0.72); var a2 = i2 * 2.4 + k * 1.5, cx = Math.cos(a2), sy2 = Math.sin(a2); g.fillStyle = m[k < 0.25 ? 1 : k < 0.6 ? 2 : 3]; for (k = 0; k < 7; k++) P.dot(g, ax(b.x) + cx * (d + k * 2) - sy2 * k * 0.5, ay(b.y) + (sy2 * (d + k * 2) + cx * k * 0.5) * 0.78, 1); }
      g.fillStyle = "#8a7468"; W.foes.forEach(function (f) { if (!f.drag || f.dead) return; var v = Math.hypot(f.dx, f.dy) || 1, x = ax(f.x), y = ay(f.y), n = Math.floor(W.t * 14 + f.ph * 9) % 3; for (var j = 0; j < 3; j++) P.dot(g, x - f.dx / v * (7 + j * 5 + n * 2) + (j % 2 ? 3 : -3), y - f.dy / v * (5 + j * 4 + n), j ? 1 : 2); }); // 끌려오는 발밑의 흙먼지
      RING.forEach(H.hill.lifted(function (r) { P.art.wave(ax(r.x), ay(r.y), r.r / P.U, r.t / 0.36, C, 0.74, r.big); }));
    },
    stand: function (W, L) { if (!ST || W.over === "lose") return; ST.L.forEach(function (s) { L.push([s.y, function () { H.hill.up(s.hz || 0, function () { one(s); }); }]); }); },
    plain: function (g) { // 도트 그림을 못 불러온 기기
      if (!ST || W.over === "lose") return; var S = H.cards.stat("wind"); g.save(); g.lineCap = "round"; ST.L.forEach(function (s) { if (s.m === "none") return; for (var i = 0; i < 10; i++) { var k = i / 9, r = radius(s, S) * (0.16 + 0.8 * k * k), w = W.t * (13 - i * 0.7) + i * 1.3; g.strokeStyle = "rgba(" + (i % 2 ? "225,245,255" : "100,160,190") + "," + 0.8 + ")"; g.lineWidth = 7 - k * 2; g.beginPath(); g.ellipse(s.x + bend(s, k, 1.5), s.y - k * (s.i ? 80 : 190), r, r * 0.3, 0, w, w + 4.8); g.stroke(); } }); g.restore();
    }
  };
})();
