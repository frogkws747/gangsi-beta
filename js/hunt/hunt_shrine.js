/**
 * 서낭당 지키기 (hunt_shrine) — 언덕 위 돌무더기 둘레의 원 안에서 박자를 맞히면 괘가 하나씩 켜짐
 * - 여덟 괘 = 맞힌 박 24번 (PERFECT 는 조금 더). 켜지는 동안 원귀가 더 몰려오고, 원을 벗어나 3초가 지나면 하나씩 꺼짐
 * - 원 안에 서 있으면 받는 피해 -25%, 혼 조각이 멀리서도 딸려 옴 (서 있느라 못 줍는 만큼), 다 켜지면 떨어진 혼 조각이 모두 모이고 여덟 괘도 혼 조각이 됨 (깨달음 반 번 치)
 * - 다 켜지면 둘레를 정화하고 오방신의 축복 셋 가운데 하나 (스킬처럼 쌓아 두었다가 내가 열 때 고름)
 * - 게이지: 이단 머리 위 여덟 칸(한 칸 = 괘 하나)과 바닥 원의 금빛 테두리가 같이 차오름. 원을 벗어나면 붉게 깜빡이며 꺼지기까지 남은 시간이 줄어듦
 * - 길잡이: 차원문이 열리면 하늘색으로 문만 가리킴 · 아직 안 켠 서낭당 · 봉인된 비석(노랑)과 본체 · 봉인 대장(빨강)이 화면 밖에 있으면 이단 둘레에 화살표. 하나를 지킨 뒤 20초는 쉼
 */
