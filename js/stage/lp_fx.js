/**
 * LP판 이펙트 (lp_fx) — 판이 생길 때 · 누를 때 · 도는 동안 · 사라질 때의 빛·불꽃 연출 (Canvas 2D, 그림 파일 없음)
 * 쓰기: var fx = GangsiLpFx.create();
 *   (hit · spin · vanish 의 마지막 c = "r,g,b" 를 주면 고리 · 불씨 · 불꽃 겉빛이 그 색으로)
 *   fx.appear(x, y, r)   가운데서 퍼지는 빛 + 반짝 (안으로 오므라드는 고리는 박자 안내와 헷갈려서 안 씀)
 *   fx.hit(x, y, r)      섬광 · 충격파 고리 2겹 · 4갈래 별빛 · 불꽃 줄기 터짐 · 불씨
 *   fx.spin(x, y, r, ang, speed, dt)  도는 동안: 테두리 금빛 잔상 고리 + 불꽃 + ♪ 음표 (매 프레임, 그리기 전에)
 *   fx.vanish(x, y, r)   안으로 빨려 들었다 퍽 — 별빛 · 레코드 조각
 *   fx.pang(x, y, r, c, strong)  보너스 한 칸 '팡!' (정박은 더 크게)
 *   fx.dust(x, y, c) · fx.node(x, y, r, c)  선 위 불씨 · 마디 빛 (보너스 그림용)
 *   fx.draw(ctx, dt)     매 프레임 (판들보다 나중에)
 */
