/**
 * 태극 테두리 (board_ripple) — 진행 게이지 유리관처럼, 흰·검 태극 물이 테두리 안쪽 관을 따라 한 바퀴 흐른다
 * 그림 (assets/ui):
 *   fr_liquid.webp : 안쪽 흑백 먹물 그림 (가만히)
 *   fr_static.webp : 바깥 테두리 + 모서리 태극 (가만히)
 *   fr_wave.webp   : 네 변의 음파 무늬 → 띠마다 선을 기준으로 늘였다 줄였다 (이퀄라이저처럼, 박자에 확 솟음)
 * 태극 물관 (코드로 그림, stage_gauge.js 의 물결과 같은 방식):
 *   - 관 속은 흰 물, 바깥쪽 절반은 검은 물 — 경계가 S 자로 넘실대며 테두리를 따라 돈다
 *   - 경계 은빛 줄, 물결 마디마다 태극 눈(흰 점 · 검은 점), 유리 반사광
 *   - 박자: 물결이 크게 출렁하고 잠깐 빨라지며 번쩍, 관에서 물방울이 안쪽으로 튄다
 * 쓰기: var rp = GangsiRipple.create(); rp.beat(세기 · 마디 첫 박은 1.6) / rp.draw(ctx, x, y, w, h, dt)
 */
