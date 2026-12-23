/**
 * 태극 테두리 (board_ripple) — 바깥 테두리는 가만히, 안쪽 먹물 굴곡은 물처럼 일렁, 음파 무늬는 박자에 맞춰 튄다
 * 그림 세 겹 (assets/ui):
 *   fr_static.webp : 바깥 테두리 + 모서리 태극 (움직이지 않음)
 *   안쪽 흑백 먹물: 그림이 아니라 곡선으로 직접 그린다 — 흰 물결 둘·검은 물결 둘이 음양처럼 서로를 따라
 *     테두리를 천천히 돌며 흐르고, 박자에는 용수철처럼 부드럽게 부풀었다 가라앉는다 (띠를 미는 방식은 끊겨 보여서 버림)
 *   fr_wave.webp   : 네 변의 음파 무늬 → 띠마다 선을 기준으로 늘였다 줄였다 (이퀄라이저처럼, 박자에 확 솟음)
 * + 박자마다 안쪽 가장자리에서 먹 연기가 피어오른다.
 * 쓰기: var rp = GangsiRipple.create(); rp.beat(세기 · 마디 첫 박은 1.6) / rp.draw(ctx, x, y, w, h, dt)
 */
(function () {
  // 원본 그림(1199×1600) 기준 흰 선 자리 · 음파 띠 두께 · 모서리 빼는 길이 (0~1)
  var LINE = { t: 65 / 1600, b: 1536 / 1600, l: 65 / 1199, r: 1133 / 1199 }, BAND = 56 / 1199, CX = 185 / 1199, CY = 185 / 1600;

  function load(n) { var im = new Image(); im.src = "./assets/ui/fr_" + n + ".webp?v=1"; return im; }
  function ok(im) { return im.complete && im.naturalWidth; }

  function create() {
    var stat = load("static"), wav = load("wave");
    var wo = document.createElement("canvas"), wg = wo.getContext("2d");   // 크기 맞춘 음파
    var size = { w: 0, h: 0 }, edge = [], smoke = [], drops = [];
    var time = 0, pulse = 0, glow = 0, swell = 0, swellV = 0, flow = 0, flowTo = 0;
    for (var di = 0; di < 10; di++) drops.push({ s: Math.random(), d: Math.random() * 0.5, r: 0.005 + Math.random() * 0.008, ph: Math.random() * 6.28 });

    function prepare(w, h, k) {
      if (!ok(wav) || !ok(stat)) return false;
      var pw = Math.round(w * k), ph = Math.round(h * k);
      if (size.w === pw && size.h === ph) return true;
      size = { w: pw, h: ph };
      wo.width = pw; wo.height = ph;
      wg.clearRect(0, 0, pw, ph); wg.drawImage(wav, 0, 0, pw, ph);
      return true;
    }

    // 안쪽 테두리 길(둥근 네모)을 s(0~1)로 한 바퀴: 자리와 안쪽 방향
    function along(s, w, h) {
      var x0 = LINE.l * w + 2, y0 = LINE.t * h + 2, x1 = LINE.r * w - 2, y1 = LINE.b * h - 2, r = w * 0.1;
      var sw = x1 - x0 - 2 * r, sh = y1 - y0 - 2 * r, arc = Math.PI * r / 2, P = 2 * sw + 2 * sh + 4 * arc, d = ((s % 1) + 1) % 1 * P;
      var segs = [[sw, function (t) { return [x0 + r + t, y0, 0, 1]; }],
        [arc, function (t) { var a = -Math.PI / 2 + t / r; return [x1 - r + Math.cos(a) * r, y0 + r + Math.sin(a) * r, -Math.cos(a), -Math.sin(a)]; }],
        [sh, function (t) { return [x1, y0 + r + t, -1, 0]; }],
        [arc, function (t) { var a = t / r; return [x1 - r + Math.cos(a) * r, y1 - r + Math.sin(a) * r, -Math.cos(a), -Math.sin(a)]; }],
        [sw, function (t) { return [x1 - r - t, y1, 0, -1]; }],
        [arc, function (t) { var a = Math.PI / 2 + t / r; return [x0 + r + Math.cos(a) * r, y1 - r + Math.sin(a) * r, -Math.cos(a), -Math.sin(a)]; }],
        [sh, function (t) { return [x0, y1 - r - t, 1, 0]; }],
        [arc, function (t) { var a = Math.PI + t / r; return [x0 + r + Math.cos(a) * r, y0 + r + Math.sin(a) * r, -Math.cos(a), -Math.sin(a)]; }]];
      for (var i = 0; i < segs.length; i++) { if (d <= segs[i][0]) return segs[i][1](d); d -= segs[i][0]; }
      return segs[0][1](0);
    }
    // 먹물 두께: 늘 천천히 넘실 + 박자에 부풂
    function thick(s, w) {
      var n = 0.5 + 0.28 * Math.sin(6.283 * (3 * s) + time * 0.9) + 0.18 * Math.sin(6.283 * (7 * s) - time * 1.3) + 0.1 * Math.sin(6.283 * (13 * s) + time * 2.2);
      return w * (0.03 + 0.06 * n + swell * 0.03 * (0.65 + 0.35 * Math.sin(6.283 * 5 * s + time * 2.5)));
    }
    // 흰 물결 비율(0~1): 두 덩이가 테두리를 따라 흐름, 끝은 음양 꼬리처럼 가늘게
    function white(s) {
      var v = Math.sin(6.283 * 2 * (s - flow) + 0.6 * Math.sin(6.283 * s + time * 0.7));
      return Math.max(0, Math.min(1, v * 1.6 + 0.15));
    }
    function ring(ctx, w, h, frac, color, inset) {
      var N = 180, pts = [];
      for (var i = 0; i <= N; i++) {
        var s = i / N, p = along(s, w, h), t = thick(s, w) * frac(s) + inset;
        pts.push([p[0] - p[2] * 6, p[1] - p[3] * 6, p[0] + p[2] * t, p[1] + p[3] * t]);
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (i = 1; i <= N; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      for (i = N; i >= 0; i--) { // 안쪽 끝은 부드러운 곡선으로
        var q = pts[i], q2 = pts[Math.max(0, i - 1)];
        ctx.quadraticCurveTo(q[2], q[3], (q[2] + q2[2]) / 2, (q[3] + q2[3]) / 2);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }

    function beat(power) {
      power = power || 1;
      pulse = Math.min(2.2, pulse * 0.4 + power);
      glow = Math.max(glow, 0.6 * power);
      swellV += 5.5 * power;          // 부풂은 용수철로 (툭 튀지 않게)
      flowTo += 0.012 * power;        // 박자마다 흑백이 조금씩 서로를 쫓아 흐름
      for (var i = 0, n = Math.round(6 * power); i < n && edge.length; i++) {
        var e = edge[Math.floor(Math.random() * edge.length)]; // [x, y, 안쪽 방향] (0~1, draw 때 갱신)
        smoke.push({ x: e[0], y: e[1], vx: e[2] * (0.02 + Math.random() * 0.03), vy: e[3] * 0.02 - 0.03 - Math.random() * 0.03,
          r: 0.02 + Math.random() * 0.03, life: 1 + Math.random() * 0.8, t: 0, dark: Math.random() < 0.55 });
      }
      if (smoke.length > 120) smoke.splice(0, smoke.length - 120);
    }

    // 음파 높이: 늘 잔잔하게 꿈틀 + 박자에 확 솟음 (띠 위치 u 마다 다르게 = 이퀄라이저)
    function eq(u, side) {
      var idle = 0.5 + 0.5 * Math.sin(u * 23 + time * 4.3 + side) * Math.sin(u * 7 - time * 2.1);
      var hit = 0.6 + 0.4 * Math.sin(u * 17 + time * 9 + side * 2);
      return Math.min(2.3, 0.45 + 0.4 * idle + pulse * 0.75 * hit);
    }

    function draw(ctx, x, y, w, h, dt) {
      var k = Math.min(1.5, window.devicePixelRatio || 1); // 1.5배까지만 (폰 부담)
      if (!prepare(w, h, k)) return;
      time += dt;
      pulse *= Math.exp(-dt * 4.2);
      glow *= Math.exp(-dt * 6);
      var pw = size.w, ph = size.h, STRIP = Math.max(3, Math.round(4 * k)), sx, sy, u, f;
      // 용수철: 박자에 받은 힘으로 부드럽게 부풀었다 천천히 가라앉음
      swellV += (-swell * 38 - swellV * 7.5) * dt; swell += swellV * dt;
      flow += (flowTo + time * 0.008 - flow) * Math.min(1, dt * 3);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / k, 1 / k);
      // ① 안쪽 흑백 먹물: 검은 물결(전체) → 흰 물결(두 덩이) → 흰 물결 안쪽 그늘 · 윤기
      ring(ctx, pw, ph, function () { return 1; }, "#0d0b10", 0);
      ring(ctx, pw, ph, function (s) { return white(s) * 0.86; }, "#f4f2ee", -1);
      ctx.globalAlpha = 0.35;
      ring(ctx, pw, ph, function (s) { return white(s) * 0.5; }, "#c9c4cc", -1);
      ctx.globalAlpha = 1;
      // 떠다니는 먹 방울: 흐름을 따라 천천히, 흰 물결 곁은 흰 방울
      edge.length = 0;
      drops.forEach(function (d, i) {
        var s = d.s + flow * (0.6 + i % 3 * 0.2), p = along(s, pw, ph), t = thick(s, pw) * (1.05 + d.d * 0.4) + pw * 0.012 + Math.sin(time * 1.6 + d.ph) * pw * 0.006; // 먹물 곁에 붙어 다님
        var bx = p[0] + p[2] * t, by = p[1] + p[3] * t, r = d.r * pw * (1 + swell * 0.25);
        ctx.fillStyle = white(s) > 0.5 ? "rgba(244,242,238,0.92)" : "rgba(13,11,16,0.92)";
        ctx.beginPath(); ctx.ellipse(bx, by, r * 1.25, r, Math.atan2(p[3], p[2]), 0, Math.PI * 2); ctx.fill();
        if (i % 2 === 0) edge.push([bx / pw, by / ph, p[2], p[3]]);
      });
      // ② 바깥 테두리: 그대로
      ctx.drawImage(stat, 0, 0, pw, ph);
      // ③ 음파 무늬: 선을 기준으로 띠마다 늘였다 줄였다
      var band = BAND * pw, x0 = CX * pw, x1 = pw - CX * pw, y0 = CY * ph, y1 = ph - CY * ph;
      [[LINE.t * ph, 0], [LINE.b * ph, 1]].forEach(function (L) {   // 윗변 · 아랫변: 세로 띠
        for (sx = x0; sx < x1; sx += STRIP) {
          f = eq(sx / pw, L[1]);
          ctx.drawImage(wo, sx, L[0] - band, STRIP, band * 2, sx, L[0] - band * f, STRIP, band * 2 * f);
        }
      });
      [[LINE.l * pw, 2], [LINE.r * pw, 3]].forEach(function (L) {   // 옆변: 가로 띠
        for (sy = y0; sy < y1; sy += STRIP) {
          f = eq(sy / ph, L[1]);
          ctx.drawImage(wo, L[0] - band, sy, band * 2, STRIP, L[0] - band * f, sy, band * 2 * f, STRIP);
        }
      });
      if (glow > 0.03) { // 박자에 음파가 번쩍
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = glow * 0.5;
        ctx.drawImage(wo, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
      // ④ 먹 연기
      for (var i = smoke.length - 1; i >= 0; i--) {
        var s = smoke[i];
        s.t += dt;
        if (s.t > s.life) { smoke.splice(i, 1); continue; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.99;
        var p = s.t / s.life, rr = (s.r + p * 0.05) * w, px = x + s.x * w, py = y + s.y * h;
        var a = (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * 0.35;
        var g = ctx.createRadialGradient(px, py, 0, px, py, rr);
        g.addColorStop(0, s.dark ? "rgba(20,16,24," + a.toFixed(3) + ")" : "rgba(240,240,245," + a.toFixed(3) + ")");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, rr, 0, Math.PI * 2); ctx.fill();
      }
    }

    return { beat: beat, draw: draw, pulse: function () { return pulse; } };
  }

  window.GangsiRipple = { create: create };
})();
