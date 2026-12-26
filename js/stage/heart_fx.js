/**
 * 햇살 빛가루 (heart_fx) — 당산나무 잎 사이로 드는 햇살에 떠다니는 작은 빛의 가루
 * - GangsiHearts(곡id) → { update(노래 시각, 지난 초), draw(ctx, x, y, w, h), clear() }  (예전엔 분홍 하트라 이름이 Hearts)
 * - 늘 몇 알이 천천히 떠다니고, 선율의 음마다 서너 알이 살며시 피어나며 떠 있던 가루도 함께 살짝 밝아짐
 * - 음이 높으면 위쪽, 낮으면 아래쪽에서 피어남
 * - 쓰는 곳: 연주 화면 배경(stage_scenery.js · scenery.hearts) · 마을 대화 컷신(cut_fx.js)
 * 가루 그림은 한 번만 그려 두고 찍어 쓴다(폰에서도 가볍게)
 */
(function () {
  var BASE = 26, MAX = 60, COLS = ["255,236,176", "255,214,120", "255,248,224"]; // 연한 금빛 · 금빛 · 흰빛
  var sprites = null;
  function make() {
    return COLS.map(function (c) {
      var cv = document.createElement("canvas"); cv.width = cv.height = 48;
      var g = cv.getContext("2d"), r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
      r.addColorStop(0, "rgba(255,255,246,1)"); r.addColorStop(0.16, "rgba(" + c + ",0.95)");
      r.addColorStop(0.42, "rgba(" + c + ",0.26)"); r.addColorStop(1, "rgba(" + c + ",0)");
      g.fillStyle = r; g.fillRect(0, 0, 48, 48);
      return cv;
    });
  }
  function parse(text) {
    var t = 0;
    return (text || "").split(" ").filter(Boolean).map(function (w) { t += parseInt(w.slice(0, -1), 16); return { t: t / 50, p: +w.slice(-1) / 9 }; });
  }
  window.GangsiHearts = function (songId) {
    var S = window.GangsiLab && window.GangsiLab.stage;
    var notes = parse(S && S.MELODY && S.MELODY[songId]);
    var parts = [], last = null, i = 0, side = 1, count = 0, warm = 0;
    function seek(t) { i = 0; while (i < notes.length && notes[i].t <= t) i++; }
    function add(x, y, life) {
      if (parts.length >= MAX) return;
      var near = Math.random(); // 0 멀고 작은 가루 ~ 1 가깝고 큰 가루
      parts.push({ c: Math.floor(Math.random() * 3), x: x, y: y, vx: 0.006 + Math.random() * 0.012, vy: 0.006 + near * 0.014,
        s: 0.012 + near * near * 0.02, life: 0, max: life * (0.75 + Math.random() * 0.5), ph: Math.random() * 6.28 });
    }
    return {
      notes: notes,
      count: function () { return count; },
      size: function () { return parts.length; },
      clear: function () { parts = []; last = null; warm = 0; },
      update: function (t, dt) {
        if (last === null || t < last - 0.05 || t > last + 1.5) seek(t); // 처음 · 되감기 · 건너뛰기
        else while (i < notes.length && notes[i].t <= t) {
          var q = notes[i++], n = 2 + Math.round(q.p * 2), x = 0.5 + (side = -side) * (0.1 + Math.random() * 0.32), y = 0.75 - q.p * 0.5;
          count++; warm = 1;
          while (n-- > 0) add(x + (Math.random() - 0.5) * 0.16, y + (Math.random() - 0.5) * 0.12, 4);
        }
        last = t;
        dt = Math.min(0.1, Math.max(0, dt));
        warm *= Math.exp(-dt * 1.4);
        if (!parts.length) while (parts.length < BASE) { add(Math.random(), Math.random(), 8); parts[parts.length - 1].life = Math.random() * 6; }
        else if (parts.length < BASE && Math.random() < dt * 5) add(Math.random(), Math.random() * 0.85, 8);
        parts = parts.filter(function (p) {
          p.life += dt;
          p.x += (p.vx + Math.sin(p.life * 0.7 + p.ph) * 0.012) * dt; // 바람에 살랑이며 천천히 내려앉음
          p.y += (p.vy + Math.cos(p.life * 0.5 + p.ph) * 0.01) * dt;
          return p.life < p.max;
        });
      },
      draw: function (ctx, x0, y0, w, h) {
        if (!parts.length) return;
        if (!sprites) sprites = make();
        var m = Math.min(w, h);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (var j = 0; j < parts.length; j++) {
          var p = parts[j], a = Math.min(1, p.life / 0.9, (p.max - p.life) / 1.6); // 스르르 켜졌다 스르르 꺼짐
          a *= 0.5 + 0.22 * Math.sin(p.life * 1.7 + p.ph) + 0.28 * warm;
          var z = Math.max(5, p.s * m * 1.5);
          ctx.globalAlpha = Math.max(0, Math.min(1, a));
          ctx.drawImage(sprites[p.c], x0 + w * p.x - z / 2, y0 + h * p.y - z / 2, z, z);
        }
        ctx.restore();
      }
    };
  };
})();
