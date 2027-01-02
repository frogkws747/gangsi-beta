/**
 * 본체 (hunt_boss) — 보스방에서 본체 혼자 싸우는 법
 * - 기술은 늘 같은 차례: 돌진 → 혼불 기둥 → 원혼탄. 예고가 끝나는 때는 박자에 맞음
 * - 돌진은 벽(방 가장자리)에 부딪힐 때까지 2번(분노하면 3번) 이어짐. 부딪히면 기절 = 빈틈: 그동안 맞는 피해가 커짐 (X.ROOM). 벽 가까이에서 돌진을 받아 넘기는 것이 공략
 * - 혼불 기둥은 이단이 선 자리에 솟음 → 걷고 있으면 안 맞음. 하드(기술을 이어서 쓰는 본체 · 분노)부터는 앞길도 막지만, 걸어서 닿는 곳보다 멀리 솟아 곧장 걸어도 안 맞음 · 원혼탄은 사이를 메우며 두 겹(분노하면 세 겹)
 * - 방은 hunt_room.js. 도트 그림을 못 불러왔을 때는 방 없이 그 자리에서 싸움 (이때 돌진은 부딪힐 곳이 없음)
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, TAU = Math.PI * 2, W = null, RED = "255,84,70";
  var TURN = [1, 2, 0], READY = [0.65, 0.85, 0.5], DASH = 560, FAR = 320, last = null, vx = 0, vy = 0; // 차례 · 예고 초 [원혼탄, 돌진, 기둥] · 돌진 빠르기와 가장 먼 거리(세상 칸)
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255); }
  function onBeat(s) { var b = H.music.beat(), l = H.music.bl; return Math.max(s * 0.8, (Math.ceil(b + s / l - 0.2) - b) * l); } // s 초쯤 뒤의 박
  function rest(f) { f.act = ""; f.two = W.st.tr.twice && !f.two; f.cd = (f.two ? 0.3 : W.st.cd) * (f.mad ? 0.7 : 1); } // 업화: 기술을 이어서 한 번 더

  function enter() { // 본체가 하늘에서 내려옴
    var foe = W.cfg.foe, n = W.st.tr.twin ? 2 : 1, i, b, R = W.room;
    for (i = 0; i < n; i++) {
      b = H.world.put("boss"); W.bosses.push(b); if (i) b.foe = W.cfg.foe2 || foe; b.turn = i * 2; b.cd = 1.6 + i * 1.3; b.hp *= X.ROOM.hp; b.max = b.hp; b.up = (W.st.sting || 1) * X.ROOM.hurt * (n > 1 ? X.ROOM.twin : 1); b.hurt *= b.up; b.sp *= X.ROOM.speed;
      b.x = (R ? R.x : W.x) + (n > 1 ? (i ? 1 : -1) * 90 : 0); b.y = R ? R.y - 90 : W.y - H.view.h * 0.4; b.act = "drop"; b.actT = b.actM = 0.5 + i * 0.25; b.skill = 1; b.hz = 260;
    }
    H.sfx.roar(); if (H.banner) H.banner(foe.name + (n > 1 ? " 쌍혼!" : " 본체!"), foe.color);
  }
  function landed(f) {
    f.act = ""; f.hz = 0; H.sfx.boss("land"); H.fx.stop(0.1); H.fx.shake(18); H.fx.punch(0.09); H.fx.frame("heavy", rgb(f.foe.color)); H.buzz([50, 30, 90]); H.fx.burst(f.x, f.y - 10, rgb(f.foe.color), 2.6);
    W.fx.push({ k: "ring", x: f.x, y: f.y, r: 190, c: rgb(f.foe.color), t: 0, max: 0.5 });
  }
  function gap(f) { // 결계에 부딪힘
    f.stun = X.ROOM.stun; f.gap = W.t + X.ROOM.stun; H.room.crash(f); H.sfx.boss("crash"); H.fx.stop(0.12); H.fx.shake(16); H.fx.kick(Math.cos(f.ang), Math.sin(f.ang), 16); H.buzz([40, 20, 70]); H.fx.burst(f.x + Math.cos(f.ang) * f.r, f.y - 40 + Math.sin(f.ang) * f.r, "255,240,190", 2.2);
    W.fx.push({ k: "text", x: f.x, y: f.y - f.h - 22, text: "빈틈!", c: "255,226,110", t: 0, max: 1.5, pop: 1, big: true });
  }

  function aim(f) { f.ang = Math.atan2(W.y - f.y, W.x - f.x); f.far = Math.min(FAR, W.room ? H.room.ray(f, f.ang) : FAR); f.wall = f.far < FAR; }

  // 본체 하나의 움직임. true = 기술을 쓰는 중이라 스스로 안 걸음
  function step(f, dt) {
    if (f.act === "drop") { f.actT -= dt; var u = Math.max(0, f.actT / f.actM); f.hz = 260 * u * (2 - u); if (f.actT <= 0) landed(f); return true; }
    if (!last || last[2] !== W.t) { if (last && dt > 0) { var q = Math.min(1, dt * 8); vx += ((W.x - last[0]) / dt - vx) * q; vy += ((W.y - last[1]) / dt - vy) * q; } last = [W.x, W.y, W.t]; } // 이단이 가려는 쪽 (본체가 둘이어도 한 번만 잼)
    f.cd -= dt; if (!f.mad && W.st.tr.rage && f.hp < f.max * 0.5) { f.mad = true; H.sfx.roar(); H.fx.frame("heavy", RED); H.fx.shake(12); if (H.banner) H.banner("분노했다! 기술이 빨라져요", "#ff7a5a"); }
    if (!f.act && f.cd <= 0) {
      f.skill = TURN[f.turn++ % 3]; f.act = "ready"; f.actT = f.actM = onBeat(READY[f.skill] * (f.mad ? 0.85 : 1)); f.more = f.mad ? 3 : 2; aim(f); H.sfx.roar(); if (H.banner) H.banner((f.skill === 2 ? "혼불 기둥" : f.foe.skills[f.skill]) + "!", f.foe.color, true);
    }
    if (!f.act) return false; f.actT -= dt;
    if (f.act === "ready") {
      if (f.actT > 0) return true;
      if (f.skill === 1) { f.act = "dash"; f.ran = 0; H.sfx.blast(); H.fx.kick(Math.cos(f.ang), Math.sin(f.ang), 10); }
      else if (f.skill === 2) { f.act = "pillar"; f.left = f.mad ? 6 : 4; f.actT = 0; }
      else { shots(f, f.more); if (--f.more > 0) f.actT = 0.42; else rest(f); }
    } else if (f.act === "dash") {
      var d = Math.min(DASH * dt, f.far - f.ran); f.x += Math.cos(f.ang) * d; f.y += Math.sin(f.ang) * d; f.ran += d; H.fx.shake(4);
      if (f.ran >= f.far - 0.5) { if (f.wall && W.room) { rest(f); gap(f); } else if (--f.more > 0) { f.act = "ready"; f.actT = f.actM = onBeat(0.5); aim(f); H.sfx.boss("mark"); } else rest(f); } // 벽에 안 부딪히면 곧바로 한 번 더
    } else if (f.actT <= 0) { // 기둥: 박자마다 이단이 선 자리에 하나씩
      var bl = H.music.bl, arm = onBeat(X.ROOM.warn), ahead = (W.st.tr.twice || f.mad) && Math.hypot(vx, vy) > 90, z, zx; [0, 1].forEach(function (k) { if (k && !ahead) return; z = { x: W.x + (k ? vx * arm * 1.9 : 0), y: W.y + (k ? vy * arm * 1.9 : 0), r: 52, t: 0, arm: arm, max: arm + 0.42, slam: true, d: f.hurt, c: rgb(f.foe.color) }; zx = z.x; if (W.room) H.room.hold(z, 10); if (!k || Math.abs(zx - z.x) < 1) W.zones.push(z); });
      H.sfx.boss("mark"); f.actT = bl * (bl < 0.36 ? 2 : 1); if (--f.left <= 0) rest(f);
    }
    return true;
  }
  function shots(f, k) {
    var n = W.st.shots, off, i, a; if (!f.off || k >= (f.mad ? 3 : 2)) f.off = Math.random(); off = f.off += 0.5; // 앞 겹의 사이를 메움
    for (i = 0; i < n; i++) { a = (i + off) / n * TAU; W.bad.push({ x: f.x, y: f.y - 40, vx: Math.cos(a) * 124, vy: Math.sin(a) * 124, t: 0, max: 4.2, r: 9, up: f.up }); }
    H.sfx.blast(); H.fx.shake(8); H.fx.burst(f.x, f.y - 50, "255,60,90", 1.8);
  }
  function slam(z) { // 혼불 기둥이 솟는 순간 (hunt_minion.js 의 zones 가 부름). 예고 동안은 안 다침
    if (z.t < z.arm || z.done) return; z.done = true; H.sfx.boss("pillar"); H.fx.shake(7); H.fx.burst(z.x, z.y - 20, z.c, 1.3); if (Math.hypot(z.x - W.x, (z.y - W.y) * 1.25) < z.r - 5) H.world.ouch(z.d); // 고리 끝에 걸친 것은 봐줌
  }

  // ---------- 그림 (도트) ----------
  function ax(x) { return Math.round(x / P.U) + P.ox; }
  function ay(y) { return Math.round(y / P.U) + P.oy; }
  function pillar(z) { // 바닥의 금이 차오르다가 박자에 기둥이 솟음
    var g = P.q, x = ax(z.x), y = ay(z.y), r = Math.round(z.r / P.U), m = P.ramp(z.c), u = Math.min(1, z.t / z.arm), k, v, i, w, h;
    if (z.t < z.arm) { // 어느 바닥에서도 보이게 늘 빨강 (돌진할 길과 같은 색). 안에서부터 차올라 금에 닿으면 솟음
      k = P.paint("pilred" + r, r * 2 + 14, Math.ceil(r * 1.6) + 14, function (q, c) {
        var X0 = c.width >> 1, Y0 = c.height >> 1, n, a, d, e; q.fillStyle = "rgba(255,40,40,0.3)"; P.ring(q, X0, Y0, 0, r, 0.8); q.fillStyle = "#5a0a14"; P.ring(q, X0, Y0, r - 1, r + 3, 0.8); q.fillStyle = "#ff5a46"; P.ring(q, X0, Y0, r, r + 2, 0.8);
        for (n = 0; n < 12; n++) { a = n / 12 * TAU + 0.2; e = n % 3 ? 5 : 11; for (d = -3; d < e; d++) { q.fillStyle = d < 0 ? "#ffd08a" : "#ff7a5a"; q.fillRect(Math.round(X0 + Math.cos(a + Math.sin(d * 1.9 + n) * 0.05) * (r - d)), Math.round(Y0 + Math.sin(a + Math.sin(d * 1.9 + n) * 0.05) * (r - d) * 0.8), 2, 2); } } // 안으로 갈라진 금
      });
      g.drawImage(k, x - (k.width >> 1), y - (k.height >> 1)); g.fillStyle = u > 0.82 ? "rgba(255,236,200,0.62)" : "rgba(255,70,50,0.42)"; P.ring(g, x, y, 0, r * u, 0.8); g.fillStyle = u > 0.82 ? "#fff" : "#ffd08a"; P.ring(g, x, y, r * u - 2, r * u, 0.8); return;
    }
    v = (z.t - z.arm) / 0.42; h = (v < 0.2 ? v * 5 : 1 - (v - 0.2) * 0.3) * 132; w = r * 0.86 * (v < 0.2 ? 1 : 1 - (v - 0.2) * 0.95); var T = Math.floor(z.t * 24); // 불길: 세로 줄마다 높이가 다르고 위로 갈수록 좁아짐
    P.light(z.c, x, y, r + 26, 0.8 * (1 - v), 0.8); g.globalAlpha = 1 - v * v * 0.6; g.fillStyle = m[2]; P.ring(g, x, y, 0, w, 0.5);
    for (i = 0; i < 4; i++) { g.fillStyle = m[[2, 3, 5, 6][i]]; var W2 = w * [1, 0.78, 0.5, 0.24][i], Hh = h * [1, 0.88, 0.7, 0.5][i]; for (k = -Math.floor(W2); k <= W2; k += 2) { var e = 1 - Math.pow(Math.abs(k) / W2, 1.6), n = Math.sin(k * 1.7 + T * 2.1 + i) * 0.5 + Math.sin(k * 0.63 - T * 1.3 + i * 2) * 0.5, hh = Math.round(Hh * e * (0.74 + n * 0.26)); if (hh < 2) continue; var b = Math.round(Math.sqrt(Math.max(0, 1 - k * k / (W2 * W2))) * W2 * 0.42); g.fillRect(x + k, y + b - hh - b, 2, hh + b); } }
    g.globalAlpha = 1;
    g.fillStyle = m[6]; for (i = 0; i < 12; i++) { var a = i / 12 * TAU, q = r * (0.5 + v * 0.8); P.dot(g, x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8 - Math.sin(v * 3.1) * (18 + i % 4 * 7), i % 3 ? 2 : 3); }
  }
  function under() { // 몸 아래: 돌진할 길 · 내려올 자리
    W.bosses.forEach(function (f) {
      if (f.dead) return; var g = P.q, x = ax(f.x), y = ay(f.y), u, i, r = Math.round(f.r / P.U), L;
      if (f.act === "drop") { u = 1 - f.actT / f.actM; g.fillStyle = "rgba(" + RED + ",0.8)"; P.ring(g, x, y, 62 - u * 30, 64 - u * 30, 0.5); P.shadow(x, y, Math.round(10 + u * 18)); }
      if (f.act === "ready" && f.skill === 1) {
        L = Math.round(f.far / P.U); u = 1 - f.actT / f.actM; g.save(); g.translate(x, y); g.rotate(f.ang); g.fillStyle = "rgba(255,60,60,0.24)"; g.fillRect(0, -r, L, r * 2); g.fillStyle = "rgba(255,96,70,0.38)"; g.fillRect(0, -r, L * u, r * 2); g.fillStyle = "#ff6a50"; g.fillRect(0, -r, L, 1); g.fillRect(0, r - 1, L, 1);
        for (i = 0; i < 8; i++) { var q = (i / 8 + W.t * 1.4) % 1 * L; g.fillRect(q, -3, 2, 2); g.fillRect(q + 2, -1, 2, 2); g.fillRect(q, 1, 2, 2); } if (f.wall) { g.fillStyle = "#ffe27a"; g.fillRect(L - 3, -r - 3, 3, r * 2 + 6); } g.restore(); // 노란 끝 = 결계에 부딪힘
      }
      if (f.gap > W.t) P.light("255,226,110", x, y - 30, 62, 0.35 + W.pulse * 0.3);
    });
  }
  function over(f, x, y) { if (f.gap > W.t) { P.fx("stun", P.loop("stun", W.t, 12), x, y - Math.round(f.h * 0.86 / P.U), false, 2); } } // 기절: 머리 위
  H.boss = { reset: function (w) { W = w; last = null; vx = vy = 0; }, enter: enter, step: step, slam: slam, pillar: pillar, under: under, over: over };
})();
