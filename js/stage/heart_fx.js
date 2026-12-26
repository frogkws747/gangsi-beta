/**
 * 선율 하트 (heart_fx) — 노래 선율의 음마다 분홍 하트와 별가루가 퍼진다
 * - GangsiHearts(곡id) → { update(노래 시각, 지난 초), draw(ctx, x, y, w, h), clear() }
 * - 음이 높으면 위쪽, 낮으면 아래쪽에서 퍼짐. 노래가 쉬는 동안에는 박자마다 작게 퍼짐
 * - 쓰는 곳: 연주 화면 배경(stage_scenery.js · scenery.hearts) · 마을 대화 컷신(cut_fx.js)
 * 그림(하트·별)은 한 번만 그려 두고 찍어 쓴다(폰에서도 가볍게)
 */
(function () {
  var MAX = 230, PINK = ["#ff8fc0", "#ff6fa8", "#ffb3d4", "#ff9ecf"], DUST = ["#ffd95e", "#ff9fd0", "#ffffff", "#ffc23d"];
  var sprites = null;
  function sprite(size, paint) {
    var c = document.createElement("canvas"); c.width = c.height = size;
    var g = c.getContext("2d"); g.translate(size / 2, size / 2); paint(g, size); return c;
  }
  function glow(g, s, col, a) {
    var r = g.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    r.addColorStop(0, col); r.addColorStop(1, "rgba(255,160,205,0)");
    g.globalAlpha = a; g.fillStyle = r; g.fillRect(-s / 2, -s / 2, s, s); g.globalAlpha = 1;
  }
  function make() {
    return {
      heart: PINK.map(function (col) {
        return sprite(72, function (g, s) {
          glow(g, s, col, 0.4);
          var r = 17;
          g.beginPath(); g.moveTo(0, r);
          g.bezierCurveTo(-r * 1.7, -r * 0.1, -r * 0.95, -r * 1.35, 0, -r * 0.45);
          g.bezierCurveTo(r * 0.95, -r * 1.35, r * 1.7, -r * 0.1, 0, r);
          g.fillStyle = col; g.fill();
          g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 1.6; g.stroke();
          g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.ellipse(-r * 0.48, -r * 0.42, 3.6, 2.4, -0.6, 0, 6.3); g.fill();
        });
      }),
      dust: DUST.map(function (col) {
        return sprite(40, function (g, s) {
          glow(g, s, col, 0.75);
          g.fillStyle = col; g.beginPath();
          for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, r = k % 2 ? 2.4 : 13; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
          g.closePath(); g.fill();
        });
      })
    };
  }
  function parse(text) {
    var t = 0;
    return (text || "").split(" ").filter(Boolean).map(function (w) { t += parseInt(w.slice(0, -1), 16); return { t: t / 50, p: +w.slice(-1) / 9 }; });
  }
  window.GangsiHearts = function (songId) {
    var S = window.GangsiLab && window.GangsiLab.stage, song = S && S.SONGS && S.SONGS[songId];
    var notes = parse(S && S.MELODY && S.MELODY[songId]), beat = 60 / (song ? song.bpm : 72), f0 = song ? song.firstBeatSec : 0;
    var parts = [], last = null, i = 0, side = 1, count = 0;
    function seek(t) { i = 0; while (i < notes.length && notes[i].t <= t) i++; }
    function add(kind, x, y, sp, size, life) {
      if (parts.length >= MAX) parts.shift();
      var a = Math.random() * 6.283, v = sp * (0.35 + Math.random() * 0.65);
      parts.push({ k: kind, c: Math.floor(Math.random() * 4), x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: size * (0.7 + Math.random() * 0.6), life: 0, max: life * (0.75 + Math.random() * 0.5), ph: Math.random() * 6.28 });
    }
    // x, y 는 0~1 (화면 비율). power 0~1
    function burst(x, y, power) {
      var n = 3 + Math.round(power * 4), d = 8 + Math.round(power * 12), j;
      for (j = 0; j < n; j++) add("heart", x, y, 0.42 + 0.25 * power, 0.05 + 0.025 * power, 2.1);
      for (j = 0; j < d; j++) add("dust", x, y, 0.6 + 0.4 * power, 0.042, 1.9);
    }
    return {
      notes: notes,
      count: function () { return count; },
      clear: function () { parts = []; last = null; },
      update: function (t, dt) {
        if (last === null || t < last - 0.05 || t > last + 1.5) seek(t); // 처음 · 되감기 · 건너뛰기
        else {
          while (i < notes.length && notes[i].t <= t) {
            var q = notes[i++];
            side = -side; count++;
            burst(0.5 + side * (0.14 + Math.random() * 0.26), 0.8 - q.p * 0.55, 0.4 + q.p * 0.6);
          }
          // 노래가 쉬는 동안(앞뒤 음이 1.2초 넘게 멀 때) 박자마다 작게
          var b = Math.floor((t - f0) / beat);
          if (b !== Math.floor((last - f0) / beat) && (!i || t - notes[i - 1].t > 1.2) && (i >= notes.length || notes[i].t - t > 0.5)) burst(0.15 + Math.random() * 0.7, 0.3 + Math.random() * 0.45, 0.1);
        }
        last = t;
        dt = Math.min(0.1, Math.max(0, dt));
        var drag = Math.exp(-dt * 2.2);
        parts = parts.filter(function (p) {
          p.life += dt; p.vx *= drag; p.vy *= drag;
          p.x += (p.vx + Math.sin(p.life * 3 + p.ph) * 0.03) * dt;
          p.y += (p.vy - (p.k === "heart" ? 0.07 : 0.015)) * dt; // 하트는 둥실 위로
          return p.life < p.max;
        });
      },
      draw: function (ctx, x0, y0, w, h) {
        if (!parts.length) return;
        if (!sprites) sprites = make();
        var m = Math.min(w, h);
        ctx.save();
        for (var j = 0; j < parts.length; j++) {
          var p = parts[j], k = p.life / p.max, a = k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88;
          if (p.k === "dust") a *= 0.55 + 0.45 * Math.sin(p.life * 11 + p.ph);
          var z = p.s * m * 2.1 * (k < 0.12 ? 0.5 + k / 0.24 : 1), px = x0 + w * p.x, py = y0 + h * p.y;
          ctx.globalAlpha = Math.max(0, Math.min(1, a * 0.95));
          if (p.k === "heart") {
            var r = Math.sin(p.life * 2.4 + p.ph) * 0.3, co = Math.cos(r), si = Math.sin(r);
            ctx.save(); ctx.translate(px, py); ctx.transform(co, si, -si, co, 0, 0); ctx.drawImage(sprites.heart[p.c], -z / 2, -z / 2, z, z); ctx.restore();
          } else ctx.drawImage(sprites.dust[p.c], px - z / 2, py - z / 2, z, z);
        }
        ctx.restore();
      }
    };
  };
})();
