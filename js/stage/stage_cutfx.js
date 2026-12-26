/**
 * 박자 컷 연출 (stage_cutfx) — 그림 배경(stage_scenery.js)에 얹는 박진감 있는 장면 바꾸기. 모두 곡 시간으로만 계산(되감아도 같음)
 * - slash (장면 표에 cut: "slash"): 새 그림이 사선으로 잘려 3/4 박 전부터 위 · 아래에서 미끄러져 와, 장면 첫 박에 쾅 맞붙어 한 장이 됨
 * - quad  (scenery.quads: [{ from: 초, step: 박 }]): 네 칸에 다른 그림이 한 장씩 탕탕탕탕 → 가운데에 다섯째 그림이 쾅
 *         → 그 그림이 커지며 화면 전체가 됨. 모두 step × 8박 (0.5 = 한 마디, 1 = 두 마디). 끝나는 순간의 장면 그림이 가운데에 옴
 * - 타격감: 큰 쾅마다 멈칫(0.07초) + 진한 흑백 한 컷 + 집중선 · 불꽃 · 충격파 + 소리(disc_sfx.js cut). 위쪽 그림에만 걸리고 원반 박자는 그대로
 * - 그림마다 얼굴 자리 face: [가로, 세로] 를 적어 두면 네 칸 · 가운데 칸에서 얼굴이 가려지지 않게 놓음
 * stage_scenery.js 전에 불러온다.
 */