(function () {
  var H = window.GangsiHunt, P = H.px, TAU = Math.PI * 2, R = 60, SY = 0.8, EACH = 3, FULL = EACH * 8, REST = 20, W = null, cur = null, told = false;
  // t = 이어지는 초 (0 = 바로) · c = 오방색
  var GIFT = {
    blue: { name: "청룡의 힘", ic: "힘", c: "95,170,255", t: 60, desc: "60초 동안 모든 피해 +30%" },
    white: { name: "백호의 걸음", ic: "발", c: "225,232,245", t: 60, desc: "60초 동안 걷는 빠르기 +25% · 혼 조각을 훨씬 멀리서 모음" },
    red: { name: "주작의 숨", ic: "숨", c: "255,105,85", t: 0, desc: "체력 40%를 바로 회복" },
    black: { name: "현무의 등", ic: "막", c: "150,140,200", t: 60, desc: "60초 동안 받는 피해 -35%" },
    gold: { name: "황룡의 깨달음", ic: "깨", c: "255,205,80", t: 0, desc: "스킬 고르기 +1번" }
  };
  function on(id) { return !!(W && W.bless && W.bless[id] > W.t); }
  function inside(h) { var r = h.s.ring, x = W.x / P.U - h.x - r[0], y = (W.y / P.U - h.y - r[1]) / SY; return Math.hypot(x, y) < R + 3 && W.gz > 20; }
  function spot(h, i) { var a = i / 8 * TAU - TAU / 4, r = h.s.ring; return [h.x + r[0] + Math.cos(a) * R, h.y + r[1] + Math.sin(a) * R * SY]; } // i 번째 괘 자리 (도트)

  function step(dt) {
    if (!W || !P.on || W.over) return; H.seal.step(); var L = H.hill.near(), i, h, was = cur; cur = null;
    for (i = 0; i < L.length; i++) {
      h = L[i]; if (!h.s.ring || h.done) continue;
      if (inside(h)) { cur = h; h.out = 0; }
      else if (h.g > 0) { h.out = (h.out || 0) + dt; if (h.out > 3) { h.out -= 1.4; h.g = Math.max(0, (Math.ceil(h.g / EACH) - 1) * EACH); } }
    }
    if (cur && cur !== was && !cur.hi) { cur.hi = true; H.sfx.shrine("in"); if (H.banner) H.banner(told ? "서낭당" : "서낭당 · 원 안에서 박자를 맞혀 괘를 켜요", "#ffd457", true); told = true; }
  }
  // 박자를 맞힐 때마다 (hunt_arts.js 의 beat)
  function beat(perfect) {
    if (W && !W.over) H.seal.beat(); if (!cur || cur.done || W.over) return; var a = Math.floor(cur.g / EACH), b, p, h = cur; h.g = Math.min(FULL, h.g + (perfect ? 1.2 : 1)); b = Math.floor(h.g / EACH + 1e-6);
    W.lit = W.t; for (; a < b; a++) { W.cell = { n: a, t: W.t }; p = spot(h, a); H.sfx.shrine("gua", a); H.fx.burst(p[0] * P.U, p[1] * P.U - 4, W.st.c, 0.7); if (a % 2 === 0) more(h); }
    if (h.g >= FULL - 1e-6) full(h);
  }
  function more() { // 불빛을 보고 몰려옴
    var n = 4 + Math.round(W.st.max / 40), room = Math.round(W.st.max * 1.15) - W.foes.length; if (W.phase === 3) n = Math.ceil(n / 3);
    for (n = Math.min(n, room); n > 0; n--) H.world.put("small");
  }
  function full(h) {
    h.done = true; cur = null; var r = h.s.ring, x = (h.x + r[0]) * P.U, y = (h.y + r[1]) * P.U, d = H.world.power(null) * 3; W.shrines = (W.shrines || 0) + 1; h.at = W.t;
    H.sfx.shrine("full"); H.fx.stop(0.12); H.fx.punch(0.09); H.fx.shake(13); H.fx.frame("heavy", "255,225,140"); H.buzz([30, 20, 60]); for (var i = 0, p; i < 8; i++) { p = spot(h, i); H.fx.burst(p[0] * P.U, p[1] * P.U - 6, "255,225,140", 1.7, i / 8 * TAU - TAU / 4); W.gems.push({ x: p[0] * P.U, y: p[1] * P.U, v: Math.ceil(H.rules.need(W.lv) / 16), t: 0, go: 0.01, hz: h.s.ring ? 20 : 0 }); }
    W.fx.push({ k: "ring", x: x, y: y - 8, r: 300, c: "255,225,140", t: 0, max: 0.55 });
    W.foes.slice().forEach(function (f) { if (!f.dead && Math.hypot(f.x - x, f.y - y) < 290) { H.world.hurt(f, d, "255,225,140", f.x - x, f.y - y, true); if (!f.boss) { f.vx *= 3; f.vy *= 3; f.stun = 0.7; } } });
    W.rest = W.t + REST; W.gems.forEach(function (g) { g.go = Math.max(g.go, 0.35); }); W.gift.push(deal()); if (H.banner) H.banner("서낭당 정화! 「축복」을 골라요", "#ffd457");
  }
  function deal() { // 다섯 가운데 셋. 다치지 않았으면 회복은 빼고
    var L = Object.keys(GIFT).filter(function (k) { return k !== "red" || W.hp < W.max * 0.85; }), o = []; while (o.length < 3) o.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]);
    return o.map(function (k) { var g = GIFT[k]; return { kind: "bless", id: k, name: g.name, desc: g.desc, tag: "서낭당의 축복", c: g.c }; });
  }
  function take(c) {
    var g = GIFT[c.id]; W.safe = Math.max(W.safe, 1); H.fx.burst(W.x, W.y - 30, g.c, 2.4); H.fx.punch(0.06); H.sfx.shrine("take"); if (H.banner) H.banner(g.name, "rgb(" + g.c + ")", true);
    if (c.id === "red") W.hp = Math.min(W.max, W.hp + W.max * 0.4); else if (c.id === "gold") W.due++; else W.bless[c.id] = W.t + g.t;
  }

  // ---------- 그림 ----------
  function plate(T, n) { // 바닥에 새긴 원과 여덟 괘 (n 개가 켜진 모습)
    var w = R * 2 + 34, h = Math.ceil((R * 2 + 34) * SY); return P.paint("shrine" + T.acc + n, w, h, function (g) {
      var cx = w >> 1, cy = h >> 1, m = P.ramp(n > 7 ? "255,215,110" : T.acc), i, j, G = [7, 3, 5, 1, 0, 4, 2, 6];
      g.fillStyle = "#0a0718"; P.ring(g, cx, cy, R - 3, R + 4, SY); g.fillStyle = m[2]; P.ring(g, cx, cy, R - 1, R + 2, SY); g.fillStyle = m[n > 7 ? 5 : 4]; P.ring(g, cx, cy, R, R + 1, SY); g.fillStyle = m[2]; P.ring(g, cx, cy, R - 17, R - 16, SY);
      for (i = 0; i < 8; i++) {
        var a = i / 8 * TAU - TAU / 4, c = Math.cos(a), s = Math.sin(a), on = i < n;
        for (j = 0; j < 3; j++) { var r = R - 13 + j * 4.4, x = cx + c * r, y = cy + s * r * SY, tx = -s * 7, ty = c * 7 * SY; g.fillStyle = on ? "#fff3c4" : m[2]; if (G[i] >> j & 1) P.line(g, x - tx, y - ty, x + tx, y + ty, 2); else { P.line(g, x - tx, y - ty, x - tx * 0.35, y - ty * 0.35, 2); P.line(g, x + tx * 0.35, y + ty * 0.35, x + tx, y + ty, 2); } }
      }
      g.fillStyle = m[1]; P.ring(g, cx, cy, 0, 17, SY); g.fillStyle = m[3]; P.ring(g, cx, cy, 15.5, 17, SY); P.taeguk(g, cx, cy, 13, n / 8 * TAU, n > 7 ? "#fff3c4" : m[3], m[1], SY);
    });
  }
  function under() {
    if (!W || !P.on) return; H.seal.under(); var T = P.land.at(W), g = P.q;
    H.hill.near().forEach(function (h) {
      var r = h.s.ring; if (!r) return; var x = h.x + r[0] + P.ox, y = h.y + r[1] + P.oy - H.hill.tall(h.x + r[0], h.y + r[1]), n, k, i, p, q; if (x < -130 || y < -130 || x > P.w + 130 || y > P.h + 130) return;
      n = h.done ? 8 : Math.floor(h.g / EACH + 1e-6); k = plate(T, n); g.globalAlpha = h.done ? 0.62 : cur === h ? 1 : 0.8; g.drawImage(k, x - (k.width >> 1), y - (k.height >> 1)); g.globalAlpha = 1;
      P.light(h.done ? "255,205,110" : W.st.c, x, y, R + 26, (h.done ? 0.2 : cur === h ? 0.3 + W.pulse * 0.2 : 0.16) + 0.02 * n, SY);
      if (!h.done && h.g > 0) { q = h.g / FULL * 128; for (i = 0; i < q; i++) { p = i / 128 * TAU - TAU / 4; k = Math.round(x + Math.cos(p) * (R + 1)); g.fillStyle = h !== cur ? "#ff7a5a" : q - i < 3 ? "#fff" : "#ffcf58"; g.fillRect(k - 1, Math.round(y + Math.sin(p) * (R + 1) * SY) - 1, 4, 3); } } // 원의 테두리도 같이 차오름
      for (i = 0; i < n && !h.done; i++) { p = i / 8 * TAU - TAU / 4; P.light("255,225,130", x + Math.round(Math.cos(p) * (R - 8)), y + Math.round(Math.sin(p) * (R - 8) * SY), 13, 0.4 + W.pulse * 0.35, SY); }
      q = h.at === undefined ? 9 : W.t - h.at; if (q < 1.1) for (i = 0; i < 5; i++) { g.globalAlpha = Math.max(0, 0.6 - q * 0.55) * (1 - i * 0.12); g.fillStyle = ["#fff8dc", "#ffe9a0", "#ffd057", "#e8a238", "#9a5a28"][i]; g.fillRect(x - 6 - i * 6, -9, 12 + i * 12, y + 9); g.globalAlpha = 1; } // 하늘로 솟는 빛
    });
  }
  function held() { // 지금 게이지를 보여 줄 서낭당: 들어서 있는 것, 또는 켜다 말고 벗어난 것
    if (!W || !P.on || W.over || W.room || W.trip) return null; if (cur) return cur; var L = H.hill.near(), i; for (i = 0; i < L.length; i++) if (L[i].s.ring && !L[i].done && L[i].g > 0) return L[i]; return null;
  }
  function gauge() { // 이단 머리 위: 여덟 칸 (발에서 72도트 위)
    var h = held(), g = P.q, x, y, i, v, c, out, m; if (!h) return; out = h !== cur; x = Math.round(W.x / P.U) + P.ox - 46; y = Math.round(W.y / P.U) + P.oy - Math.round(W.z) - 80; m = P.ramp(out ? "255,90,70" : "255,205,80"); c = out && Math.floor(W.t * 6) % 2;
    if (!out) P.light("255,205,80", x + 46, y + 5, 58, 0.16 + 0.24 * Math.max(0, 1 - (W.t - (W.lit || -9)) * 4), 0.4);
    g.fillStyle = "#0c0814"; g.fillRect(x - 2, y - 2, 96, 14); g.fillStyle = m[c ? 1 : 2]; g.fillRect(x - 1, y - 1, 94, 12); g.fillStyle = "#150e24"; g.fillRect(x, y, 92, 10);
    for (i = 0; i < 8; i++) {
      v = Math.max(0, Math.min(1, h.g / EACH - i)); g.fillStyle = "#2e2346"; g.fillRect(x + 1 + i * 11.5 | 0, y + 1, 10, 8); var X = x + 1 + i * 11.5 | 0, w = Math.round(10 * v), hot = W.cell && W.cell.n === i && W.t - W.cell.t < 0.25; if (!w) continue;
      g.fillStyle = hot ? "#fff" : v < 1 ? m[2] : m[3]; g.fillRect(X, y + 1, w, 8); g.fillStyle = hot ? "#fff" : v < 1 ? m[3] : m[5]; g.fillRect(X, y + 1, w, 2); if (v === 1 && !hot) { g.fillStyle = m[1]; g.fillRect(X + 2, y + 4, 6, 1); g.fillRect(X + 2, y + 6, 6, 1); }
    }
    if (out && h.out < 3) { g.fillStyle = "#0c0814"; g.fillRect(x - 2, y + 13, 96, 5); g.fillStyle = m[4]; g.fillRect(x, y + 14, Math.round(92 * (1 - h.out / 3)), 3); }
  }
  function tell() { // 게이지 위의 또렷한 글 (hunt_draw.js 가 그림): [글, 빛깔]
    var h = held(); if (!h) return null; return h === cur ? ["서낭당 " + Math.floor(h.g / EACH + 1e-6) + " / 8", "#ffe28a"] : ["원 안으로 돌아가요!", "#ff8a7a"];
  }
  function arrow(c, a, red) { // 이단 둘레의 화살표
    var k = Math.round(a / TAU * 32) & 31, im = P.paint("way" + c + k, 26, 26, function (g) {
      var m = P.ramp(c), t = k / 32 * TAU, C = Math.cos(t), S = Math.sin(t), x, y; function shape(u, v, w) { return u < 9 + w && u > -7 - w && Math.abs(v) < (9 - u) * 0.62 + w && !(u < -2 - w && Math.abs(v) < (-2 - u) * 1.5 - w); }
      for (y = 0; y < 26; y++) for (x = 0; x < 26; x++) { var X = x - 12.5, Y = y - 12.5, u = X * C + Y * S, v = -X * S + Y * C; if (shape(u, v, 0)) { g.fillStyle = m[v < 0 ? 5 : 3]; g.fillRect(x, y, 1, 1); } else if (shape(u, v, 1.8)) { g.fillStyle = "#0c0814"; g.fillRect(x, y, 1, 1); } }
    }), d = 62 + Math.round(W.pulse * 4), x = (P.w >> 1) + Math.round(Math.cos(a) * d), y = (P.h >> 1) + Math.round(Math.sin(a) * d * 0.86) - 4;
    P.light(c, x, y, 18, 0.4 + W.pulse * 0.25); P.q.drawImage(im, x - 13, y - 13); if (red) return;
  }
  function away(x, y) { return x < 26 || y < 40 || x > P.w - 26 || y > P.h - 26; }
  function ways() {
    if (!W || !P.on || W.over || W.trip) return; var b = null, bd = 1e9, D = W.door; if (D) { bd = [D.x + P.ox, D.y + P.oy - 40]; if (away(bd[0], bd[1])) arrow("120,240,255", Math.atan2(bd[1] - P.h / 2, bd[0] - P.w / 2)); } else if (!W.room && W.t >= W.rest) H.hill.near().forEach(function (h) { var r = h.s.ring || h.s.seal; if (h.done || h.open) return; var x = h.x + r[0] + P.ox, y = h.y + r[1] - 34 + P.oy, d = Math.hypot(x - P.w / 2, y - P.h / 2); if (d < bd) { bd = d; b = [x, y]; } });
    if (b && away(b[0], b[1])) arrow("255,210,95", Math.atan2(b[1] - P.h / 2, b[0] - P.w / 2));
    W.bosses.concat(W.mobs).forEach(function (o) { if (o.dead) return; var x = Math.round(o.x / P.U) + P.ox, y = Math.round((o.y - o.h * 0.4) / P.U) + P.oy - Math.round(o.hz || 0); if (away(x, y)) arrow("255,80,70", Math.atan2(y - P.h / 2, x - P.w / 2)); });
  }
  function list() { var o = []; if (W) for (var k in GIFT) if (on(k)) o.push([GIFT[k].ic, GIFT[k].c, W.bless[k] - W.t, GIFT[k].t]); return o; } // 지금 받고 있는 축복 (화면 왼쪽 위)
  H.shrine = { reset: function (w) { W = w; W.bless = {}; W.gift = []; W.rest = 0; H.seal.reset(w); cur = null; }, step: step, beat: beat, take: take, on: on, under: under, ways: ways, gauge: gauge, tell: tell, list: list, now: function () { return cur; }, GIFT: GIFT };
})();
