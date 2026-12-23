/**
 * 태극 테두리 (board_ripple) — 바깥 테두리는 가만히, 안쪽 먹물 굴곡은 물처럼 일렁, 음파 무늬는 박자에 맞춰 튄다
 * 그림 세 겹 (assets/ui):
 *   fr_static.webp : 바깥 테두리 + 모서리 태극 (움직이지 않음)
 *   fr_liquid.webp : 안쪽 흰·검은 먹물 굴곡 → 얇은 띠로 잘라 사인파만큼 밀어 그림 (박자에 크게 출렁 → 잦아듦)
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
    var stat = load("static"), liq = load("liquid"), wav = load("wave");
    var lo = document.createElement("canvas"), lg = lo.getContext("2d");   // 크기 맞춘 물결
    var mid = document.createElement("canvas"), mg = mid.getContext("2d"); // 물결 1차(세로 출렁)
    var wo = document.createElement("canvas"), wg = wo.getContext("2d");   // 크기 맞춘 음파
    var size = { w: 0, h: 0 }, edge = [], smoke = [];
    var time = 0, pulse = 0, glow = 0;

    function prepare(w, h, k) {
      if (!ok(liq) || !ok(wav) || !ok(stat)) return false;
      var pw = Math.round(w * k), ph = Math.round(h * k);
      if (size.w === pw && size.h === ph) return true;
      size = { w: pw, h: ph };
      lo.width = mid.width = wo.width = pw; lo.height = mid.height = wo.height = ph;
      lg.drawImage(liq, 0, 0, pw, ph);
      wg.clearRect(0, 0, pw, ph); wg.drawImage(wav, 0, 0, pw, ph);
      // 연기가 피어오를 자리: 물결의 안쪽 끝(불투명 → 투명)
      edge = [];
      var d = lg.getImageData(0, 0, pw, ph).data, st = Math.max(4, Math.round(pw / 90));
      for (var y = st; y < ph - st; y += st) for (var x = st; x < pw - st; x += st) {
        if (d[(y * pw + x) * 4 + 3] < 200) continue;
        var cx = pw / 2 - x, cy = ph / 2 - y, l = Math.hypot(cx, cy) || 1;
        var ix = Math.round(x + cx / l * st * 1.5), iy = Math.round(y + cy / l * st * 1.5);
        if (d[(iy * pw + ix) * 4 + 3] < 60) edge.push([x / pw, y / ph, cx / l, cy / l]);
      }
      return true;
    }

    function beat(power) {
      power = power || 1;
      pulse = Math.min(2.2, pulse * 0.4 + power);
      glow = Math.max(glow, 0.6 * power);
      for (var i = 0, n = Math.round(6 * power); i < n && edge.length; i++) {
        var e = edge[Math.floor(Math.random() * edge.length)];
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
      var amp = (1.4 + pulse * 6.5) * k;
      // ① 안쪽 물결: 세로 띠를 위아래로 → 가로 띠를 좌우로
      mg.clearRect(0, 0, pw, ph);
      for (sx = 0; sx < pw; sx += STRIP) {
        u = sx / pw;
        mg.drawImage(lo, sx, 0, STRIP, ph, sx, amp * (Math.sin(u * 13 - time * 3.4) * 0.7 + Math.sin(u * 29 + time * 5.1) * 0.3), STRIP, ph);
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / k, 1 / k);
      for (sy = 0; sy < ph; sy += STRIP) {
        u = sy / ph;
        ctx.drawImage(mid, 0, sy, pw, STRIP, amp * (Math.sin(u * 11 + time * 3.0) * 0.7 + Math.sin(u * 31 - time * 4.6) * 0.3), sy, pw, STRIP);
      }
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
