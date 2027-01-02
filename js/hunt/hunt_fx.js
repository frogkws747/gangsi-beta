/**
 * 명상수련 타격감 (hunt_fx) — 맞는 순간을 크게 느끼게 하는 것만 모음
 * - stop(초)      멈칫: 세상이 아주 잠깐 멈춤 (음악 · 박자 판정은 안 멈춤). 큰 한 방에만, 0.7초에 한 번까지. 자주 멈추면 버벅이는 것처럼 보임
 *                 여러 기술이 겹쳐도 멈춘 시간은 모두 합쳐 6% 안쪽 (FILL). 넘치면 작은 멈칫부터 건너뜀
 *                 보통 부적은 세상 대신 "맞은 적만" 그 자리에 굳었다 튕겨 나감 (hunt_world.js 의 f.stop)
 * - slow(초, 배)  느린 장면 (본체를 쓰러뜨릴 때)
 * - kick(x, y, n) 화면이 때린 쪽으로 밀렸다 돌아옴 · punch(n) 화면이 훅 당겨짐 · shake(n)
 * - frame(종류)   프레임 임팩트: "heavy" = 한순간 흑백 반전 + 집중선 · "line" = 집중선만 · "red" = 이단이 맞음
 *     번쩍임은 눈에 무리가 없게 1초에 2번을 넘지 않음. 기기에서 "동작 줄이기"를 켰으면 번쩍임 · 흔들림 없음
 * - burst(x, y, 색, 세기, 각도) 맞은 자리: 하얀 가시별 → 색 가시별 → 고리 + 때린 쪽으로 튀는 불꽃 줄기
 */
