/**
 * 이단의 기공 자세 (hunt_pxki) — 공격할 때 겨눈 쪽을 보고 한 손씩 번갈아 내밀며 쏨. 다리는 그동안에도 계속 걸음
 * - H.world.ki(빛깔, 겨눈 적들, 두 손) 이 W.ki 를 남기면 여기서 그림 (보이는 것만. 피해와 범위는 hunt_world.js · hunt_multi.js 그대로)
 * - 그림: 윗몸 t_방향_손(a 왼손 · b 오른손 · c 두 손) + 다리 l_방향번호 (assets/pixel/idan_ki.webp)
 */
(function () {
  var H = window.GangsiHunt, P = H.px, HOLD = 0.32, HOLD2 = 0.5, KI = "70,175,255", GATHER = 0.08, TAU = Math.PI * 2;
  // 손바닥 자리 [앞으로, 위로] : 발 가운데에서 몇 칸 (옆은 앞쪽, 앞뒤는 손마다 좌우)
  var HAND = { side: { a: [[20, 29]], b: [[23, 30]], c: [[17, 29], [21, 32]] }, down: { a: [[-7, 20]], b: [[8, 20]], c: [[-6, 20], [7, 20]] }, up: { a: [[-11, 52]], b: [[12, 52]], c: [[-11, 52], [12, 52]] } };
  function ax(x) { return Math.round(x / P.U) + P.ox; }
  function ay(y) { return Math.round(y / P.U) + P.oy; }
  function part(n, x, y, flip) { // 가운데가 x, 기준 줄이 y
    var r = window.GangsiPxData.chars.idan_ki[n], q = P.q; q.save(); q.translate(x, y); if (flip) q.scale(-1, 1); q.drawImage(P.img("idan_ki"), r[0], r[1], r[2], r[3], -r[4], -r[5], r[2], r[3]); q.restore();
  }
  function view(k) { var c = Math.cos(k.a), s = Math.sin(k.a); return Math.abs(s) > Math.abs(c) * 1.15 ? (s < 0 ? "up" : "down") : "side"; }
  function on(W) { var k = W.ki; return !!k && !W.over && (W.chain || W.fin || W.t - k.t < (k.h > 1 ? HOLD2 : HOLD)); }
  // 내미는 순간 몸이 확 나갔다가 돌아옴
  function push(W, k) { var e = W.t - k.t, p = e < 0.05 ? 1 : Math.max(0, 1 - (e - 0.05) / 0.16); return p * p * (k.h > 1 ? 5 : 3); }
  function palms(W, k, x, y) {
    var d = view(k), s = Math.cos(k.a) < 0 ? -1 : 1, p = push(W, k), dx = Math.round(Math.cos(k.a) * p), dy = Math.round(Math.sin(k.a) * p * 0.7);
    return HAND[d]["abc"[k.h]].map(function (v) { return [x + (d === "side" ? v[0] * s : v[0]) + dx, y - v[1] + dy]; });
  }
  // 손 앞의 파란 기: 둘레에서 빨려 들어와 뭉침(짧게) → 앞으로 팡. 누르는 동안은 손에서 계속 모임
  function spin(g, m, x, y, R, u, n, s0) { // u 0→1 : 바깥에서 안으로 휘돌며 모이는 기 가닥
    for (var i = 0; i < n; i++) for (var j = 0; j < 5; j++) {
      var v = Math.max(0, Math.min(1, u - j * 0.07)), t = i / n * TAU + s0 + v * 2.2, r = R * (1 - v) * (0.75 + 0.25 * ((i * 7) % 4) / 3) + 1; g.fillStyle = m[[6, 5, 4, 3, 2][j]]; P.dot(g, x + Math.cos(t) * r - (j < 2 ? 1 : 0), y + Math.sin(t) * r - (j < 2 ? 1 : 0), j < 2 ? 2 : 1);
    }
  }
  function ball(g, m, x, y, r) { if (r < 1) return; g.fillStyle = m[2]; P.ring(g, x, y, 0, r + 1, 1); g.fillStyle = m[3]; P.ring(g, x, y, 0, r, 1); g.fillStyle = m[5]; P.ring(g, x, y, 0, r * 0.74, 1); g.fillStyle = "#fff"; P.ring(g, x, y, 0, r * 0.46, 1); }
  function glow(W, k, L) {
    var g = P.q, e = W.t - k.t, big = k.h > 1, m = P.ramp(KI), c = Math.cos(k.a), s = Math.sin(k.a), S = big ? 1.5 : 1, G = big ? 0.13 : GATHER, u = e / G, v = (e - G) / (big ? 0.3 : 0.2), hold = W.chain || W.fin;
    L.forEach(function (h, n) {
      var x = Math.round(h[0] + c * 5), y = Math.round(h[1] + s * 5), i, l, a, q;
      if (u < 1) { P.light(KI, x, y, Math.round(20 * S + 10 * u), 0.5 + 0.4 * u); spin(g, m, x, y, 24 * S, u, big ? 11 : 8, k.t * 9 + n); ball(g, m, x, y, Math.round((3 + 5 * u) * S)); return; }
      if (hold) { q = W.t * 3.2 % 1; P.light(KI, x, y, 27, 0.7); spin(g, m, x, y, 19, q, 6, Math.floor(W.t * 3.2) * 1.3 + n); ball(g, m, x, y, 5 + (Math.floor(W.t * 18) & 1)); }
      if (v >= 1) return; q = 1 - v; P.light(KI, x, y, Math.round((26 + 16 * v) * S), 0.85 * q);
      g.globalAlpha = v > 0.7 ? 0.5 : 1; P.art.wave(x + Math.round(c * 9 * v), y + Math.round(s * 9 * v), 27 * S, Math.min(0.99, 0.15 + v * 0.85), KI, 1); ball(g, m, x, y, Math.round(8 * S * q * q));
      for (i = -3; i <= 3; i++) { a = i * 0.27; l = (6 + (24 - Math.abs(i) * 3) * (1 - q * q)) * S; var X = c * Math.cos(a) - s * Math.sin(a), Y = s * Math.cos(a) + c * Math.sin(a), z = 9 * S * q; g.fillStyle = m[v < 0.4 ? 6 : v < 0.7 ? 5 : 3]; P.line(g, x + X * l, y + Y * l, x + X * (l + z), y + Y * (l + z), i % 2 ? 1 : 2); }
      g.globalAlpha = 1;
    });
  }
  P.ki = {
    gather: GATHER, // 이만큼은 부적이 손안에 있음 (안 그림. 판정은 누른 순간 그대로)
    on: on,
    me: function (W, x, y) {
      var k = W.ki, d = view(k), left = d === "side" && Math.cos(k.a) < 0, p = push(W, k), dx = Math.round(Math.cos(k.a) * p), dy = Math.round(Math.sin(k.a) * p * 0.7), a = P.q.globalAlpha, i, back, leg;
      back = d === "side" ? W.face === (left ? "right" : "left") : W.face === (d === "up" ? "down" : "up"); // 겨눈 쪽과 반대로 걸으면 뒷걸음
      if (d === "side") { i = Math.floor(W.walk * 20) % 17; leg = "l_side" + (W.moving ? (back ? 16 - i : i) : 0); } else { i = Math.floor(W.walk * 9.4) % 8; leg = "l_" + d + (W.moving ? (back ? 7 - i : i) : ""); }
      if (d === "up") { P.q.globalAlpha = 1; glow(W, k, palms(W, k, x, y)); P.q.globalAlpha = a; }
      var r = window.GangsiPxData.chars.idan_ki[leg]; part(leg, x, y - r[3], left); part("t_" + d + "_" + "abc"[k.h], x + dx, y - r[3] + 1 + dy, left);
      if (d !== "up") { P.q.globalAlpha = 1; glow(W, k, palms(W, k, x, y)); }
    },
    // 누르기: 손바닥에서 지금 맞는 적까지 뻗는 기 줄기
    beam: function (W) {
      var k = W.ki, u = k ? (W.t - k.t) / 0.15 : 1; if (!k || !k.to.length || u >= 1 || W.over) return;
      var g = P.q, m = P.ramp(k.c), L = palms(W, k, ax(W.x), ay(W.y) - Math.round(W.z)), big = k.h > 1 ? 1.5 : 1;
      k.to.forEach(function (f, j) {
        var h = L[j % L.length], x = ax(f.x), y = ay(f.y - f.h * 0.45) - Math.round(f.hz || 0), a = Math.min(1, u * 2.6), b = Math.max(0, u * 1.5 - 0.5), X0 = h[0] + (x - h[0]) * b, Y0 = h[1] + (y - h[1]) * b, X1 = h[0] + (x - h[0]) * a, Y1 = h[1] + (y - h[1]) * a, w = Math.round((j ? 3 : 5) * big);
        [[w + 2, 2], [w, 4], [Math.max(1, w - 2), 6]].forEach(function (l) { g.fillStyle = m[l[1]]; P.line(g, X0, Y0, X1, Y1, l[0]); });
        g.fillStyle = m[5]; P.ring(g, Math.round(X1), Math.round(Y1), 0, w, 1); g.fillStyle = "#fff"; P.ring(g, Math.round(X1), Math.round(Y1), 0, w * 0.6, 1);
      });
    }
  };
})();
