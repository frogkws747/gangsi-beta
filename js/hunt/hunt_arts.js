/**
 * 명상수련 조합 (hunt_arts) — 술법 · 수행 · 진화 · 속성 반응 · 강화 카드. 숫자와 이름은 hunt_rules.js
 * - 술법 단계: 0 = 없음 · 1~3 · 4 = 진화(조합 완성). 박자를 맞힐 때마다 H.arts.beat() 가 불려 저절로 나감
 * - 속성: 불(타면서 조금씩 피해) · 얼음(느려짐) · 번개(잠깐 멈춤). 다른 속성이 겹치면 반응하고 둘 다 사라짐
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, TAU = Math.PI * 2, W = null, A = [], ang = 0, beadHit = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function lv(id) { return W.art[id] || 0; }
  function way(id) { return W.up[id] || 0; }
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
    W.fx.push({ k: "text", x: x, y: y - f.h * 0.5, text: R.name + "!", c: R.c, t: 0, max: 0.8, pop: 1, big: 1 });
    H.fx.burst(x, y, R.c, 1.6); H.fx.stop(0.045); H.fx.shake(6); H.sfx.react(key);
    if (key === "bolt+ice") H.world.hurt(f, d * 3, R.c, 0, 0, true);
    else if (key === "fire+ice") { show({ k: "steam", x: x, y: y, r: 100, c: R.c }); near(9999).forEach(function (o) { if (Math.hypot(o.x - f.x, o.y - f.y) < 100 + o.r) H.world.hurt(o, d * 1.4, R.c, o.x - f.x, o.y - f.y, true); }); }
    else near(9999).filter(function (o) { return o !== f && Math.hypot(o.x - f.x, o.y - f.y) < 230; }).slice(0, 4).concat(f).forEach(function (o) { if (o !== f) show({ k: "bolt", a: [x, y], b: [o.x, o.y - o.h * 0.45], c: R.c, max: 0.25 }); H.world.hurt(o, d * 1.2, R.c, o.x - f.x, o.y - f.y, true); });
  }

  // ---------- 박자를 맞힐 때마다 ----------
  function beat(perfect) {
    var n = ++W.beats, L, d, F;
    if ((L = lv("fire")) && n % (L > 3 ? 2 : 4) === 0) {
      var R = [0, 86, 106, 126, 180][L]; d = dmg("fire", [0, 0.8, 1.1, 1.4, 1.7][L]);
      show({ k: "fire", r: R, max: 0.45, evo: L > 3 }); H.sfx.art("fire");
      near(R + 20).forEach(function (f) { H.world.hurt(f, d, X.ARTS.fire.c, f.x - W.x, f.y - W.y, true); mark(f, "fire", d); });
    }
    if ((L = lv("ice")) && n % (L > 3 ? 4 : 3) === 0) {
      F = near(L > 3 ? 330 : 240).slice(0, L > 3 ? 99 : 2 + L * 2); d = dmg("ice", [0, 0.5, 0.6, 0.75, 1][L]);
      if (F.length) H.sfx.art("ice"); if (L > 3) show({ k: "snow", r: 330, max: 0.6 });
      F.forEach(function (f) { show({ k: "ice", x: f.x, y: f.y - f.h * 0.4, r: f.h * 0.6, rot: Math.random(), max: 0.5 }); H.world.hurt(f, d, X.ARTS.ice.c, 0, 0, true); mark(f, "ice", d * 1.4); });
    }
    if ((L = lv("bolt")) && n % (L > 3 ? 1 : 2) === 0) {
      F = near(320); d = dmg("bolt", [0, 1, 1.1, 1.2, 1.1][L]); if (F.length) H.sfx.art("bolt");
      for (var i = 0, c = L > 3 ? (perfect ? 7 : 4) : L + 1; i < c && F.length; i++) {
        var f = F.splice(Math.floor(Math.random() * F.length), 1)[0], y = f.y - f.h * 0.4;
        show({ k: "bolt", a: [f.x + rnd(-40, 40), y - 260], b: [f.x, y], c: X.ARTS.bolt.c, max: 0.22, wide: L > 3 }); H.world.hurt(f, d, X.ARTS.bolt.c, 0, 1, true); mark(f, "bolt", d);
      }
    }
  }

  function step(dt) {
    A = A.filter(function (a) { return (a.t += dt) < a.max; });
    var L = lv("bead"), i, d, F = W.foes;
    if (L && !W.over) { // 염주: 박자마다 휙 빨라지며 돎
      var n = [0, 3, 4, 5, 9][L], R = beadR(L); ang += dt * (2.2 + W.pulse * 3); d = dmg("bead", [0, 0.45, 0.55, 0.65, 0.75][L]);
      for (i = 0; i < n; i++) {
        var a = ang + i / n * TAU, x = W.x + Math.cos(a) * R, y = W.y - 20 + Math.sin(a) * R * 0.8;
        for (var j = 0; j < F.length; j++) { var f = F[j]; if (!f.dead && !(f.bt > W.t) && Math.hypot(f.x - x, f.y - f.h * 0.4 - y) < f.r + 10) {
          f.bt = W.t + 0.45; H.world.hurt(f, d, X.ARTS.bead.c, f.x - W.x, f.y - W.y, true);
          if (L > 3 && ++beadHit % 12 === 0) W.hp = Math.min(W.max, W.hp + 1);
        } }
      }
    }
    for (i = 0; i < F.length; i++) { var g = F[i]; if (!g.dead && g.burn > W.t && !(g.bn > W.t)) { g.bn = W.t + 0.5; H.world.hurt(g, g.burnD, X.ARTS.fire.c, 0, 0, "dot"); } }
  }
  function beadR(L) { return L > 3 ? 92 : 66; }

  // ---------- 카드 ----------
  function card(kind, id) {
    var a = X.ARTS[id], w = X.WAYS[id], e, n, h = "", k;
    if (kind === "heal") return { kind: kind, id: id, name: "약과 한 입", ic: "약", desc: "체력 30 회복", tag: "" };
    if (kind === "evo") { e = X.EVO[id]; return { kind: kind, id: id, name: e.name, ic: a.ic, desc: e.desc, tag: "조합 완성!", hint: a.name + " + " + X.WAYS[e.way].name }; }
    if (kind === "art") { n = lv(id) + 1; e = X.EVO[id]; h = "조합: " + X.WAYS[e.way].name + (way(e.way) ? " ✓" : "") + " → " + e.name; return { kind: kind, id: id, name: a.name, ic: a.ic, desc: a.desc[n - 1], tag: "술법 " + n + "/3", hint: h }; }
    n = way(id) + 1; for (k in X.EVO) if (X.EVO[k].way === id) h = "조합: " + X.ARTS[k].name + (lv(k) > 2 ? " ✓" : lv(k) ? " " + lv(k) + "/3" : "") + " → " + X.EVO[k].name;
    return { kind: kind, id: id, name: w.name, ic: w.ic, desc: w.desc, tag: "수행 " + n + "/3", hint: h };
  }
  function cards() {
    var out = [], C = [], id, extra = 0, ways = Object.keys(W.up).filter(function (k) { return W.up[k]; }).length;
    for (id in X.EVO) if (lv(id) === 3 && way(X.EVO[id].way)) out.push(card("evo", id));
    out = out.slice(0, 2);
    for (id in X.ARTS) if (!X.ARTS[id].orb && lv(id)) extra++;
    for (id in X.ARTS) if (lv(id) < 3 && (lv(id) || extra < X.EXTRA)) C.push([(lv(id) ? 1.4 + lv(id) * 0.5 : 1.3) * (way(X.EVO[id].way) ? 1.6 : 1), "art", id]);
    for (id in X.WAYS) if (way(id) < 3 && (way(id) || ways < X.WAY_SLOTS)) { var pair = 0; for (var k in X.EVO) if (X.EVO[k].way === id) pair = lv(k); C.push([way(id) ? 0.6 : 0.7 + (pair > 2 ? 2.4 : pair * 0.4), "way", id]); } // 다 키운 술법의 짝은 자주 나옴
    if (W.hp < W.max * 0.7) C.push([1, "heal", "heal"]);
    while (out.length < 3 && C.length) { var s = 0, r, i; C.forEach(function (c) { s += c[0]; }); r = Math.random() * s; for (i = 0; i < C.length - 1; i++) { r -= C[i][0]; if (r < 0) break; } var p = C.splice(i, 1)[0]; out.push(card(p[1], p[2])); }
    if (!out.length) out.push(card("heal", "heal"));
    return out;
  }
  function pick(c) {
    W.safe = Math.max(W.safe, 1);
    if (c.kind === "heal") W.hp = Math.min(W.max, W.hp + 30);
    else if (c.kind === "evo") { W.art[c.id] = 4; W.evos++; H.fx.frame("heavy", "255,215,110"); H.fx.shake(12); H.fx.punch(0.1); H.fx.burst(W.x, W.y - 30, "255,215,110", 3); if (H.banner) H.banner(c.name + " 완성!", "#ffd457"); H.sfx.phase(); }
    else if (c.kind === "art") W.art[c.id] = lv(c.id) + 1;
    else W.up[c.id] = way(c.id) + 1;
  }
  // 지금 가진 것 [글자, 단계, 금색?, 이름]
  function list() { var o = [], id; for (id in X.ARTS) if (lv(id)) o.push([X.ARTS[id].ic, lv(id), lv(id) > 3, lv(id) > 3 ? X.EVO[id].name : X.ARTS[id].name, 1]); for (id in X.WAYS) if (way(id)) o.push([X.WAYS[id].ic, way(id), false, X.WAYS[id].name, 0]); return o; }

  // ---------- 그림 ----------
  function under(g) { // 몸들보다 뒤
    A.forEach(function (a) {
      var u = a.t / a.max, r;
      if (a.k === "fire") {
        r = a.r * (1 - Math.pow(1 - u, 3)); g.globalCompositeOperation = "lighter";
        for (var i = 0; i < (a.evo ? 26 : 18); i++) { var t = i / (a.evo ? 26 : 18) * TAU + W.t, h = (16 + 12 * Math.sin(i * 7 + W.t * 20)) * (1 - u) * (a.evo ? 1.5 : 1), x = W.x + Math.cos(t) * r, y = W.y - 8 + Math.sin(t) * r * 0.82; g.fillStyle = "rgba(255," + (90 + i % 3 * 50) + ",30," + 0.75 * (1 - u) + ")"; g.beginPath(); g.moveTo(x - 9, y); g.quadraticCurveTo(x - 5, y - h, x, y - h * 2.1); g.quadraticCurveTo(x + 6, y - h, x + 9, y); g.closePath(); g.fill(); }
        g.strokeStyle = "rgba(255,150,60," + (1 - u) + ")"; g.lineWidth = 12 * (1 - u) + 1; g.beginPath(); g.ellipse(W.x, W.y - 8, r, r * 0.82, 0, 0, TAU); g.stroke(); g.globalCompositeOperation = "source-over";
      } else if (a.k === "snow") { r = a.r * (1 - Math.pow(1 - u, 3)); g.strokeStyle = "rgba(170,235,255," + 0.8 * (1 - u) + ")"; g.lineWidth = 16 * (1 - u) + 1; g.beginPath(); g.arc(W.x, W.y - 8, r, 0, TAU); g.stroke(); }
    });
  }
  function over(g, glow) { // 몸들보다 앞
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
    var L = lv("bead");
    if (L) for (var k = 0, n2 = [0, 3, 4, 5, 9][L], R = beadR(L); k < n2; k++) { var t = ang + k / n2 * TAU, x = W.x + Math.cos(t) * R, y = W.y - 20 + Math.sin(t) * R * 0.8, z = L > 3 ? 11 : 9;
      g.drawImage(glow(L > 3 ? "255,215,110" : "255,170,90"), x - z * 1.9, y - z * 1.9, z * 3.8, z * 3.8); g.fillStyle = L > 3 ? "#ffd98a" : "#8a4a22"; g.strokeStyle = "#2a1208"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, z * 0.8, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.arc(x - z * 0.25, y - z * 0.3, z * 0.2, 0, TAU); g.fill(); }
  }
  H.arts = {
    reset: function (w) { W = w; A = []; ang = beadHit = 0; W.art = { blue: 1, green: 1, purple: 1 }; W.kin = {}; W.syn = X.syn(w.cfg.party.map(function (p) { return p.art; })); W.beats = W.reacts = W.evos = 0;
      w.cfg.party.forEach(function (p, i) { if (!p.art) return; W.kin[p.art] = (W.kin[p.art] || 0) + 1; if (!i) W.art[p.art] = 1; }); },
    lv: lv, beat: beat, step: step, mark: mark, cards: cards, pick: pick, list: list, under: under, over: over
  };
})();