(function () {
  var H = window.GangsiHunt, TAU = Math.PI * 2, T = 0, stopT = 0, lastStop = -9, slowT = 0, slowK = 1, kx = 0, ky = 0, zoom = 0, shk = 0, fr = null, lastHeavy = -9, B = [], P = [], POT = 0.36, FILL = 0.06, pot = POT;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  function rnd(a, b) { return a + Math.random() * (b - a); }

  H.fx = {
    reset: function () { T = stopT = slowT = kx = ky = zoom = shk = 0; pot = POT; lastStop = lastHeavy = -9; fr = null; B = []; P = []; },
    // 진짜 시간을 받아 세상이 흐를 시간을 돌려줌
    time: function (dt) {
      T += dt; pot = Math.min(POT, pot + dt * FILL); var w = dt;
      if (stopT > 0) { stopT -= dt; w = stopT > 0 ? 0 : -stopT; }
      else if (slowT > 0) { slowT -= dt; w = dt * slowK; }
      var d = Math.exp(-dt * 13); kx *= d; ky *= d; zoom *= Math.exp(-dt * 11); shk *= Math.exp(-dt * 9);
      if (fr && (fr.t += dt) > fr.max) fr = null;
      var q = stopT > 0 ? dt * 0.3 : dt; // 멈칫하는 동안 불꽃은 가장 큰 모습으로 머묾
      B = B.filter(function (b) { return (b.t += q) < b.max; });
      P = P.filter(function (p) { p.x += p.vx * q; p.y += p.vy * q; var f = Math.exp(-q * 7); p.vx *= f; p.vy *= f; return (p.t += q) < p.max; });
      return w;
    },
    stop: function (s) { var small = s < 0.1; if (small && T - lastStop < 0.7 || pot < (small ? s + 0.12 : s < 0.14 ? s : 0)) return; pot = Math.max(-0.1, pot - s); lastStop = T; stopT = Math.max(stopT, s); },
    slow: function (s, k) { slowT = s; slowK = k; },
    kick: function (x, y, n) { if (calm) return; var m = Math.hypot(x, y) || 1; kx = Math.max(-26, Math.min(26, kx + x / m * n)); ky = Math.max(-26, Math.min(26, ky + y / m * n)); },
    punch: function (n) { if (!calm) zoom = Math.max(zoom, n); },
    shake: function (n) { if (!calm) shk = Math.max(shk, n); },
    state: function () { return { B: B, P: P }; }, // 도트 그림(hunt_pxart.js)이 읽어 감
    cam: function () { return { x: kx + (Math.random() - 0.5) * shk, y: ky + (Math.random() - 0.5) * shk, z: 1 + zoom }; },
    frame: function (kind, c, gap) {
      if (kind === "heavy") { if (T - lastHeavy < (gap || 0.55)) kind = "line"; else lastHeavy = T; }
      if (fr && fr.kind === "heavy" && fr.t < 0.1 && kind !== "heavy") return;
      var L = [], n = kind === "line" ? 26 : 44; for (var i = 0; i < n; i++) L.push([Math.random() * TAU, rnd(0.34, 0.62), rnd(0.006, 0.03)]);
      fr = { kind: kind, c: c || "255,255,255", t: 0, max: kind === "heavy" ? 0.26 : 0.17, L: L };
    },
    burst: function (x, y, c, p, ang) {
      if (B.length > 36) B.shift();
      var S = [], n = 9, i; for (i = 0; i < n * 2; i++) S.push(i % 2 ? rnd(0.24, 0.38) : rnd(0.75, 1.25));
      B.push({ x: x, y: y, c: c, p: p, rot: Math.random() * TAU, S: S, t: 0, max: 0.3 });
      n = Math.min(12, Math.round(4 + p * 4)); if (P.length > 190) P.splice(0, n);
      for (i = 0; i < n; i++) { var a = ang == null ? Math.random() * TAU : ang + rnd(-0.75, 0.75), s = rnd(260, 620) * (0.6 + p * 0.4); P.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: i % 3 ? c : "255,255,255", w: rnd(1.6, 3.4) * (0.7 + p * 0.3), t: 0, max: rnd(0.16, 0.34) }); }
    },
    // 세상 칸 위에 (몸들보다 앞)
    world: function (g) {
      g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
      P.forEach(function (p) { var a = 1 - p.t / p.max; g.strokeStyle = "rgba(" + p.c + "," + a + ")"; g.lineWidth = p.w * a + 0.4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); g.stroke(); });
      g.globalCompositeOperation = "source-over";
      B.forEach(function (b) {
        var u = b.t / b.max, R = 30 * b.p, i, r;
        if (u < 0.5) { // 가시별: 처음엔 새하얗게, 다음 장면엔 색으로
          var w = u < 0.2, k = w ? 0.8 + u * 1.5 : 1.15; g.save(); g.translate(b.x, b.y); g.rotate(b.rot + (w ? 0 : 0.35)); g.beginPath();
          for (i = 0; i < b.S.length; i++) { r = R * b.S[i] * k * (w ? 1 : 1.15 - (u - 0.2)); g.lineTo(Math.cos(i / b.S.length * TAU) * r, Math.sin(i / b.S.length * TAU) * r); }
          g.closePath(); g.lineJoin = "round"; g.strokeStyle = "rgba(20,6,26,0.85)"; g.lineWidth = 5; g.stroke();
          g.fillStyle = w ? "#fff" : "rgb(" + b.c + ")"; g.fill();
          if (!w) { g.scale(0.5, 0.5); g.fillStyle = "#fff"; g.fill(); }
          g.restore();
        }
        g.strokeStyle = "rgba(" + b.c + "," + (1 - u) + ")"; g.lineWidth = 7 * b.p * (1 - u) + 0.5; g.beginPath(); g.arc(b.x, b.y, R * (0.5 + 1.5 * (1 - (1 - u) * (1 - u))), 0, TAU); g.stroke();
      });
      g.restore();
    },
    // 화면 전체 (표시줄 아래)
    screen: function (g, w, h) {
      if (!fr) return;
      var u = fr.t / fr.max, R = Math.hypot(w, h) * 0.62, cx = w / 2, cy = h / 2, heavy = fr.kind === "heavy", hot = heavy && fr.t < 0.05;
      g.save();
      if (hot && !calm) { g.globalCompositeOperation = "difference"; g.fillStyle = "#e6e6e6"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over"; }
      else if (heavy && !calm) { g.fillStyle = "rgba(6,2,14," + 0.6 * (1 - u) + ")"; g.fillRect(0, 0, w, h); }
      if (fr.kind === "red") { g.fillStyle = "rgba(255,30,40," + 0.3 * (1 - u) + ")"; g.fillRect(0, 0, w, h); }
      g.fillStyle = hot && !calm ? "#0a0410" : "rgba(" + (fr.kind === "red" ? "255,70,60" : fr.c) + "," + (heavy ? 0.9 : 0.42) * (1 - u) + ")"; // 집중선
      fr.L.forEach(function (l) { var a = l[0], r = R * (l[1] + u * 0.25); g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a - l[2]) * R * 1.3, cy + Math.sin(a - l[2]) * R * 1.3); g.lineTo(cx + Math.cos(a + l[2]) * R * 1.3, cy + Math.sin(a + l[2]) * R * 1.3); g.fill(); });
      g.restore();
    }
  };
  H.buzz = function (p) { var L = window.GangsiLab; if (navigator.vibrate && !(L && L.settings && L.settings.vibrate === false)) try { navigator.vibrate(p); } catch (e) {} };
})();