(function () {
  var L = window.GangsiLab, S = L.stage;
  var STOP = 0.07, NEG = 0.05; // 멈칫 · 진한 흑백 한 컷 시간(초)
  function clamp(k) { return Math.max(0, Math.min(1, k)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function out(k) { return 1 - Math.pow(1 - clamp(k), 3); }

  // cover(그림, 장면, t, x0, w, h, zoom) → 화면을 채울 자리 [x, y, 너비, 높이] (stage_scenery 와 같은 계산)
  S.cutFx = function (SC, scenes, beat, cover) {
    var slashes = scenes.filter(function (s) { return s.cut === "slash"; });
    var quads = (SC.quads || []).map(function (q) { var st = (q.step || 0.5) * beat; return { from: q.from, st: st, to: q.from + st * 8 }; });
    if (!slashes.length && !quads.length) return null;
    var SL = beat * 0.75; // 사선 조각이 날아오는 시간
    // 서로 다른 그림 한 장씩 (장면 순서대로)
    var pics = [];
    scenes.forEach(function (s) { if (s.pic && !pics.some(function (p) { return p.pic.src === s.pic.src; })) pics.push(s); });
    quads.forEach(function (q, n) {
      scenes.forEach(function (s) { if (q.to >= s.from - 0.01) q.main = s; });
      var rest = pics.filter(function (p) { return p.pic.src !== q.main.pic.src; });
      q.four = [0, 1, 2, 3].map(function (i) { return rest[(i + n) % rest.length]; }); // 나올 때마다 자리가 바뀜
    });
    // 쾅 하는 순간들: [초, 세기, 번쩍]
    var hits = slashes.map(function (s) { return [s.from, 1, 0.8]; });
    quads.forEach(function (q) {
      for (var i = 0; i < 4; i++) hits.push([q.from + i * q.st, 0.25, 0]);
      hits.push([q.from + 4 * q.st, 0.5, 0]); hits.push([q.to, 1, 0.8]);
    });

    var big = hits.filter(function (q) { return q[2]; }), pops = quads.map(function (q) { return q.from + 4 * q.st; });
    // 소리 순서표 [초, 종류, 칸 번호 또는 길이]
    var snd = [];
    slashes.forEach(function (s) { snd.push([s.from - SL, "rise", SL], [s.from, "slam", 0]); });
    quads.forEach(function (q) {
      for (var i = 0; i < 4; i++) snd.push([q.from + i * q.st, "tang", i]);
      snd.push([q.from + 4 * q.st, "pop", 0], [q.from + 6.5 * q.st, "rise", 1.5 * q.st], [q.to, "slam", 0]);
    });
    var sfx = null, heard = 0;
    function listen(t) { // 0.12초 앞까지 미리 예약 → 화면이 버벅여도 소리는 제 박자
      if (t < heard - 0.5 || t > heard + 1) heard = t;
      if (!sfx && window.GangsiDiscSfx && L.audio) sfx = window.GangsiDiscSfx.create(function () { try { return L.audio.getContext(); } catch (e) { return null; } });
      if (sfx) snd.forEach(function (q) { if (q[0] > heard && q[0] <= t + 0.12) sfx.cut(q[1], q[0] - t, q[2]); });
      heard = Math.max(heard, t + 0.12);
    }
    function since(list, t, len) { // 가장 최근 순간부터 지난 시간 (len 초가 넘었으면 -1)
      for (var i = 0; i < list.length; i++) { var d = t - (list[i][0] || list[i]); if (d >= 0 && d < len) return d; }
      return -1;
    }
    function rnd(i) { var v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }
    // 집중선: 가장자리에서 가운데로 찌르는 뾰족한 선
    function rays(ctx, w, h, a, inner, seed, c) {
      var R = Math.hypot(w, h) * 0.56;
      ctx.fillStyle = "rgba(" + c + "," + a.toFixed(3) + ")"; ctx.beginPath();
      for (var i = 0; i < 44; i++) {
        var an = (i + rnd(i + seed)) / 44 * Math.PI * 2, r0 = R * (inner + rnd(i * 3 + seed) * 0.3), wd = 0.008 + rnd(i * 7 + seed) * 0.022;
        ctx.moveTo(w / 2 + Math.cos(an) * r0, h / 2 + Math.sin(an) * r0);
        ctx.lineTo(w / 2 + Math.cos(an - wd) * R, h / 2 + Math.sin(an - wd) * R); ctx.lineTo(w / 2 + Math.cos(an + wd) * R, h / 2 + Math.sin(an + wd) * R);
      }
      ctx.fill();
    }
    // 불꽃 + 충격파. line = true 면 사선을 따라, 아니면 가운데서 터짐
    function sparks(ctx, w, h, d, line, n, seed) {
      var u = d / 0.5, M = Math.min(w, h); if (u >= 1) return;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
      for (var i = 0; i < n; i++) {
        var k = rnd(i + seed), an = line ? (i % 2 ? -1 : 1) * (0.9 + rnd(i * 5 + seed) * 1.3) - 0.38 : rnd(i * 5 + seed) * 6.283;
        var sx = line ? k * w : w / 2, sy = line ? h * (0.7 - 0.4 * k) : h / 2, far = M * (0.25 + 0.55 * rnd(i * 9 + seed)), p = out(u) * far, q = out(Math.max(0, u - 0.09)) * far, r0 = line ? 0 : M * 0.2;
        ctx.strokeStyle = (i % 3 ? "rgba(255,200,80," : "rgba(255,255,255,") + (1 - u).toFixed(3) + ")"; ctx.lineWidth = Math.max(1, w * 0.008 * (1 - u) * (0.5 + rnd(i * 11)));
        ctx.beginPath(); ctx.moveTo(sx + Math.cos(an) * (q + r0), sy + Math.sin(an) * (q + r0)); ctx.lineTo(sx + Math.cos(an) * (p + r0), sy + Math.sin(an) * (p + r0) + u * u * M * 0.1); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,240,200," + (0.8 * (1 - u)).toFixed(3) + ")"; ctx.lineWidth = w * 0.018 * (1 - u) + 1;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, M * (0.34 + 0.6 * out(u)), 0, 6.283); ctx.stroke();
      ctx.restore();
    }

    function poly(ctx, p) { ctx.beginPath(); p.forEach(function (v, i) { ctx[i ? "lineTo" : "moveTo"](v[0], v[1]); }); ctx.closePath(); }
    function im(s) { return s.pic.ready ? s.pic.img : null; }

    // 네 칸 (가운데 십자가 살짝 기울어짐). 얼굴은 가운데 사진에 안 가리게 바깥쪽 구석으로
    var FACE = [[0.17, 0.23], [0.83, 0.2], [0.17, 0.74], [0.83, 0.71]];
    function cells(w, h) {
      var c = [w / 2, h / 2], m = w * 0.02, t = [w * 0.56, -m], b = [w * 0.44, h + m], l = [-m, h * 0.55], r = [w + m, h * 0.45]; // m = 흔들려도 가장자리가 안 비게
      return [[[-m, -m], t, c, l], [t, [w + m, -m], r, c], [l, c, b, [-m, h + m]], [c, r, [w + m, h + m], b]];
    }
    function panel(ctx, s, P, face, w, h, e) {
      var img = im(s); if (!img) return;
      var xs = P.map(function (v) { return v[0]; }), ys = P.map(function (v) { return v[1]; }), f = s.face || [0.5, 0.35];
      var x1 = Math.min.apply(0, xs), x2 = Math.max.apply(0, xs), y1 = Math.min.apply(0, ys), y2 = Math.max.apply(0, ys);
      var tx = face[0] * w, ty = face[1] * h, a = img.width / img.height;
      // 얼굴을 (tx, ty)에 두고도 칸을 다 덮는 가장 작은 크기
      var dw = Math.max((tx - x1) / f[0], (x2 - tx) / (1 - f[0]), (ty - y1) / f[1] * a, (y2 - ty) / (1 - f[1]) * a) * (1.02 + 0.22 * Math.exp(-e * 13)), dh = dw / a;
      ctx.save();
      poly(ctx, P); ctx.clip();
      ctx.drawImage(img, tx - dw * f[0], ty - dh * f[1], dw, dh);
      var fl = 0.55 * Math.exp(-e * 12); // 그 칸만 번쩍
      if (fl > 0.02) { ctx.fillStyle = "rgba(255,255,255," + fl.toFixed(3) + ")"; ctx.fillRect(x1, y1, x2 - x1, y2 - y1); }
      ctx.restore();
      ctx.strokeStyle = "#fffaf0"; ctx.lineWidth = Math.max(3, w * 0.011); ctx.lineJoin = "miter";
      poly(ctx, P); ctx.stroke();
    }
    function quad(ctx, q, t, w, h, zoom, under) {
      var e = t - q.from, n = Math.min(4, Math.floor(e / q.st) + 1), C = cells(w, h), i;
      if (n < 4) under();
      for (i = 0; i < n; i++) panel(ctx, q.four[i], C[i], FACE[i], w, h, e - i * q.st);
      var m = e - 4 * q.st, img = im(q.main); if (m < 0 || !img) return;
      // 가운데 사진: 톡 튀어나옴 → 마지막 1.5칸 동안 점점 빠르게 커져 화면을 채움
      var g = clamp((e - 6.5 * q.st) / (1.5 * q.st)); g = g * g * g;
      var pop = m < 0.09 ? 0.55 + m / 0.09 * 0.6 : 1 + 0.15 * Math.exp(-(m - 0.09) * 14), f = q.main.face || [0.5, 0.35];
      var cw = Math.min(w * 0.38, h * 0.5) * pop, ch = Math.min(h * 0.58, cw * 1.35), sk = cw * 0.07 * (1 - g); // sk = 사선 기울기
      ch = Math.max(ch, cw * 1.2);
      var X1 = mix(w / 2 - cw / 2, 0, g), X2 = mix(w / 2 + cw / 2, w, g), Y1 = mix(h / 2 - ch / 2, 0, g), Y2 = mix(h / 2 + ch / 2, h, g);
      var P = [[X1 + sk, Y1], [X2 + sk, Y1], [X2 - sk, Y2], [X1 - sk, Y2]];
      var full = cover(img, q.main, q.to, 0, w, h, zoom), a = img.width / img.height;
      var dw = Math.max(cw * 1.5, ch * a * 1.02), dh = dw / a, dx = w / 2 - dw * f[0], dy = h / 2 - ch * 0.06 - dh * f[1];
      dx = Math.min(w / 2 - cw / 2 - sk, Math.max(w / 2 + cw / 2 + sk - dw, dx)); dy = Math.min(h / 2 - ch / 2, Math.max(h / 2 + ch / 2 - dh, dy));
      if (g > 0) { ctx.fillStyle = "rgba(18,13,22," + (0.45 * g).toFixed(3) + ")"; ctx.fillRect(0, 0, w, h); }
      if (g > 0.02) rays(ctx, w, h, 0.75 * Math.sqrt(g), 0.75 - 0.4 * g, Math.floor(t * 24), "255,250,235"); // 커지는 동안 집중선이 조여듦
      ctx.fillStyle = "rgba(10,6,14," + (0.4 * (1 - g)).toFixed(3) + ")"; // 그림자
      poly(ctx, P.map(function (v) { return [v[0] + w * 0.012, v[1] + w * 0.018]; })); ctx.fill();
      ctx.save();
      poly(ctx, P); ctx.clip();
      ctx.drawImage(img, mix(dx, full[0], g), mix(dy, full[1], g), mix(dw, full[2], g), mix(dh, full[3], g));
      var fl = 0.6 * Math.exp(-m * 11);
      if (fl > 0.02) { ctx.fillStyle = "rgba(255,255,255," + fl.toFixed(3) + ")"; ctx.fillRect(X1 - sk, Y1, X2 - X1 + sk * 2, Y2 - Y1); }
      ctx.restore();
      ctx.strokeStyle = "#ffe14a"; ctx.lineWidth = Math.max(3, w * 0.014); poly(ctx, P); ctx.stroke();
    }
    // 사선 가르기: 왼쪽 아래 → 오른쪽 위로 자른 두 조각
    function slash(ctx, s, t, w, h, zoom, under) {
      var img = im(s), d = t - s.from, L = h * 0.7, R = h * 0.3;
      if (d < 0) {
        under(); if (!img) return;
        var k = clamp(1 + d / SL), off = (1 - Math.pow(k, 1.7)) * h * 0.71, b = cover(img, s, s.from, 0, w, h, zoom); // 점점 빨라지다 쾅
        [[-off, [[0, -h], [w, -h], [w, R], [0, L]]], [off, [[0, L], [w, R], [w, h * 2], [0, h * 2]]]].forEach(function (q) {
          ctx.save(); ctx.translate(0, q[0]);
          poly(ctx, q[1]); ctx.save(); ctx.clip(); ctx.drawImage(img, b[0], b[1], b[2], b[3]); ctx.restore();
          ctx.strokeStyle = "#fffaf0"; ctx.lineWidth = Math.max(3, w * 0.012); ctx.beginPath(); ctx.moveTo(-4, L); ctx.lineTo(w + 4, R); ctx.stroke();
          ctx.restore();
        });
        return;
      }
      var u = d / 0.32; // 맞붙은 자국: 사선 빛이 번쩍하고 가늘어짐
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      ctx.beginPath(); ctx.moveTo(-4, L); ctx.lineTo(w + 4, R);
      ctx.strokeStyle = "rgba(255,225,120," + (0.5 * (1 - u)).toFixed(3) + ")"; ctx.lineWidth = w * 0.09 * (1 - out(u)) + 4; ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255," + (1 - u).toFixed(3) + ")"; ctx.lineWidth = w * 0.025 * (1 - u) + 1; ctx.stroke();
      ctx.restore();
    }

    return {
      // 지난 화면(t0)과 지금(t1) 사이에 쾅 한 것 가운데 가장 센 것 [세기, 번쩍]
      hit: function (t0, t1) {
        var r = null;
        hits.forEach(function (q) { if (q[0] > t0 && q[0] <= t1 && (!r || q[1] > r[0])) r = [q[1], q[2]]; });
        return r;
      },
      listen: listen,
      frozen: function (t) { return since(big, t, STOP) >= 0; }, // 멈칫하는 중
      // 불꽃 · 집중선 (그림 위). 흑백 한 컷인 순간이면 true (하얀 번쩍 대신)
      blast: function (ctx, t, x0, w, h) {
        var m = w * 0.05, d = since(big, t, 0.6), p = since(pops, t, 0.5), neg = d >= 0 && d < NEG;
        if (d < 0 && p < 0) return false;
        ctx.save(); ctx.translate(x0, 0); ctx.globalAlpha = 1;
        if (d >= 0) {
          var e = Math.max(0, d - STOP), a = 1 - e / 0.3, line = since(slashes.map(function (s) { return s.from; }), t, 0.6) >= 0;
          if (a > 0) { rays(ctx, w, h, 0.9 * a, 0.5 + 0.4 * (1 - a), 3, "16,10,22"); rays(ctx, w, h, 0.9 * a, 0.56 + 0.4 * (1 - a), 40, "255,250,235"); }
          if (!neg) sparks(ctx, w, h, e + 0.02, line, 46, 5);
          else { // 임팩트 프레임: 만화처럼 진한 흑백 한 컷
            ctx.globalCompositeOperation = "saturation"; ctx.fillStyle = "#808080"; ctx.fillRect(-m, -m, w + m * 2, h + m * 2);
            ctx.globalCompositeOperation = "color-burn"; ctx.fillStyle = "#6a6a6a"; ctx.fillRect(-m, -m, w + m * 2, h + m * 2);
            ctx.globalCompositeOperation = "color-dodge"; ctx.fillStyle = "#8c8c8c"; ctx.fillRect(-m, -m, w + m * 2, h + m * 2);
          }
        } else sparks(ctx, w, h, p + 0.02, false, 26, 21);
        ctx.restore();
        return neg;
      },
      // under() = 원래 장면 그림 그리기
      draw: function (ctx, t, x0, w, h, zoom, under) {
        var q = quads.filter(function (v) { return t >= v.from && t < v.to; })[0];
        var s = q ? null : slashes.filter(function (v) { return t >= v.from - SL && t < v.from + 0.32; })[0];
        if (!q && (!s || t >= s.from)) under();
        if (!q && !s) return;
        ctx.save(); ctx.translate(x0, 0); ctx.globalAlpha = 1;
        var back = function () { ctx.save(); ctx.translate(-x0, 0); under(); ctx.restore(); ctx.globalAlpha = 1; };
        if (q) quad(ctx, q, t, w, h, zoom, back); else slash(ctx, s, t, w, h, zoom, back);
        ctx.restore();
      }
    };
  };
})();