(function () {
  // 원본 그림(1199×1600) 기준 흰 선 자리 · 음파 띠 두께 · 모서리 빼는 길이 (0~1)
  var LINE = { t: 65 / 1600, b: 1536 / 1600, l: 65 / 1199, r: 1133 / 1199 }, BAND = 56 / 1199, CX = 185 / 1199, CY = 185 / 1600;
  var WHITE = "#f3f0ea", BLACK = "#12100e";

  function load(n) { var im = new Image(); im.src = "./assets/ui/fr_" + n + ".webp?v=1"; return im; }
  function ok(im) { return im.complete && im.naturalWidth; }

  function create() {
    var stat = load("static"), wav = load("wave"), liq = load("liquid");
    var wo = document.createElement("canvas"), wg = wo.getContext("2d"); // 크기 맞춘 음파
    var size = { w: 0, h: 0 }, path = [], drops = [];
    var time = 0, flow = 0, pulse = 0, glow = 0, wob = 0, speed = 0;

    function prepare(pw, ph) {
      if (!ok(wav) || !ok(stat) || !ok(liq)) return false;
      if (size.w === pw && size.h === ph) return true;
      size = { w: pw, h: ph };
      wo.width = pw; wo.height = ph;
      wg.clearRect(0, 0, pw, ph); wg.drawImage(wav, 0, 0, pw, ph);
      // 관의 바깥쪽 길: 흰 선 안쪽(음파 띠 바로 안), 모서리는 둥글게 — 고르게 점을 찍어 둔다 [x, y, 안쪽 nx, ny, 길이]
      var m = BAND * pw * 0.55, x0 = LINE.l * pw + m, y0 = LINE.t * ph + m, x1 = LINE.r * pw - m, y1 = LINE.b * ph - m, r = pw * 0.07;
      var sw = x1 - x0 - 2 * r, sh = y1 - y0 - 2 * r, arc = Math.PI * r / 2, P = 2 * (sw + sh) + 4 * arc, N = Math.round(P / 4); // 4px 마다 한 점
      var corner = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
      var sides = [[x0 + r, y0, 1, 0, sw], [x1, y0 + r, 0, 1, sh], [x1 - r, y1, -1, 0, sw], [x0, y1 - r, 0, -1, sh]];
      path = [];
      for (var i = 0; i < N; i++) {
        var d = i / N * P, q = 0;
        for (; q < 4; q++) {
          var S = sides[q];
          if (d <= S[4]) { path.push([S[0] + S[2] * d, S[1] + S[3] * d, -S[3], S[2], i / N * P]); break; }
          d -= S[4];
          if (d <= arc) { var C = corner[q], a = C[2] + d / r; path.push([C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, -Math.cos(a), -Math.sin(a), i / N * P]); break; }
          d -= arc;
        }
      }
      return true;
    }

    function beat(power) {
      power = power || 1;
      pulse = Math.min(2.2, pulse * 0.4 + power);
      glow = Math.max(glow, 0.6 * power);
      wob = Math.min(1.6, wob + 0.7 * power);
      speed = Math.min(3, speed + 1.4 * power);
      // 관에서 안쪽으로 물방울
      for (var i = 0, n = Math.round(5 * power); i < n && path.length; i++) {
        var p = path[Math.floor(Math.random() * path.length)], v = 30 + Math.random() * 60;
        drops.push({ x: p[0] + p[2] * 8, y: p[1] + p[3] * 8, vx: p[2] * v + (Math.random() - 0.5) * 30, vy: p[3] * v - 20, r: 1.2 + Math.random() * 2.2, life: 0, max: 0.5 + Math.random() * 0.4, dark: Math.random() < 0.5 });
      }
      if (drops.length > 80) drops.splice(0, drops.length - 80);
    }

    // 음파 높이: 늘 잔잔하게 꿈틀 + 박자에 확 솟음 (띠 위치 u 마다 다르게 = 이퀄라이저)
    function eq(u, side) {
      var idle = 0.5 + 0.5 * Math.sin(u * 23 + time * 4.3 + side) * Math.sin(u * 7 - time * 2.1);
      var hit = 0.6 + 0.4 * Math.sin(u * 17 + time * 9 + side * 2);
      return Math.min(2.3, 0.45 + 0.4 * idle + pulse * 0.75 * hit);
    }

    // 태극 물관: 관 두께 bw, 물결 길이 wl
    function tube(ctx, k) {
      var bw = size.w * 0.034, wl = size.w * 0.16, amp = bw * 0.5 * (0.55 + 0.35 * Math.min(1, wob)), n = path.length, i, p, o;
      function edgeAt(p) { var ph = (p[4] - flow) / wl * Math.PI * 2; return bw * 0.5 + (Math.sin(ph) * 0.75 + Math.sin(ph * 0.5 + time * 1.3) * 0.25) * amp; }
      function loop(off) { ctx.beginPath(); for (i = 0; i <= n; i++) { p = path[i % n]; o = typeof off === "function" ? off(p) : off; if (i) ctx.lineTo(p[0] + p[2] * o, p[1] + p[3] * o); else ctx.moveTo(p[0] + p[2] * o, p[1] + p[3] * o); } }
      // 관 그림자 · 유리 테
      ctx.lineJoin = "round";
      loop(bw * 0.5); ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = bw + 6 * k; ctx.stroke();
      loop(bw * 0.5); ctx.strokeStyle = "rgba(200,210,220,0.55)"; ctx.lineWidth = bw + 2.4 * k; ctx.stroke();
      // 흰 물
      loop(bw * 0.5); ctx.strokeStyle = WHITE; ctx.lineWidth = bw; ctx.stroke();
      // 검은 물: 바깥 끝 ~ S 자 경계
      ctx.beginPath();
      for (i = 0; i <= n; i++) { p = path[i % n]; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      for (i = n; i >= 0; i--) { p = path[i % n]; o = Math.max(0, Math.min(bw, edgeAt(p))); ctx.lineTo(p[0] + p[2] * o, p[1] + p[3] * o); }
      ctx.closePath(); ctx.fillStyle = BLACK; ctx.fill();
      // 경계 은빛 줄
      loop(function (p) { return Math.max(0, Math.min(bw, edgeAt(p))); });
      ctx.strokeStyle = "rgba(190,200,210,0.8)"; ctx.lineWidth = Math.max(1, bw * 0.06); ctx.stroke();
      // 태극 눈: 물결 마디마다 흰 점(검은 쪽) · 검은 점(흰 쪽)
      var P = path[n - 1][4] + (path[1][4] - path[0][4]), base = ((flow % wl) + wl) % wl;
      for (var e = base; e < P; e += wl) for (var s = 0; s < 2; s++) {
        var at = (e + wl * (0.25 + s * 0.5)) % P, q = path[Math.min(n - 1, Math.floor(at / P * n))];
        ctx.fillStyle = s === 0 ? "rgba(245,242,236,0.95)" : "rgba(18,16,14,0.95)";
        ctx.beginPath(); ctx.arc(q[0] + q[2] * bw * (s === 0 ? 0.3 : 0.7), q[1] + q[3] * bw * (s === 0 ? 0.3 : 0.7), bw * 0.13, 0, Math.PI * 2); ctx.fill();
      }
      // 유리 반사광 (관 안쪽 가장자리에 가는 빛줄)
      loop(bw * 0.82); ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = Math.max(1, bw * 0.14); ctx.stroke();
      if (glow > 0.03) { // 박자 번쩍: 관 전체가 금빛으로
        ctx.globalCompositeOperation = "lighter";
        loop(bw * 0.5); ctx.strokeStyle = "rgba(255,230,170," + (0.45 * glow).toFixed(3) + ")"; ctx.lineWidth = bw * 1.6; ctx.stroke();
        ctx.globalCompositeOperation = "source-over";
      }
    }

    function draw(ctx, x, y, w, h, dt) {
      var k = Math.min(1.5, window.devicePixelRatio || 1); // 1.5배까지만 (폰 부담)
      var pw = Math.round(w * k), ph = Math.round(h * k);
      if (!prepare(pw, ph)) return;
      time += dt;
      pulse *= Math.exp(-dt * 4.2);
      glow *= Math.exp(-dt * 6);
      wob *= Math.exp(-dt * 3);
      speed *= Math.exp(-dt * 3.5);
      flow += dt * pw * (0.05 + 0.09 * speed); // 테두리를 따라 시계 방향으로 흐름
      var STRIP = Math.max(3, Math.round(4 * k)), sx, sy, f;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / k, 1 / k);
      ctx.drawImage(liq, 0, 0, pw, ph);  // 안쪽 먹물 그림 (가만히)
      tube(ctx, k);                       // 태극 물관
      ctx.drawImage(stat, 0, 0, pw, ph); // 바깥 테두리 (모서리 태극이 관 위를 덮음)
      // 음파 무늬: 선을 기준으로 띠마다 늘였다 줄였다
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
      // 물방울
      for (var i = drops.length - 1; i >= 0; i--) {
        var d = drops[i];
        d.life += dt;
        if (d.life > d.max) { drops.splice(i, 1); continue; }
        d.vy += 160 * dt; d.x += d.vx * dt * k; d.y += d.vy * dt * k;
        ctx.globalAlpha = Math.max(0, 1 - d.life / d.max);
        ctx.fillStyle = d.dark ? BLACK : WHITE;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r * k, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    return { beat: beat, draw: draw, pulse: function () { return pulse; } };
  }

  window.GangsiRipple = { create: create };
})();
