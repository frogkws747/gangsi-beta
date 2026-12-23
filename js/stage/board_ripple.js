/**
 * 태극 테두리 출렁임 (board_ripple) — 박자에 맞춰 물·기체처럼 일렁이는 부적판 테두리
 * - 물결: 테두리 그림을 얇은 띠로 잘라 사인파만큼 밀어 그린다 (세로 띠 → 위아래 출렁, 가로 띠 → 좌우 출렁).
 *   박자가 오면 물결 폭이 확 커졌다가 잦아든다(마디 첫 박은 더 크게).
 * - 기체: 박자마다 테두리 안쪽 가장자리에서 먹 연기가 피어올라 흩어진다.
 * - 네 모서리 태극: 박자마다 45°씩 휙 돌고 번쩍.
 * 쓰기: var rp = GangsiRipple.create(테두리 이미지);
 *       rp.beat(세기 1 · 마디 첫 박 1.6) — 박자가 올 때 / rp.draw(ctx, x, y, w, h, dt) — 매 프레임
 */
(function () {
  // 모서리 태극 자리 (테두리 그림 기준 0~1)
  var CORNERS = [[0.092, 0.065], [0.908, 0.065], [0.092, 0.928], [0.908, 0.928]], CR = 0.052;

  function create(img) {
    var off = document.createElement("canvas"), og = off.getContext("2d");   // 크기에 맞춘 테두리
    var mid = document.createElement("canvas"), mg = mid.getContext("2d");   // 1차(세로 출렁) 결과
    var size = { w: 0, h: 0, dpr: 1 }, edge = [], smoke = [];
    var time = 0, pulse = 0, spin = 0, spinTo = 0, flash = 0;

    function prepare(w, h, dpr) {
      if (!img.complete || !img.naturalWidth) return false;
      if (size.w === w && size.h === h && size.dpr === dpr) return true;
      size = { w: w, h: h, dpr: dpr };
      var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      off.width = mid.width = pw; off.height = mid.height = ph;
      og.clearRect(0, 0, pw, ph); og.drawImage(img, 0, 0, pw, ph);
      // 연기가 피어오를 자리: 안쪽 가장자리(불투명 → 투명으로 바뀌는 곳)를 몇백 개 뽑아 둔다
      edge = [];
      var data = og.getImageData(0, 0, pw, ph).data, step = Math.max(4, Math.round(pw / 90));
      for (var y = step; y < ph - step; y += step) for (var x = step; x < pw - step; x += step) {
        var a = data[(y * pw + x) * 4 + 3];
        if (a < 200) continue;
        var cx = pw / 2 - x, cy = ph / 2 - y, l = Math.hypot(cx, cy) || 1;
        var ix = Math.round(x + cx / l * step * 1.5), iy = Math.round(y + cy / l * step * 1.5);
        if (data[(iy * pw + ix) * 4 + 3] < 60) edge.push([x / pw, y / ph, cx / l, cy / l]);
      }
      return true;
    }

    function beat(power) {
      power = power || 1;
      pulse = Math.min(2.2, pulse * 0.4 + power);
      flash = Math.max(flash, 0.55 * power);
      spinTo += Math.PI / 4;
      var n = Math.round(6 * power);
      for (var i = 0; i < n && edge.length; i++) {
        var e = edge[Math.floor(Math.random() * edge.length)];
        smoke.push({ x: e[0], y: e[1], vx: e[2] * (0.02 + Math.random() * 0.03), vy: e[3] * 0.02 - 0.03 - Math.random() * 0.03,
          r: 0.02 + Math.random() * 0.03, life: 1 + Math.random() * 0.8, t: 0, dark: Math.random() < 0.55 });
      }
      if (smoke.length > 120) smoke.splice(0, smoke.length - 120);
    }

    function draw(ctx, x, y, w, h, dt) {
      var dpr = Math.min(1.5, window.devicePixelRatio || 1); // 테두리는 1.5배까지만 (폰 부담)
      if (!prepare(Math.round(w), Math.round(h), dpr)) return;
      time += dt;
      pulse *= Math.exp(-dt * 4.2);
      flash *= Math.exp(-dt * 6);
      spin += (spinTo - spin) * Math.min(1, dt * 14);
      var pw = off.width, ph = off.height, k = pw / w;
      var amp = (1.2 + pulse * 6.5) * k; // 출렁이는 폭(화면 px)
      var STRIP = Math.max(3, Math.round(4 * k)); // 띠 굵기 4px
      // 1차: 세로 띠를 위아래로 (윗변·아랫변이 출렁)
      mg.clearRect(0, 0, pw, ph);
      for (var sx = 0; sx < pw; sx += STRIP) {
        var u = sx / pw;
        var dy = amp * (Math.sin(u * 13 - time * 3.4) * 0.7 + Math.sin(u * 29 + time * 5.1) * 0.3);
        mg.drawImage(off, sx, 0, STRIP, ph, sx, dy, STRIP, ph);
      }
      // 2차: 가로 띠를 좌우로 (옆변이 출렁) → 화면에
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / k, 1 / k);
      for (var sy = 0; sy < ph; sy += STRIP) {
        var v = sy / ph;
        var dx = amp * (Math.sin(v * 11 + time * 3.0) * 0.7 + Math.sin(v * 31 - time * 4.6) * 0.3);
        ctx.drawImage(mid, 0, sy, pw, STRIP, dx, sy, pw, STRIP);
      }
      // 박자 번쩍: 같은 테두리를 밝게 한 번 더
      if (flash > 0.02) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = flash * 0.45;
        ctx.drawImage(mid, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      // 모서리 태극: 원 모양으로 잘라서 돌려 그림
      CORNERS.forEach(function (c, i) {
        var cx = c[0] * pw, cy = c[1] * ph, r = CR * pw;
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
        ctx.translate(cx, cy); ctx.rotate(i % 2 ? -spin : spin);
        ctx.drawImage(off, cx - r, cy - r, r * 2, r * 2, -r, -r, r * 2, r * 2);
        ctx.restore();
      });
      ctx.restore();
      // 기체: 먹 연기
      for (var i = smoke.length - 1; i >= 0; i--) {
        var s = smoke[i];
        s.t += dt;
        if (s.t > s.life) { smoke.splice(i, 1); continue; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.99;
        var p = s.t / s.life, rr = (s.r + p * 0.05) * w, px = x + s.x * w, py = y + s.y * h;
        var g = ctx.createRadialGradient(px, py, 0, px, py, rr);
        var a = (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * 0.35;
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