(function () {
  var TAU = Math.PI * 2;

  // 둥근 빛 한 장을 미리 그려 두고 불씨·섬광에 돌려씀
  function glowSprite(rgb) {
    var c = document.createElement("canvas"), g = c.getContext("2d"), s = 64;
    c.width = c.height = s;
    var gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.18, "rgba(" + rgb + ",0.95)");
    gr.addColorStop(0.5, "rgba(" + rgb + ",0.28)");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return c;
  }

  function create() {
    var P = [], trails = [];
    var GOLD = glowSprite("255,190,80"), WHITE = glowSprite("220,235,255"), ROSE = glowSprite("255,120,90");
    function rnd(a, b) { return a + Math.random() * (b - a); }
    var sprites = {};
    function tint(c) { if (!c) return GOLD; if (!sprites[c]) sprites[c] = glowSprite(c); return sprites[c]; }
    function add(p) { P.push(p); if (P.length > 700) P.splice(0, P.length - 700); }

    // ── 알갱이 종류 ──
    function streak(x, y, ang, sp, life, hot, c) {  // 꼬리 달린 불꽃 줄기 (c = 겉빛 색)
      add({ k: "streak", x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, max: life, hot: hot, w: rnd(1, 2.2), c: c });
    }
    function ember(x, y, vx, vy, life, spr, size) {  // 반짝이며 떠도는 불씨
      add({ k: "ember", x: x, y: y, vx: vx, vy: vy, t: 0, max: life, spr: spr, size: size, tw: rnd(0, TAU), tws: rnd(10, 22) });
    }
    function ring(x, y, r0, r1, life, color, w) {   // 퍼지는 충격파 고리
      add({ k: "ring", x: x, y: y, r0: r0, r1: r1, t: 0, max: life, color: color, w: w });
    }
    function flash(x, y, r, life, spr) {            // 섬광
      add({ k: "flash", x: x, y: y, r: r, t: 0, max: life, spr: spr || WHITE });
    }
    function star(x, y, r, life, rot) {             // 4갈래 별빛 플레어
      add({ k: "star", x: x, y: y, r: r, t: 0, max: life, rot: rot || 0 });
    }
    function note(x, y) {                           // ♪ 음표가 흔들리며 떠오름
      add({ k: "note", x: x, y: y, vx: rnd(-20, 20), vy: rnd(-70, -40), t: 0, max: rnd(0.9, 1.4), ch: Math.random() < 0.5 ? "♪" : "♫", size: rnd(12, 19), ph: rnd(0, TAU) });
    }
    function shard(x, y, ang, sp) {                 // 검은 레코드 조각
      add({ k: "shard", x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 60, t: 0, max: rnd(0.6, 1), rot: rnd(0, TAU), vr: rnd(-14, 14), s: rnd(3, 7) });
    }
    function suck(x, y, r, life) {                  // 안으로 빨려드는 빛 고리
      add({ k: "suck", x: x, y: y, r: r, t: 0, max: life });
    }

    // ── 연출 묶음 ──
    function appear(x, y, r) {
      // 안으로 모여드는 고리는 박자 안내 고리(누를 때 알려 주는 것)와 헷갈려서 뺌 → 가운데서 퍼지는 빛 + 반짝이만
      flash(x, y, r * 1.6, 0.22, WHITE);
      for (var i = 0; i < 10; i++) { var a = rnd(0, TAU), d = r * rnd(0.3, 0.6); ember(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(a) * r * 2.2, Math.sin(a) * r * 2.2, 0.3, WHITE, rnd(5, 8)); }
      star(x, y, r * 1.1, 0.35, rnd(0, 1));
    }
    function hit(x, y, r, c) {
      flash(x, y, r * 3.2, 0.22, WHITE);
      flash(x, y, r * 2.2, 0.4, tint(c));
      ring(x, y, r * 0.9, r * 3.4, 0.45, c || "255,215,140", 5);
      ring(x, y, r * 0.8, r * 2.4, 0.3, "255,255,255", 3);
      star(x, y, r * 2.6, 0.38, Math.PI / 4);
      star(x, y, r * 1.6, 0.3, 0);
      for (var i = 0; i < 34; i++) streak(x + rnd(-3, 3), y + rnd(-3, 3), rnd(0, TAU), rnd(260, 620), rnd(0.25, 0.55), Math.random() < 0.35, c);
      for (i = 0; i < 22; i++) { var a = rnd(0, TAU), s = rnd(40, 160); ember(x, y, Math.cos(a) * s, Math.sin(a) * s - 40, rnd(0.7, 1.3), c ? tint(c) : (Math.random() < 0.7 ? GOLD : ROSE), rnd(6, 13)); }
      for (i = 0; i < 2; i++) note(x + rnd(-r, r) * 0.5, y - r * 0.6);
    }
    function spin(x, y, r, ang, speed, dt, c) {
      if (speed < 2) return;
      trails.push({ x: x, y: y, r: r, a: ang, sp: speed, t: 0, c: c || "255,200,110" });
      var n = speed * dt * 2.4;
      for (var i = 0; i < 4; i++) if (Math.random() < n) {
        var a = rnd(0, TAU), tx = -Math.sin(a), ty = Math.cos(a); // 도는 방향 = 접선
        var dir = Math.atan2(ty * 0.85 + Math.sin(a) * 0.4, tx * 0.85 + Math.cos(a) * 0.4);
        streak(x + Math.cos(a) * r, y + Math.sin(a) * r, dir, rnd(180, 380) + speed * 6, rnd(0.18, 0.38), Math.random() < 0.3, c);
      }
      if (Math.random() < n * 0.6) { var b = rnd(0, TAU); ember(x + Math.cos(b) * r, y + Math.sin(b) * r, rnd(-30, 30), rnd(-60, -20), rnd(0.5, 0.9), tint(c), rnd(5, 9)); }
      if (Math.random() < dt * 3.5) note(x + rnd(-r, r) * 0.6, y - r * 0.4);
    }
    function vanish(x, y, r, c) {
      suck(x, y, r * 2.2, 0.16);
      flash(x, y, r * 2.6, 0.3, tint(c));
      star(x, y, r * 3, 0.45, 0);
      star(x, y, r * 2, 0.4, Math.PI / 4);
      ring(x, y, r * 0.3, r * 2.8, 0.4, c || "255,240,200", 4);
      for (var i = 0; i < 12; i++) shard(x, y, rnd(0, TAU), rnd(90, 240));
      for (i = 0; i < 16; i++) { var a = rnd(0, TAU), s = rnd(30, 120); ember(x, y, Math.cos(a) * s, Math.sin(a) * s - 30, rnd(0.6, 1.1), WHITE, rnd(5, 10)); }
      for (i = 0; i < 18; i++) streak(x, y, rnd(0, TAU), rnd(200, 420), rnd(0.2, 0.4), true, c);
    }

    // ── 그리기 ──
    function drawStar(ctx, x, y, r, rot, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.globalAlpha = a;
      for (var i = 0; i < 2; i++) {
        ctx.rotate(Math.PI / 2 * i);
        var g = ctx.createLinearGradient(-r, 0, r, 0);
        g.addColorStop(0, "rgba(255,220,150,0)"); g.addColorStop(0.5, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,220,150,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(0, -r * 0.06, r, 0); ctx.quadraticCurveTo(0, r * 0.06, -r, 0); ctx.fill();
      }
      ctx.restore();
    }

    function draw(ctx, dt) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      // 도는 판 테두리 잔상: 금빛 호가 판을 따라 돎
      for (var j = trails.length - 1; j >= 0; j--) {
        var tr = trails[j];
        tr.t += dt;
        if (tr.t > 0.001) { trails.splice(j, 1); }
        var len = Math.min(TAU * 0.9, tr.sp * 0.09), hot = Math.min(1, tr.sp / 20);
        for (var q = 0; q < 3; q++) {
          var a0 = tr.a + q * TAU / 3;
          ctx.strokeStyle = "rgba(" + tr.c + "," + (0.55 * hot).toFixed(2) + ")"; ctx.lineWidth = tr.r * 0.1;
          ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r * 1.02, a0 - len / 3, a0); ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255," + (0.7 * hot).toFixed(2) + ")"; ctx.lineWidth = tr.r * 0.03;
          ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r * 1.02, a0 - len / 6, a0); ctx.stroke();
        }
      }
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i];
        p.t += dt;
        if (p.t >= p.max) { P.splice(i, 1); continue; }
        var u = p.t / p.max, k = 1 - u;
        if (p.k === "streak") {
          p.vx *= Math.exp(-dt * 2.6); p.vy = p.vy * Math.exp(-dt * 2.6) + 340 * dt;
          var ox = p.x - p.vx * 0.035, oy = p.y - p.vy * 0.035;
          p.x += p.vx * dt; p.y += p.vy * dt;
          ctx.strokeStyle = p.c ? "rgba(" + p.c + "," + (0.45 * k).toFixed(2) + ")" : p.hot ? "rgba(190,220,255," + (0.35 * k).toFixed(2) + ")" : "rgba(255,140,40," + (0.4 * k).toFixed(2) + ")";
          ctx.lineWidth = p.w * 3.2; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.strokeStyle = "rgba(255," + Math.round(200 + 55 * k) + "," + Math.round(120 + 135 * k) + "," + k.toFixed(2) + ")";
          ctx.lineWidth = p.w; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(p.x, p.y); ctx.stroke();
        } else if (p.k === "ember") {
          p.vx *= Math.exp(-dt * 1.8); p.vy = p.vy * Math.exp(-dt * 1.8) - 18 * dt; // 살짝 떠오름
          p.x += p.vx * dt; p.y += p.vy * dt;
          var tw = 0.55 + 0.45 * Math.sin(p.tw + p.t * p.tws), s = p.size * (0.6 + 0.4 * k);
          ctx.globalAlpha = k * tw; ctx.drawImage(p.spr, p.x - s, p.y - s, s * 2, s * 2); ctx.globalAlpha = 1;
        } else if (p.k === "ring") {
          var e = 1 - Math.pow(1 - u, 3), rr = p.r0 + (p.r1 - p.r0) * e;
          ctx.strokeStyle = "rgba(" + p.color + "," + (k * 0.9).toFixed(2) + ")"; ctx.lineWidth = Math.max(0.5, p.w * k);
          ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, TAU); ctx.stroke();
        } else if (p.k === "flash") {
          var fs = p.r * (0.6 + 0.4 * u);
          ctx.globalAlpha = k * k; ctx.drawImage(p.spr, p.x - fs, p.y - fs, fs * 2, fs * 2); ctx.globalAlpha = 1;
        } else if (p.k === "star") {
          var sr = p.r * (u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.75 * 0.6);
          drawStar(ctx, p.x, p.y, sr, p.rot + u * 0.6, k);
        } else if (p.k === "gather" || p.k === "suck") {
          var gr = p.r * (1 - Math.pow(u, 0.7));
          ctx.strokeStyle = "rgba(255,235,190," + (0.3 + 0.6 * u).toFixed(2) + ")"; ctx.lineWidth = 1.5 + 3 * u;
          ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, gr), 0, TAU); ctx.stroke();
        } else if (p.k === "note") {
          p.x += (p.vx + Math.sin(p.ph + p.t * 5) * 30) * dt; p.y += p.vy * dt;
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = Math.min(1, u * 6) * k;
          ctx.font = "bold " + p.size + "px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.shadowColor = "rgba(255,200,90,0.9)"; ctx.shadowBlur = 8;
          ctx.fillStyle = "#ffe6a8"; ctx.fillText(p.ch, p.x, p.y);
          ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.globalCompositeOperation = "lighter";
        } else if (p.k === "shard") {
          p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          ctx.globalCompositeOperation = "source-over";
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = k;
          ctx.fillStyle = "#15121a"; ctx.strokeStyle = "rgba(200,210,230,0.8)"; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(-p.s, -p.s * 0.4); ctx.lineTo(p.s, -p.s * 0.6); ctx.lineTo(p.s * 0.2, p.s * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore(); ctx.globalCompositeOperation = "lighter";
        }
      }
      ctx.restore();
    }

    // 선 위 불씨: 작은 불씨 하나 + 가끔 짧은 불꽃 (보너스 그림 선을 따라)
    function dust(x, y, c) {
      ember(x + rnd(-3, 3), y + rnd(-3, 3), rnd(-25, 25), rnd(-50, -10), rnd(0.4, 0.9), Math.random() < 0.6 ? tint(c) : WHITE, rnd(4, 9));
      if (Math.random() < 0.25) streak(x, y, rnd(0, TAU), rnd(80, 200), rnd(0.12, 0.25), true, c);
    }
    // 팡! 보너스 그림 한 칸마다 크게 터짐: 하얀 섬광 + 겹 충격파 + 사방 불꽃 + 파편
    function pang(x, y, r, c, strong) {
      var k = strong ? 1 : 0.7;
      flash(x, y, r * 4.2 * k, 0.18, WHITE);
      flash(x, y, r * 3 * k, 0.35, tint(c));
      ring(x, y, r * 0.5, r * 4.4 * k, 0.4, c || "255,215,140", 7);
      ring(x, y, r * 0.3, r * 3 * k, 0.28, "255,255,255", 4);
      if (strong) ring(x, y, r * 1.2, r * 6, 0.55, c || "255,215,140", 3);
      star(x, y, r * 3.4 * k, 0.32, Math.random() * Math.PI);
      for (var i = 0; i < (strong ? 40 : 26); i++) streak(x, y, rnd(0, TAU), rnd(320, 760) * k, rnd(0.2, 0.45), Math.random() < 0.4, c);
      for (i = 0; i < (strong ? 10 : 6); i++) shard(x, y, rnd(0, TAU), rnd(120, 300) * k);
      for (i = 0; i < 14; i++) { var a = rnd(0, TAU), s = rnd(60, 200) * k; ember(x, y, Math.cos(a) * s, Math.sin(a) * s - 40, rnd(0.5, 1), Math.random() < 0.6 ? tint(c) : WHITE, rnd(6, 12)); }
    }
    function node(x, y, r, c) { ring(x, y, r * 0.3, r * 1.6, 0.35, c || "255,240,200", 3); flash(x, y, r * 1.4, 0.25, tint(c)); }

    return { appear: appear, hit: hit, spin: spin, vanish: vanish, dust: dust, node: node, pang: pang, draw: draw, count: function () { return P.length; } };
  }

  window.GangsiLpFx = { create: create };
})();
