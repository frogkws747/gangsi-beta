/**
 * 보너스 원반 (disc_bonus) — 금색 · 빨강 원반을 누르고 있으면 반 박자마다 한 칸씩, 이펙트를 터뜨리며 네온 먹물로 그림을 그린다
 * 그림: 별 ★ · 초승달 · 큰 원 · ∞ 중 아무거나, 8칸 (= 4박자) → 다 그리면 그림이 번쩍 · 크게 터짐
 * 손을 떼면 거기서 끝 (그린 만큼만 점수)
 * 쓰기: var bn = GangsiDiscBonus.create(fx);
 *   bn.start(rc, cx, cy, size)  rc(원반)를 그리기 모드로 (누르고 있는 중) — rc.x, rc.y 를 bn 이 움직임
 *   bn.step(rc, strong)         반 박자마다 (strong = 정박) → 다음 점으로 휙 + 터짐
 *   bn.release(rc)              손 뗌
 *   bn.update(rc, dt)           매 프레임 → 끝나면 그린 비율(0~1), 아니면 -1
 *   bn.draw(ctx, dt)            남은 그림(네온 자국) 그리기 — 원반보다 먼저
 */
(function () {
  var TAU = Math.PI * 2, N = 160;
  var NAMES = { star: "별", moon: "달", circle: "보름", inf: "무한" };

  // 모양마다 (-1~1) 점 목록 → 길이에 따라 고르게 다시 찍음
  function raw(name) {
    var p = [], i, a;
    if (name === "star") {
      for (i = 0; i <= 5; i++) { a = -Math.PI / 2 + (i * 2 % 5) * TAU / 5; p.push([Math.cos(a), Math.sin(a)]); }
    } else if (name === "moon") {
      for (i = 0; i <= 40; i++) { a = Math.PI * 0.35 + i / 40 * Math.PI * 1.3; p.push([Math.cos(a), Math.sin(a)]); }      // 바깥 호
      for (i = 0; i <= 40; i++) { a = Math.PI * 1.65 - i / 40 * Math.PI * 1.3; p.push([0.45 + Math.cos(a) * 0.82, Math.sin(a) * 0.82 * 0.98]); } // 안쪽 호
      p.push(p[0]);
    } else if (name === "circle") {
      for (i = 0; i <= 60; i++) { a = -Math.PI / 2 + i / 60 * TAU * 1.08; p.push([Math.cos(a), Math.sin(a)]); }
    } else { // ∞
      for (i = 0; i <= 80; i++) { a = i / 80 * TAU; var d = 1 + Math.sin(a) * Math.sin(a); p.push([Math.cos(a) / d * 1.1, Math.sin(a) * Math.cos(a) / d * 1.4]); }
    }
    return p;
  }
  function even(p) {
    var L = [0], i;
    for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    var out = [], j = 0, tot = L[L.length - 1];
    for (i = 0; i <= N; i++) {
      var d = i / N * tot;
      while (j < L.length - 2 && L[j + 1] < d) j++;
      var f = (d - L[j]) / Math.max(1e-6, L[j + 1] - L[j]);
      out.push([p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1] + (p[j + 1][1] - p[j][1]) * f]);
    }
    return out;
  }
  var SHAPES = {};
  Object.keys(NAMES).forEach(function (k) { SHAPES[k] = even(raw(k)); });

  function create(fx) {
    var marks = []; // 다 그린 뒤 번쩍였다 사라지는 그림
    var FLY = 0.18, STEPS = 8;

    function at(b, idx) { // 그림 위 idx(0~N, 소수 가능) 자리
      var i = Math.min(N - 1, Math.floor(idx)), f = idx - i, P = b.pts;
      return [b.cx + (P[i][0] + (P[i + 1][0] - P[i][0]) * f) * b.size, b.cy + (P[i][1] + (P[i + 1][1] - P[i][1]) * f) * b.size];
    }

    function start(rc, cx, cy, size) {
      var keys = Object.keys(SHAPES), name = keys[Math.floor(Math.random() * keys.length)];
      rc.st = "draw"; rc.t = 0; rc.spin = 20;
      rc.bn = { name: name, label: NAMES[name], pts: SHAPES[name], cx: cx, cy: cy, size: size, x0: rc.x, y0: rc.y, trail: [],
        hold: true, step: 0, from: 0, to: 0, mt: 1, md: 0.12, done: false };
    }

    function step(rc, strong) {
      var b = rc.bn;
      if (!b || !b.hold || rc.t < FLY || b.step >= STEPS || b.mt < 1) return;
      b.from = b.to; b.step++; b.to = b.step / STEPS * N; b.mt = 0; b.strong = strong;
      rc.spin = Math.max(rc.spin, strong ? 34 : 24);
    }
    function release(rc) { if (rc.bn) rc.bn.hold = false; }

    function update(rc, dt) {
      var b = rc.bn, p;
      if (rc.t < FLY) { // 그림 첫 점으로 휙
        var f = rc.t / FLY, e = f * f * (3 - 2 * f); p = at(b, 0);
        rc.x = b.x0 + (p[0] - b.x0) * e; rc.y = b.y0 + (p[1] - b.y0) * e;
        return -1;
      }
      if (b.mt < 1) { // 한 칸 휙 (빠르게 출발 → 부드럽게 도착)
        b.mt = Math.min(1, b.mt + dt / b.md);
        var e2 = 1 - Math.pow(1 - b.mt, 3), idx = b.from + (b.to - b.from) * e2;
        p = at(b, idx); rc.x = p[0]; rc.y = p[1];
        for (var k = Math.floor(b.last || 0) + 1; k < idx; k++) b.trail.push(at(b, k)); // 지나간 곡선을 따라 자국
        b.trail.push([rc.x, rc.y]); b.last = idx;
        if (b.mt >= 1) { // 도착: 터짐 (정박은 크게)
          fx.hit(rc.x, rc.y, b.size * (b.strong ? 0.2 : 0.12), rc.col.c);
          if (b.step >= STEPS) b.done = true;
        }
      } else if (!b.trail.length) { p = at(b, 0); rc.x = p[0]; rc.y = p[1]; b.trail.push(p); }
      if (b.done || (!b.hold && b.mt >= 1)) {
        marks.push({ pts: b.trail, c: rc.col.c, t: 0, max: 0.9 });
        return b.step / STEPS;
      }
      return -1;
    }

    // 네온 먹물 자국: 겉빛(넓게, 흐리게) + 속빛(가늘게, 밝게)
    function stroke(ctx, pts, c, a, w) {
      if (pts.length < 2) return;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.strokeStyle = "rgba(" + c + "," + (0.28 * a).toFixed(3) + ")"; ctx.lineWidth = w * 3.2; ctx.stroke();
      ctx.strokeStyle = "rgba(" + c + "," + (0.75 * a).toFixed(3) + ")"; ctx.lineWidth = w * 1.4; ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255," + (0.9 * a).toFixed(3) + ")"; ctx.lineWidth = w * 0.45; ctx.stroke();
    }

    function draw(ctx, dt, live) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      (live || []).forEach(function (rc) { if (rc.st === "draw" && rc.bn) stroke(ctx, rc.bn.trail, rc.col.c, 1, Math.max(3, rc.bn.size * 0.035)); });
      for (var i = marks.length - 1; i >= 0; i--) {
        var m = marks[i];
        m.t += dt;
        if (m.t > m.max) { marks.splice(i, 1); continue; }
        var u = m.t / m.max, a = u < 0.15 ? 1 + u / 0.15 * 0.6 : 1.6 * (1 - (u - 0.15) / 0.85); // 번쩍 → 사라짐
        stroke(ctx, m.pts, m.c, Math.min(1, a), 4 + (u < 0.15 ? u / 0.15 * 3 : 3 * (1 - u)));
        // 그림 위에서 반짝이 몇 개
        if (Math.random() < dt * 8 && m.pts.length) { var p = m.pts[Math.floor(Math.random() * m.pts.length)]; fx.appear(p[0], p[1], 6); }
      }
      ctx.restore();
    }

    return { start: start, step: step, release: release, update: update, draw: draw, STEPS: STEPS };
  }

  window.GangsiDiscBonus = { create: create, shapes: SHAPES };
})();
