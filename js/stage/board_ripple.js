/**
 * 태극 테두리 (board_ripple) — 바깥 테두리는 가만히, 안쪽 먹물 굴곡은 물처럼 일렁, 음파 무늬는 박자에 맞춰 튄다
 * 그림 세 겹 (assets/ui):
 *   fr_static.webp : 바깥 테두리 + 모서리 태극 (움직이지 않음)
 *   fr_ink.webp    : 안쪽 흑백 먹물 — 원래 그림을 미리 고화질로 일렁이게 구운 12장(4×3 판).
 *                    박자 하나 = 12장 한 바퀴 (테두리에서 물결이 안쪽으로 퍼지고 잦아듦), 이웃 장끼리 섞어 매끄럽게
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
    var stat = load("static"), wav = load("wave"), ink = load("ink");
    var wo = document.createElement("canvas"), wg = wo.getContext("2d");   // 크기 맞춘 음파
    var size = { w: 0, h: 0 }, edge = [], smoke = [];
    var time = 0, pulse = 0, glow = 0, since = 9, beatLen = 0.5, lastBeatAt = -1;
    var INK_N = 12, INK_COLS = 4, inkF = []; // 12장을 판 크기에 맞춰 미리 잘라 둔 캔버스

    function prepare(w, h, k) {
      if (!ok(wav) || !ok(stat) || !ok(ink)) return false;
      var pw = Math.round(w * k), ph = Math.round(h * k);
      if (size.w === pw && size.h === ph) return true;
      size = { w: pw, h: ph };
      wo.width = pw; wo.height = ph;
      wg.clearRect(0, 0, pw, ph); wg.drawImage(wav, 0, 0, pw, ph);
      inkF = [];
      for (var n = 0; n < INK_N; n++) {
        var fc = document.createElement("canvas"); fc.width = pw; fc.height = ph;
        fc.getContext("2d").drawImage(ink, (n % INK_COLS) * ink.naturalWidth / INK_COLS, Math.floor(n / INK_COLS) * ink.naturalHeight / Math.ceil(INK_N / INK_COLS),
          ink.naturalWidth / INK_COLS, ink.naturalHeight / Math.ceil(INK_N / INK_COLS), 0, 0, pw, ph);
        inkF.push(fc);
      }
      // 연기가 피어오를 자리: 먹물 첫 장의 안쪽 끝(불투명 → 투명)
      var c = document.createElement("canvas"), cg = c.getContext("2d"), fw = ink.naturalWidth / INK_COLS, fh = ink.naturalHeight / Math.ceil(INK_N / INK_COLS);
      c.width = 150; c.height = 200; cg.drawImage(ink, 0, 0, fw, fh, 0, 0, 150, 200);
      var d = cg.getImageData(0, 0, 150, 200).data;
      edge = [];
      for (var y = 4; y < 196; y += 3) for (var x = 4; x < 146; x += 3) {
        if (d[(y * 150 + x) * 4 + 3] < 200) continue;
        var vx = 75 - x, vy = 100 - y, l = Math.hypot(vx, vy) || 1, ix = Math.round(x + vx / l * 5), iy = Math.round(y + vy / l * 5);
        if (d[(iy * 150 + ix) * 4 + 3] < 60) edge.push([x / 150, y / 200, vx / l, vy / l]);
      }
      return true;
    }

    function beat(power) {
      power = power || 1;
      pulse = Math.min(2.2, pulse * 0.4 + power);
      glow = Math.max(glow, 0.6 * power);
      if (lastBeatAt >= 0) beatLen = Math.max(0.25, Math.min(1.2, time - lastBeatAt)); // 박자 간격을 재서 12장 속도를 맞춤
      lastBeatAt = time; since = 0;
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
      since += dt;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / k, 1 / k);
      // ① 안쪽 흑백 먹물: 박자 안에서의 자리 → 12장 중 두 장을 섞어 그림 (박자가 끊기면 마지막 장에서 쉼)
      var pos = Math.min(0.999, since / beatLen) * INK_N, f0 = Math.floor(pos), f1 = (f0 + 1) % INK_N, mix = pos - f0;
      if (since > beatLen) { f0 = f1 = INK_N - 1; mix = 0; }
      ctx.drawImage(inkF[f0], 0, 0);
      if (mix > 0.02 && f1 !== 0) {
        ctx.globalAlpha = mix;
        ctx.drawImage(inkF[f1], 0, 0);
        ctx.globalAlpha = 1;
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
