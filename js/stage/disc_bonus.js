/**
 * 보너스 원반 (disc_bonus) — 금색 · 빨강 원반을 누르고 있으면 반 박자마다 한 칸씩, 이펙트를 터뜨리며 네온 먹물로 그림을 그린다
 * 그림: 데리고 다니는 강시 펫마다 정한 그림 (pet_bonus.js) · 펫이 없으면 별 ★ · 초승달 · 큰 원 · ∞ 중 아무거나, 8칸 (= 4박자) → 다 그리면 그림이 번쩍 · 크게 터짐
 * 손을 떼면 거기서 끝 (그린 만큼만 점수)
 * 쓰기: var bn = GangsiDiscBonus.create(fx);
 *   bn.start(rc, cx, cy, size)  rc(원반)를 그리기 모드로 (누르고 있는 중) — rc.x, rc.y 를 bn 이 움직임
 *   bn.step(rc, strong)         반 박자마다 (strong = 정박) → 다음 점으로 휙 + 터짐 · 나갔으면 true
 *   bn.release(rc)              손 뗌
 *   bn.update(rc, dt)           매 프레임 → 끝나면 그린 비율(0~1), 아니면 -1
 *   bn.draw(ctx, dt)            남은 그림(네온 자국) 그리기 — 원반보다 먼저
 */
