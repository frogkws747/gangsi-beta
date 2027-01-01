/**
 * 명상수련 공격 스킬 (hunt_arts) — 저절로 나가는 스킬 일곱 · 속성 반응. 카드는 hunt_cards.js, 숫자와 이름은 hunt_rules.js
 * - 박자를 맞힐 때마다 H.arts.beat() 가 불림. 구슬 부적 셋(관통 · 삼재 · 추혼)은 hunt_world.js 의 press
 * - 속성: 불(타면서 조금씩 피해) · 얼음(느려짐) · 번개(잠깐 멈춤). 다른 속성이 겹치면 반응하고 둘 다 사라짐
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, TAU = Math.PI * 2, W = null, A = [], T = [], Z = [], ang = 0, beadHit = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function stat(id) { return H.cards.stat(id); }
  function dmg(id, k) { return H.world.power(null) * k * (W.kin[id] >= 2 ? 1.4 : 1); } // 같은 술법 동료 둘 이상 = +40%
  function near(max) { return W.foes.filter(function (f) { f._d = Math.hypot(f.x - W.x, f.y - W.y); return !f.dead && f.born > 0.2 && f._d < max; }).sort(function (a, b) { return a._d - b._d; }); }
  function show(o) { if (A.length > 60) A.shift(); A.push(Object.assign({ t: 0, max: 0.4 }, o)); }

  // ---------- 속성 ----------
  function mark(f, el, d) {
    if (f.dead || W.over) return;
    var m = f.el || (f.el = {}), k;
    for (k in m) if (k !== el && m[k] > W.t && !(f.calm > W.t)) { f.el = {}; f.burn = 0; f.calm = W.t + 0.5; return react(f, [k, el].sort().join("+"), d); }
    m[el] = W.t + 3.2;
    if (el === "fire") { f.burn = W.t + 3; f.burnD = d * 0.22; }
    else if (el === "ice") f.slow = W.t + 2.6;
    else if (!f.boss) f.stun = Math.max(f.stun || 0, 0.3);
  }
  function react(f, key, d) {
    d *= W.syn.react; var R = X.REACT[key], x = f.x, y = f.y - f.h * 0.45; if (!R) return;
    W.reacts++;
    var say = W.said || (W.said = {}), word = !(W.t - say[key] < 0.8); // 떼에서 한꺼번에 터질 때: 같은 말과 멈칫은 0.8초에 한 번만
    if (word) { say[key] = W.t; W.fx.push({ k: "text", hz: f.hz, x: x, y: y - f.h * 0.5, text: R.name + "!", c: R.c, t: 0, max: 0.8, pop: 1, big: 1 }); H.fx.stop(0.045); H.fx.shake(6); }
    H.fx.burst(x, y, R.c, word ? 1.6 : 0.8); H.sfx.react(key);
    if (key !== "fire+ice" && H.px && H.px.on) show({ k: key === "bolt+ice" ? "shatter" : "blast", x: x, y: y, max: 0.5 });
    if (key === "bolt+ice") H.world.hurt(f, d * 3, R.c, 0, 0, true);
    else if (key === "fire+ice") { show({ k: "steam", x: x, y: y, r: 100, c: R.c }); near(9999).forEach(function (o) { if (Math.hypot(o.x - f.x, o.y - f.y) < 100 + o.r) H.world.hurt(o, d * 1.4, R.c, o.x - f.x, o.y - f.y, true); }); }
    else near(9999).filter(function (o) { return o !== f && Math.hypot(o.x - f.x, o.y - f.y) < 230; }).slice(0, 4).concat(f).forEach(function (o) { if (o !== f) show({ k: "bolt", a: [x, y], b: [o.x, o.y - o.h * 0.45], c: R.c, max: 0.25 }); H.world.hurt(o, d * 1.2, R.c, o.x - f.x, o.y - f.y, true); });
  }

  // ---------- 박자를 맞힐 때마다 ----------
  // 차례가 됐나: 맞힐 때마다 빠르기만큼 차고, every 만큼 차면 한 번 나감
  function due(id, S, every) { W.tick[id] = (W.tick[id] || 0) + S.spd; if (W.tick[id] < every) return false; W.tick[id] = Math.min(W.tick[id] - every, every - 1); return true; }
  function hit(list, id, k, el) { var d = dmg(id, k), c = X.ARTS[id].c; list.forEach(function (f) { H.world.hurt(f, d, c, f.x - W.x, f.y - W.y, true); if (el) mark(f, el, d); }); }
  function beat(perfect) {
    var S, F, R, i, a, t; W.beats++; H.shrine.beat(perfect); if (W.evo.green) H.sword.strike(perfect, W.thunder); W.thunder = false; if (W.evo.purple) H.parade.strike(perfect, W.march); W.march = false; if (W.evo.wind) H.storm.strike(perfect); // 이기어검 (hunt_sword.js) · 백귀행 (hunt_parade.js) · 천풍 (hunt_storm.js)
    if ((S = stat("fire")).L && due("fire", S, S.evo ? 2 : 4)) {
      R = (S.evo ? 120 : 92) * S.size; show({ k: "fire", r: R, max: 0.45, evo: S.evo }); H.sfx.art("fire"); hit(near(R + 20), "fire", (S.evo ? 0.7 : 0.9) * S.dmg, "fire");
    }
    if ((S = stat("ice")).L && due("ice", S, 3)) {
      R = (S.evo ? 300 : 240) * S.size; F = near(R).slice(0, S.evo ? 99 : 4 + S.num); i = dmg("ice", (S.evo ? 0.62 : 0.55) * S.dmg);
      if (F.length) H.sfx.art("ice"); if (S.evo) show({ k: "snow", r: R, max: 0.6 });
      F.forEach(function (f, n) { show({ k: "ice", x: f.x, y: f.y - f.h * 0.4, r: f.h * 0.6, rot: Math.random(), max: 0.6, lo: S.evo && n < 3 }); H.world.hurt(f, i, X.ARTS.ice.c, 0, 0, true); mark(f, "ice", i * 1.4); });
    }
    if ((S = stat("bolt")).L && due("bolt", S, S.evo ? 1 : 2)) {
      F = near(320); a = dmg("bolt", (S.evo ? 0.62 : 0.85) * S.dmg); if (F.length) H.sfx.art("bolt");
      for (i = 0, t = 2 + S.num + (S.evo && perfect ? 3 : 0); i < t && F.length; i++) {
        var f = F.splice(Math.floor(Math.random() * F.length), 1)[0], y = f.y - f.h * 0.4;
        show({ k: "bolt", a: [f.x + rnd(-40, 40), y - 260], b: [f.x, y], c: X.ARTS.bolt.c, max: H.px && H.px.on ? 0.4 : 0.22, wide: S.evo, gy: f.y }); H.world.hurt(f, a, X.ARTS.bolt.c, 0, 1, true); mark(f, "bolt", a);
        R = 30 * S.size; show({ k: "spark", x: f.x, y: f.y, r: R, max: 0.25 });
        W.foes.forEach(function (o) { if (o !== f && !o.dead && Math.hypot(o.x - f.x, o.y - f.y) < R + o.r) H.world.hurt(o, a * 0.5, X.ARTS.bolt.c, o.x - f.x, o.y - f.y, true); });
      }
    }
    if ((S = stat("wind")).L && !S.evo && due("wind", S, 4)) { // 회오리: 가까운 적 쪽으로, 여러 개면 부채꼴로 (완성되면 hunt_storm.js)
      F = near(400); t = 1 + S.num; a = F.length ? Math.atan2(F[0].y - W.y, F[0].x - W.x) : Math.random() * TAU; H.sfx.art("wind");
      for (i = 0; i < t; i++) { var g = a + (t > 5 ? i / t * TAU : (i - (t - 1) / 2) * 0.7); if (T.length < 14) T.push({ x: W.x, y: W.y, vx: Math.cos(g) * 105, vy: Math.sin(g) * 105, r: 32 * S.size, t: 0, max: 2.3, hit: 0, k: 0.42 * S.dmg * (W.soft || 1) }); }
    }
    if ((S = stat("bell")).L && due("bell", S, S.evo ? 4 : 8)) {
      R = (S.evo ? 205 : 185) * S.size; show({ k: "bell", r: R, max: 0.7, evo: S.evo }); H.sfx.art("bell"); H.fx.shake(5); F = near(R + 15); hit(F, "bell", (S.evo ? 1.5 : 1.7) * S.dmg);
      F.forEach(function (o) { if (!o.boss) { o.vx *= 3; o.vy *= 3; o.stun = Math.max(o.stun || 0, 0.5); } });
      if (S.evo) W.bad = W.bad.filter(function (b) { return Math.hypot(b.x - W.x, b.y - W.y) > R; });
    }
    if ((S = stat("seal")).L && !S.evo && due("seal", S, 8)) { F = near(260); f = F[0] || W; Z.push({ x: f.x, y: f.y, r: 84 * S.size, t: 0, max: 4, hit: 0, k: 0.6 * S.dmg * (W.soft || 1) }); if (Z.length > 3) Z.shift(); H.sfx.art("seal"); }
  }

  function step(dt) {
    A = A.filter(function (a) { return (a.t += dt) < a.max; });
    var S = stat("bead"), i, d, F = W.foes, j, f;
    if (S.L && !W.over) { // 염주: 박자마다 휙 빨라지며 돎
      var n = beads(S), R = beadR(S); ang += dt * (2.2 + W.pulse * 3); d = dmg("bead", (S.evo ? 1.3 : 0.9) * S.dmg);
      for (i = 0; i < n; i++) {
        var a = ang + i / n * TAU, x = W.x + Math.cos(a) * R, y = W.y - 20 + Math.sin(a) * R * 0.8;
        for (j = 0; j < F.length; j++) { f = F[j]; if (!f.dead && !(f.bt > W.t) && Math.hypot(f.x - x, f.y - f.h * 0.4 - y) < f.r + 10) {
          f.bt = W.t + 0.45; H.world.hurt(f, d, X.ARTS.bead.c, f.x - W.x, f.y - W.y, true);
          if (S.evo && ++beadHit % 12 === 0) W.hp = Math.min(W.max, W.hp + 1);
        } }
      }
    }
    // 회오리: 나아가며 가까운 적을 끌어당김 (본체는 안 끌림)
    T = T.filter(function (t) {
      t.t += dt; t.x += t.vx * dt; t.y += t.vy * dt; var on = (t.hit -= dt) <= 0; if (on) t.hit = 0.35; if (on) d = dmg("wind", t.k);
      for (var q = 0; q < F.length; q++) { var o = F[q], dx = t.x - o.x, dy = t.y - o.y, m = Math.hypot(dx, dy) || 1; if (o.dead || m > t.r * 1.5 + o.r) continue; if (!o.boss) { o.x += dx / m * Math.min(m, 95 * dt); o.y += dy / m * Math.min(m, 95 * dt); } if (on && m < t.r + o.r) H.world.hurt(o, d, X.ARTS.wind.c, 0, 0, true); }
      return t.t < t.max && !W.over;
    });
    S = stat("seal"); if (S.evo) { if (!Z[0] || !Z[0].own) Z = [{ own: 1, t: 0, max: 1e9, hit: 0 }]; Z[0].x = W.x; Z[0].y = W.y; Z[0].r = 135 * S.size; Z[0].k = 0.75 * S.dmg; }
    Z = Z.filter(function (z) {
      z.t += dt; var on = (z.hit -= dt) <= 0; if (on) { z.hit = 0.5; d = dmg("seal", z.k); }
      for (var q = 0; q < F.length; q++) { var o = F[q]; if (o.dead || Math.hypot(o.x - z.x, (o.y - z.y) / 0.82) > z.r + o.r * 0.6) continue; o.slow = Math.max(o.slow || 0, W.t + 0.3); if (on) H.world.hurt(o, d, X.ARTS.seal.c, 0, 0, "dot"); }
      return z.t < z.max && !W.over;
    });
    for (i = 0; i < F.length; i++) { var g = F[i]; if (!g.dead && g.burn > W.t && !(g.bn > W.t)) { g.bn = W.t + 0.5; H.world.hurt(g, g.burnD, X.ARTS.fire.c, 0, 0, "dot"); } }
  }
  function beads(S) { return 3 + S.num + (S.evo ? 4 : 0); }
  function beadR(S) { return (S.evo ? 104 : 80) * S.size; }

  // ---------- 그림 ----------
  function under(g) { // 몸들보다 뒤
    Z.forEach(function (z) { // 결계: 도는 팔각형과 테두리
      var o = z.own ? 0.55 : Math.min(1, z.t * 5, (z.max - z.t) * 3) * 0.8, r = z.r, i, t; g.save(); g.translate(z.x, z.y); g.scale(1, 0.82); g.globalAlpha = o; g.fillStyle = "rgba(150,90,230,0.2)"; g.strokeStyle = "rgb(205,150,255)"; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
      g.lineWidth = 1.6; g.beginPath(); for (i = 0; i <= 8; i++) { t = i / 8 * TAU + W.t * 0.6; g.lineTo(Math.cos(t) * r * 0.86, Math.sin(t) * r * 0.86); } g.stroke(); g.lineWidth = 4; for (i = 0; i < 8; i++) { t = (i + 0.5) / 8 * TAU + W.t * 0.6; g.beginPath(); g.arc(0, 0, r * 0.68, t - 0.2, t + 0.2); g.stroke(); } g.restore();
    });
    A.forEach(function (a) {
      var u = a.t / a.max, r;
      if (a.k === "fire") {
        r = a.r * (1 - Math.pow(1 - u, 3)); g.globalCompositeOperation = "lighter";
        for (var i = 0; i < (a.evo ? 26 : 18); i++) { var t = i / (a.evo ? 26 : 18) * TAU + W.t, h = (16 + 12 * Math.sin(i * 7 + W.t * 20)) * (1 - u) * (a.evo ? 1.5 : 1), x = W.x + Math.cos(t) * r, y = W.y - 8 + Math.sin(t) * r * 0.82; g.fillStyle = "rgba(255," + (90 + i % 3 * 50) + ",30," + 0.75 * (1 - u) + ")"; g.beginPath(); g.moveTo(x - 9, y); g.quadraticCurveTo(x - 5, y - h, x, y - h * 2.1); g.quadraticCurveTo(x + 6, y - h, x + 9, y); g.closePath(); g.fill(); }
        g.strokeStyle = "rgba(255,150,60," + (1 - u) + ")"; g.lineWidth = 12 * (1 - u) + 1; g.beginPath(); g.ellipse(W.x, W.y - 8, r, r * 0.82, 0, 0, TAU); g.stroke(); g.globalCompositeOperation = "source-over";
      } else if (a.k === "bell") { g.strokeStyle = "rgba(255,215,120," + 0.85 * (1 - u) + ")"; for (var q = 0; q < 3; q++) { r = a.r * (1 - Math.pow(1 - Math.max(0, u * 1.25 - q * 0.12), 3)); if (r > 0 && u * 1.25 < 1 + q * 0.12) { g.lineWidth = (9 - q * 2.5) * (1 - u) + 1; g.beginPath(); g.ellipse(W.x, W.y - 8, r, r * 0.86, 0, 0, TAU); g.stroke(); } }
      } else if (a.k === "spark") { g.strokeStyle = "rgba(255,240,150," + (1 - u) + ")"; g.lineWidth = 3 * (1 - u) + 0.5; g.beginPath(); g.ellipse(a.x, a.y, a.r * (0.4 + 0.6 * u), a.r * 0.6 * (0.4 + 0.6 * u), 0, 0, TAU); g.stroke();
      } else if (a.k === "snow") { r = a.r * (1 - Math.pow(1 - u, 3)); g.strokeStyle = "rgba(170,235,255," + 0.8 * (1 - u) + ")"; g.lineWidth = 16 * (1 - u) + 1; g.beginPath(); g.arc(W.x, W.y - 8, r, 0, TAU); g.stroke(); }
    });
  }
  function over(g, glow) { // 몸들보다 앞
    T.forEach(function (t) { // 회오리: 위로 갈수록 넓은 고리 여섯이 흔들리며 돎
      var o = Math.min(1, t.t * 6, (t.max - t.t) * 4) * 0.85, i; g.lineCap = "round";
      for (i = 0; i < 6; i++) { var k = i / 5, r = t.r * (0.35 + 0.75 * k), w = W.t * (13 - i) + i * 1.3; g.strokeStyle = "rgba(" + (i % 2 ? "225,255,240" : "130,235,190") + "," + o * (0.9 - k * 0.35) + ")"; g.lineWidth = 5 - k * 1.5; g.beginPath(); g.ellipse(t.x + Math.sin(W.t * 7 + i * 0.8) * 5 * k, t.y - 4 - k * t.r * 1.5, r, r * 0.34, 0, w, w + 4.6); g.stroke(); }
      g.lineCap = "butt";
    });
    A.forEach(function (a) {
      var u = a.t / a.max, i;
      if (a.k === "bolt") {
        var dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], m = Math.hypot(dx, dy) || 1, n = 8, s = Math.floor(a.t * 40);
        g.globalCompositeOperation = "lighter"; g.beginPath(); g.moveTo(a.a[0], a.a[1]);
        for (i = 1; i < n; i++) { var j = Math.sin(s * 5 + i * 12.9 + a.a[0]) * 13; g.lineTo(a.a[0] + dx * i / n - dy / m * j, a.a[1] + dy * i / n + dx / m * j); }
        g.lineTo(a.b[0], a.b[1]); g.strokeStyle = "rgba(" + a.c + "," + 0.5 * (1 - u) + ")"; g.lineWidth = a.wide ? 15 : 10; g.stroke(); g.strokeStyle = "rgba(255,255,255," + (1 - u) + ")"; g.lineWidth = a.wide ? 4 : 2.6; g.stroke(); g.globalCompositeOperation = "source-over";
      } else if (a.k === "ice") {
        g.save(); g.translate(a.x, a.y); g.rotate(a.rot); g.strokeStyle = "rgba(190,240,255," + (1 - u) + ")"; g.lineWidth = 4 * (1 - u) + 1; var r = a.r * (0.4 + 0.7 * Math.min(1, u * 4));
        for (i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(r, 0); g.moveTo(r * 0.55, 0); g.lineTo(r * 0.8, r * 0.22); g.moveTo(r * 0.55, 0); g.lineTo(r * 0.8, -r * 0.22); g.stroke(); }
        g.restore();
      } else if (a.k === "steam") { g.globalAlpha = 0.75 * (1 - u); var q = a.r * (0.7 + u * 0.8); g.drawImage(glow(a.c), a.x - q, a.y - q, q * 2, q * 2); g.globalAlpha = 1; }
    });
    var S = stat("bead"), L = S.evo ? 4 : 1;
    if (S.L) for (var k = 0, n2 = beads(S), R = beadR(S); k < n2; k++) { var t = ang + k / n2 * TAU, x = W.x + Math.cos(t) * R, y = W.y - 20 + Math.sin(t) * R * 0.8, z = L > 3 ? 11 : 9;
      g.drawImage(glow(L > 3 ? "255,215,110" : "255,170,90"), x - z * 1.9, y - z * 1.9, z * 3.8, z * 3.8); g.fillStyle = L > 3 ? "#ffd98a" : "#8a4a22"; g.strokeStyle = "#2a1208"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, z * 0.8, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.arc(x - z * 0.25, y - z * 0.3, z * 0.2, 0, TAU); g.fill(); }
  }
  H.arts = {
    reset: function (w) { W = w; A = []; T = []; Z = []; ang = beadHit = 0; W.tick = {}; H.cards.reset(w); H.sword.reset(w); H.parade.reset(w); H.storm.reset(w); W.art = { blue: 1, green: 1, purple: 1 }; W.kin = {}; W.syn = X.syn(w.cfg.party.map(function (p) { return p.art; })); W.beats = W.reacts = W.evos = 0;
      w.cfg.party.forEach(function (p, i) { if (!p.art) return; W.kin[p.art] = (W.kin[p.art] || 0) + 1; if (!i) W.art[p.art] = 1; }); },
    state: function () { var S = stat("bead"); return { A: A, T: T, Z: Z, ang: ang, S: S, n: beads(S), R: beadR(S) }; }, // 도트 그림(hunt_pxart.js)이 읽어 감
    stat: stat, beat: beat, step: step, mark: mark, cards: H.cards.draw, pick: H.cards.pick, list: H.cards.list, under: under, over: over,
    ward: function () { return stat("seal").evo ? 0.8 : 1; } // 금강결계 안: 받는 피해 -20%
  };
})();
