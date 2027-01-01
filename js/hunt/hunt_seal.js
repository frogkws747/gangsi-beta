/**
 * 봉인된 비석 (hunt_seal) — 길쭉한 언덕 위의 비석. 곁에서 박자를 네 번 맞히면 봉인이 찢기고 봉인 대장이 깨어남
 * - 내가 직접 깨우는 센 놈: 큰 사념체보다 훨씬 질기고 빠르고 아픔. 다스리면 스킬 고르기 +2
 * - 안 건드리면 아무 일도 없음. 부르는 곳 = hunt_shrine.js (걸음 · 박자 · 바닥 그림 · 길잡이)
 */
(function () {
  var H = window.GangsiHunt, P = H.px, TAU = Math.PI * 2, R = 32, SY = 0.8, HITS = 4, RED = "255,84,70", MOB = { hp: 2.6, sp: 1.25, hurt: 1.3, r: 30, h: 138, gift: 2 }, DARK = "#24060f", W = null, cur = null;
  function at(h) { var s = h.s.seal; return [h.x + s[0], h.y + s[1]]; } // 비석 자리 (도트)
  function beside(h) { var q = at(h), x = W.x / P.U - q[0], y = (W.y / P.U - q[1] - 8) / SY; return Math.hypot(x, y) < R + 3 && W.gz > 20; }
  function step() {
    var L = H.hill.near(), i, h; cur = null;
    for (i = 0; i < L.length; i++) { h = L[i]; if (h.s.seal && !h.open && beside(h)) cur = h; }
    if (cur && !cur.hi) { cur.hi = true; H.sfx.shrine("in"); if (H.banner) H.banner("봉인된 비석 · 박자 " + HITS + "번에 깨어나요", "#ff8a7a", true); }
    W.mobs = W.mobs.filter(function (f) { if (f.dead) won(f); return !f.dead; });
  }
  function beat() {
    if (!cur) return; var h = cur, q = at(h); h.sg = (h.sg || 0) + 1; H.sfx.shrine("gua", [5, 3, 1, 0][h.sg - 1] || 0); H.fx.burst(q[0] * P.U, q[1] * P.U - 40, RED, 0.9); H.fx.shake(3 + h.sg);
    if (h.sg >= HITS) wake(h, q);
  }
  function mob(x, y, hp) { // 대장 한 마리
    var f = H.world.put("big"); f.x = x; f.y = y; f.hz = H.hill.z(x, y); f.hp *= MOB.hp * hp; f.max = f.hp; f.sp *= MOB.sp; f.hurt *= MOB.hurt; f.r = MOB.r; f.h = MOB.h; f.mob = true; W.mobs.push(f); W.safe = Math.max(W.safe, 0.8); return f;
  }
  function call(hp) { // 새 수련의 중간 대장 (hunt_trial.js): 비석 없이 화면 가장자리에서 걸어 들어옴. hp = 봉인 대장의 몇 배
    var a = Math.random() * TAU, f = mob(W.x + Math.cos(a) * H.view.w * 0.46, W.y + Math.sin(a) * H.view.h * 0.4, hp); f.mid = true; H.sfx.roar(); H.fx.frame("heavy", RED); H.fx.shake(12); H.buzz([40, 30, 80]); H.fx.burst(f.x, f.y - 40, RED, 2.2);
  }
  function wake(h, q) {
    h.open = true; cur = null; h.at = W.t; var x = q[0] * P.U, y = q[1] * P.U, a = Math.atan2(y - W.y, x - W.x), f = mob(W.x + Math.cos(a) * 120, W.y + Math.sin(a) * 90, 1), i, n = 4 + Math.round(W.st.max / 40), s;
    for (i = 0; i < n; i++) { s = H.world.put("small"); s.x = f.x + Math.cos(i / n * TAU) * 52; s.y = f.y + Math.sin(i / n * TAU) * 40; }
    H.sfx.roar(); H.fx.frame("heavy", RED); H.fx.stop(0.1); H.fx.shake(14); H.fx.punch(0.07); H.buzz([40, 30, 80]); H.fx.burst(x, y - 40, RED, 2.6); if (H.banner) H.banner("봉인 대장이 깨어났다!", "#ff6a5a");
  }
  function won(f) {
    W.due += MOB.gift; H.sfx.shrine("full"); H.fx.burst(f.x, f.y - f.h * 0.5, "255,225,140", 3.2); H.fx.punch(0.08); if (H.banner) H.banner((f.mid ? "중간 대장" : "봉인 대장") + " 정화! 스킬 +" + MOB.gift, "#ffd457");
  }

  // ---------- 그림 ----------
  function plate(n) { // 비석 둘레의 붉은 금 (맞힌 만큼 네 귀가 켜짐. 5 = 풀린 뒤)
    var w = R * 2 + 12, h = Math.ceil(w * SY); return P.paint("seal" + n, w, h, function (g) {
      var cx = w >> 1, cy = h >> 1, m = P.ramp(n > 4 ? "120,110,150" : RED), i, a, x, y; g.fillStyle = "#0a0718"; P.ring(g, cx, cy, R - 2, R + 3, SY); g.fillStyle = m[2]; P.ring(g, cx, cy, R - 1, R + 2, SY); g.fillStyle = m[4]; P.ring(g, cx, cy, R, R + 1, SY); g.fillStyle = m[1]; P.ring(g, cx, cy, R - 8, R - 7, SY);
      for (i = 0; i < 4; i++) { a = (i + 0.5) / 4 * TAU; x = Math.round(cx + Math.cos(a) * (R + 1)); y = Math.round(cy + Math.sin(a) * (R + 1) * SY); g.fillStyle = "#0a0718"; g.fillRect(x - 4, y - 3, 8, 7); g.fillStyle = n < 5 && i < n ? "#fff0d8" : m[3]; g.fillRect(x - 3, y - 2, 6, 5); g.fillStyle = m[1]; g.fillRect(x - 1, y - 1, 2, 3); }
    });
  }
  function paper() { // 비석에 붙은 봉인 부적
    return P.paint("sealtag", 15, 25, function (g) { [["#2a1206", 0, 0, 15, 25], ["#e8c46a", 1, 1, 13, 23], ["#fff0b4", 1, 1, 13, 2], ["#b9852e", 1, 21, 13, 3], ["#b3201a", 7, 4, 1, 15], ["#b3201a", 4, 5, 7, 1], ["#b3201a", 4, 9, 7, 1], ["#b3201a", 3, 13, 9, 1], ["#b3201a", 4, 16, 1, 3], ["#b3201a", 10, 16, 1, 3], ["#b3201a", 5, 7, 1, 1], ["#b3201a", 9, 7, 1, 1]].forEach(function (r) { g.fillStyle = r[0]; g.fillRect(r[1], r[2], r[3], r[4]); }); });
  }
  function under() { // 바닥의 금
    H.hill.near().forEach(function (h) {
      if (!h.s.seal) return; var q = at(h), x = q[0] + P.ox, y = q[1] + 8 + P.oy - H.hill.tall(q[0], q[1]), g = P.q, k; if (x < -60 || y < -60 || x > P.w + 60 || y > P.h + 60) return;
      k = plate(h.open ? 5 : h.sg || 0); g.globalAlpha = h.open ? 0.45 : cur === h ? 1 : 0.8; g.drawImage(k, x - (k.width >> 1), y - (k.height >> 1)); g.globalAlpha = 1; if (!h.open) P.light(RED, x, y, R + 14, 0.2 + W.pulse * 0.16 + (h.sg || 0) * 0.06, SY);
    });
  }
  function stand(h, L) { // 비석 앞면의 부적: 맞힐 때마다 밑에서부터 찢겨 나감
    if (!h.s.seal || !W || h.open) return; var q = at(h);
    L.push([q[1] * P.U + 1, function () {
      var n = h.sg || 0, k = paper(), x = q[0] + P.ox, y = q[1] + P.oy - H.hill.tall(q[0], q[1]) - 46, c = 25 - n * 5, j = n && cur === h && W.pulse > 0.6 ? (Math.floor(W.t * 40) % 2 ? 1 : -1) : 0;
      if (x < -30 || y < -40 || x > P.w + 30 || y > P.h + 10) return; P.light(RED, x, y + 12, 22, 0.35 + W.pulse * 0.3); P.q.drawImage(k, 0, 0, 15, c, x - 7 + j, y, 15, c);
      if (n) { P.q.fillStyle = "#2a1206"; for (var i = 0; i < 15; i += 3) P.q.fillRect(x - 7 + j + i, y + c - (i % 2 ? 2 : 1), 2, 2); } // 찢긴 끝
    }]);
  }
  // 봉인 대장의 모습 = 본체 그림을 그대로 쓰고 검붉은 그늘을 덮음
  function look(f) { return [P.sheetOf(f.foe), "b_" + (f.near ? "action" : f.face || "front"), false]; }
  function shade(k, x, y, o) { var c = o.c; o.c = DARK; P.q.globalAlpha = 0.52 - W.pulse * 0.14; P.chr(k[0], k[1], x, y, o); P.q.globalAlpha = 1; o.c = c; P.q.globalCompositeOperation = "lighter"; o.c = "#ff3a2a"; P.q.globalAlpha = 0.1 + W.pulse * 0.16; P.chr(k[0], k[1], x, y, o); P.q.globalAlpha = 1; P.q.globalCompositeOperation = "source-over"; o.c = c; }
  function aura(f, x, y) { // 발밑 금과 붉은 빛
    var g = P.q, k = P.paint("mob", 66, 56, function (g) { var m = P.ramp(RED), i, a; g.fillStyle = m[2]; P.ring(g, 33, 28, 29, 31, SY); g.fillStyle = m[4]; for (i = 0; i < 8; i++) { a = i / 8 * TAU; g.fillRect(Math.round(32 + Math.cos(a) * 30), Math.round(27 + Math.sin(a) * 30 * SY), 3, 3); } });
    g.globalAlpha = 0.75 + W.pulse * 0.25; g.drawImage(k, x - 33, y - 28); g.globalAlpha = 1; P.light(RED, x, y - 44, 70, 0.4 + W.pulse * 0.25);
  }
  H.seal = { call: call, reset: function (w) { W = w; W.mobs = []; cur = null; }, step: step, beat: beat, under: under, stand: stand, aura: aura, look: look, shade: shade, DARK: DARK, at: at, now: function () { return cur; } };
})();