(function () {
  var TAU = Math.PI * 2, N = 160;
  var NAMES = { star: "별", moon: "달", circle: "보름", inf: "무한", heart: "하트", sun: "해", bolt: "번개", cat: "고양이", fish: "생선", bell: "방울" };
  var RANDOM = ["star", "moon", "circle", "inf"]; // 곡에 정해 둔 그림이 없을 때 고르는 것 (예전 그대로)

  var BELL = [[0.039, 0.999], [0.115, 0.972], [0.172, 0.928], [0.21, 0.878], [0.226, 0.844], [0.238, 0.797], [0.261, 0.785], [0.276, 0.76], [0.269, 0.733], [0.238, 0.709], [0.222, 0.659], [0.192, 0.609], [0.15, 0.567], [0.099, 0.536], [0.099, 0.487], [0.176, 0.472], [0.273, 0.444], [0.429, 0.373], [0.572, 0.277], [0.702, 0.156], [0.809, 0.014], [0.882, -0.135], [0.919, -0.276], [0.926, -0.348], [0.923, -0.414], [0.896, -0.536], [0.862, -0.613], [0.829, -0.666], [0.781, -0.727], [0.729, -0.777], [0.604, -0.863], [0.452, -0.93], [0.26, -0.978], [0.076, -0.999], [-0.138, -0.995], [-0.318, -0.968], [-0.47, -0.924], [-0.608, -0.862], [-0.72, -0.786], [-0.819, -0.683], [-0.881, -0.578], [-0.919, -0.455], [-0.927, -0.378], [-0.926, -0.321], [-0.915, -0.242], [-0.897, -0.175], [-0.838, -0.032], [-0.751, 0.1], [-0.654, 0.208], [-0.537, 0.306], [-0.417, 0.382], [-0.256, 0.451], [-0.1, 0.487], [-0.1, 0.536], [-0.156, 0.57], [-0.191, 0.605], [-0.226, 0.663], [-0.24, 0.708], [-0.272, 0.736], [-0.277, 0.762], [-0.26, 0.788], [-0.241, 0.797], [-0.226, 0.85], [-0.198, 0.9], [-0.146, 0.953], [-0.095, 0.982], [-0.05, 0.997], [0.024, 0.992]]; // 방울 목걸이 외곽선 (사용자가 준 선 그림을 따라 뜬 점 · 방울 아래에서 시작)
  var CAT = [[-0.715, 0.865], [-0.644, 0.912], [-0.561, 0.952], [-0.474, 0.979], [-0.365, 0.996], [0.252, 0.999], [0.29, 0.989], [0.306, 0.976], [0.314, 0.959], [0.428, 0.959], [0.454, 0.98], [0.488, 0.994], [0.595, 0.999], [0.629, 0.992], [0.653, 0.973], [0.663, 0.953], [0.664, 0.931], [0.647, 0.891], [0.618, 0.865], [0.557, 0.846], [0.544, 0.829], [0.538, 0.808], [0.52, 0.596], [0.522, 0.486], [0.53, 0.406], [0.55, 0.341], [0.651, 0.146], [0.684, 0.04], [0.689, -0.054], [0.658, -0.235], [0.658, -0.301], [0.664, -0.325], [0.677, -0.348], [0.702, -0.366], [0.787, -0.378], [0.835, -0.399], [0.896, -0.471], [0.921, -0.537], [0.91, -0.567], [0.853, -0.62], [0.829, -0.691], [0.809, -0.726], [0.767, -0.769], [0.721, -0.8], [0.721, -0.85], [0.732, -0.918], [0.73, -0.949], [0.722, -0.965], [0.708, -0.969], [0.692, -0.962], [0.623, -0.904], [0.572, -0.904], [0.553, -0.956], [0.529, -0.993], [0.512, -1], [0.482, -0.982], [0.421, -0.898], [0.375, -0.787], [0.323, -0.735], [0.283, -0.67], [0.255, -0.595], [0.227, -0.445], [0.211, -0.409], [0.184, -0.372], [0.111, -0.29], [0.073, -0.26], [-0.138, -0.181], [-0.238, -0.125], [-0.321, -0.056], [-0.392, 0.025], [-0.442, 0.102], [-0.485, 0.187], [-0.519, 0.279], [-0.538, 0.354], [-0.561, 0.514], [-0.56, 0.73], [-0.61, 0.73], [-0.671, 0.675], [-0.705, 0.626], [-0.733, 0.562], [-0.747, 0.506], [-0.753, 0.385], [-0.742, 0.307], [-0.709, 0.208], [-0.548, -0.095], [-0.507, -0.201], [-0.492, -0.27], [-0.486, -0.335], [-0.496, -0.421], [-0.52, -0.495], [-0.554, -0.555], [-0.603, -0.612], [-0.657, -0.651], [-0.719, -0.68], [-0.784, -0.692], [-0.848, -0.682], [-0.887, -0.654], [-0.905, -0.613], [-0.904, -0.595], [-0.89, -0.565], [-0.852, -0.537], [-0.761, -0.519], [-0.713, -0.493], [-0.674, -0.444], [-0.653, -0.373], [-0.653, -0.29], [-0.673, -0.208], [-0.709, -0.125], [-0.819, 0.066], [-0.866, 0.162], [-0.907, 0.287], [-0.922, 0.404], [-0.911, 0.538], [-0.873, 0.66], [-0.807, 0.771]];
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
    } else if (name === "heart") {
      for (i = 0; i <= 80; i++) { a = i / 80 * TAU; var sx = Math.sin(a); p.push([16 * sx * sx * sx / 17, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17 - 0.1]); }
    } else if (name === "sun") { // 햇살: 뾰족뾰족 한 바퀴
      for (i = 0; i <= 24; i++) { a = -Math.PI / 2 + i / 24 * TAU; var r = i % 2 ? 0.68 : 1; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    } else if (name === "cat") { // 앉은 고양이 옆모습 외곽선 (사용자가 준 선 그림을 따라 뜬 점 · 꼬리 아래에서 시작해 한 바퀴)
      p = CAT.slice(); p.push(CAT[0]);
    } else if (name === "fish") { // 생선 외곽선: 입(왼쪽) → 등 · 등지느러미 → 꼬리(갈라진) → 배 · 배지느러미 → 입
      var fy = function (t) { return 0.1 * t + 0.42 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8) * (1 - 0.15 * t); };
      for (i = 0; i <= 40; i++) {
        a = i / 40; var u = (a - 0.28) / 0.34, fin = u > 0 && u < 1 ? 0.24 * (u < 0.3 ? Math.sqrt(u / 0.3) : Math.pow((1 - u) / 0.7, 1.4)) : 0; // 등지느러미
        p.push([-0.92 + 1.4 * a, -fy(a) - fin]);
      }
      p.push([0.8, -0.42], [0.92, -0.46], [0.74, 0], [0.92, 0.46], [0.8, 0.42]);
      for (i = 40; i >= 0; i--) {
        a = i / 40; var w2 = (a - 0.44) / 0.2, bf = w2 > 0 && w2 < 1 ? 0.12 * (w2 < 0.3 ? Math.sqrt(w2 / 0.3) : Math.pow((1 - w2) / 0.7, 1.4)) : 0; // 배지느러미
        p.push([-0.92 + 1.4 * a, fy(a) + bf]);
      }
    } else if (name === "bell") {
      p = BELL.slice(); p.push(BELL[0]);
    } else if (name === "bolt") { // 번개
      p = [[0.25, -1], [-0.5, 0.12], [0.02, 0.12], [-0.25, 1], [0.55, -0.18], [0.04, -0.18], [0.25, -1]];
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

    // want = { shape: 그림 이름, who: 펫 이름 } — 데리고 다니는 펫의 그림 (없으면 예전처럼 별 · 달 · 보름 · ∞ 중 아무거나)
    function start(rc, cx, cy, size, want) {
      want = want || {};
      var name = SHAPES[want.shape] ? want.shape : RANDOM[Math.floor(Math.random() * RANDOM.length)];
      rc.st = "draw"; rc.t = 0; rc.spin = 20;
      rc.bn = { name: name, label: (want.who && SHAPES[want.shape] ? want.who + "의 " : "") + NAMES[name], pts: SHAPES[name], cx: cx, cy: cy, size: size, x0: rc.x, y0: rc.y, trail: [],
        hold: true, step: 0, from: 0, to: 0, mt: 1, md: 0.12, done: false };
    }

    function step(rc, strong) {
      var b = rc.bn;
      if (!b || !b.hold || rc.t < FLY || b.step >= STEPS || b.mt < 1) return false;
      b.from = b.to; b.step++; b.to = b.step / STEPS * N; b.mt = 0; b.strong = strong;
      rc.spin = Math.max(rc.spin, strong ? 34 : 24);
      return true; // 한 칸 나감 (효과음용)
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
          fx.pang(rc.x, rc.y, b.size * (b.strong ? 0.2 : 0.15), rc.col.c, b.strong);
          if (b.onPang) b.onPang(b.strong);
          fx.node(rc.x, rc.y, b.size * (b.strong ? 0.22 : 0.15), rc.col.c);
          b.nodes = b.nodes || []; b.nodes.push([rc.x, rc.y, 0, b.strong]); // 마디: 빛나는 점이 남음
          if (b.step >= STEPS) b.done = true;
        }
      } else if (!b.trail.length) { p = at(b, 0); rc.x = p[0]; rc.y = p[1]; b.trail.push(p); }
      if (b.done || (!b.hold && b.mt >= 1)) {
        marks.push({ pts: b.trail, nodes: b.nodes || [], c: rc.col.c, t: 0, max: b.done ? 2.6 : 1.6, w: Math.max(3, b.size * 0.04), full: b.done });
        return b.step / STEPS;
      }
      return -1;
    }

    var clock = 0;
    function path(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); }
    // 네온 먹물 선: 넓은 겉빛 → 번지는 빛 → 색 심지 → 흰 심지 → 위로 흐르는 빛 조각
    function stroke(ctx, pts, c, a, w) {
      if (pts.length < 2) return;
      path(ctx, pts);
      ctx.strokeStyle = "rgba(" + c + "," + (0.12 * a).toFixed(3) + ")"; ctx.lineWidth = w * 7; ctx.stroke();
      ctx.strokeStyle = "rgba(" + c + "," + (0.22 * a).toFixed(3) + ")"; ctx.lineWidth = w * 4.6; ctx.stroke();
      ctx.strokeStyle = "rgba(" + c + "," + (0.45 * a).toFixed(3) + ")"; ctx.lineWidth = w * 2.8; ctx.stroke();
      ctx.strokeStyle = "rgba(" + c + "," + Math.min(1, a).toFixed(3) + ")"; ctx.lineWidth = w * 1.6; ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255," + Math.min(1, 0.95 * a).toFixed(3) + ")"; ctx.lineWidth = w * 0.6; ctx.stroke();
      ctx.setLineDash([w * 1.5, w * 7]); ctx.lineDashOffset = -clock * w * 40; // 흐르는 기운
      ctx.strokeStyle = "rgba(255,255,240," + Math.min(1, a).toFixed(3) + ")"; ctx.lineWidth = w * 1.3; ctx.stroke();
      ctx.setLineDash([]);
    }
    function nodes(ctx, list, c, a, w, dt) { // 마디: 맥박 뛰는 점 + 고리
      list.forEach(function (n) {
        n[2] += dt;
        var pul = 0.5 + 0.5 * Math.sin(n[2] * 9), r = w * (n[3] ? 2.2 : 1.6) * (1 + 0.25 * pul);
        var g = ctx.createRadialGradient(n[0], n[1], 0, n[0], n[1], r * 2.4);
        g.addColorStop(0, "rgba(255,255,255," + Math.min(1, a).toFixed(3) + ")");
        g.addColorStop(0.35, "rgba(" + c + "," + (0.8 * a).toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + c + ",0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n[0], n[1], r * 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(" + c + "," + (0.7 * a * (1 - pul * 0.5)).toFixed(3) + ")"; ctx.lineWidth = w * 0.5;
        ctx.beginPath(); ctx.arc(n[0], n[1], r * (1.6 + pul * 0.8), 0, Math.PI * 2); ctx.stroke();
      });
    }
    function comet(ctx, pts, c, w) { // 머리 뒤 혜성 꼬리 (최근 점일수록 굵고 밝게)
      var n = Math.min(24, pts.length);
      for (var i = 1; i < n; i++) {
        var p0 = pts[pts.length - i - 1], p1 = pts[pts.length - i], k = 1 - i / n;
        ctx.strokeStyle = "rgba(255,255,255," + (0.8 * k).toFixed(3) + ")"; ctx.lineWidth = w * (1 + 3 * k);
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      }
      var h = pts[pts.length - 1], g = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], w * 9);
      g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(0.3, "rgba(" + c + ",0.6)"); g.addColorStop(1, "rgba(" + c + ",0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h[0], h[1], w * 9, 0, Math.PI * 2); ctx.fill();
    }
    function sprinkle(pts, c, rate, dt) { // 선을 따라 불씨
      var n = rate * dt;
      while (n > 0) { if (Math.random() < n) { var p = pts[Math.floor(Math.random() * pts.length)]; fx.dust(p[0], p[1], c); } n -= 1; }
    }

    function draw(ctx, dt, live) {
      clock += dt;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      (live || []).forEach(function (rc) {
        if (rc.st !== "draw" || !rc.bn || rc.bn.trail.length < 2) return;
        var b = rc.bn, w = Math.max(3, b.size * 0.04);
        stroke(ctx, b.trail, rc.col.c, 1, w);
        nodes(ctx, b.nodes || [], rc.col.c, 1, w, dt);
        comet(ctx, b.trail, rc.col.c, w);
        sprinkle(b.trail, rc.col.c, 26, dt);
      });
      for (var i = marks.length - 1; i >= 0; i--) {
        var m = marks[i];
        m.t += dt;
        if (m.t > m.max) { marks.splice(i, 1); continue; }
        var u = m.t / m.max, fl = m.full ? 0.12 : 0.08;
        var a = u < fl ? 1 + u / fl * 0.8 : 1.8 * Math.pow(1 - (u - fl) / (1 - fl), 1.4); // 크게 번쩍 → 천천히 사라짐
        var flick = u < 0.35 ? 0.85 + 0.15 * Math.sin(m.t * 60) : 1;                      // 처음엔 전기처럼 파르르
        stroke(ctx, m.pts, m.c, Math.min(1.4, a) * flick, m.w * (1 + (u < fl ? u / fl : Math.max(0, 1 - (u - fl) * 3)) * (m.full ? 1.2 : 0.5)));
        nodes(ctx, m.nodes, m.c, Math.min(1, a), m.w, dt);
        if (m.pts.length) sprinkle(m.pts, m.c, (m.full ? 40 : 18) * (1 - u), dt);
      }
      ctx.restore();
    }

    return { start: start, step: step, release: release, update: update, draw: draw, STEPS: STEPS, marks: function () { return marks.map(function (m) { return +m.t.toFixed(2); }); } };
  }

  window.GangsiDiscBonus = { create: create, shapes: SHAPES };
})();
