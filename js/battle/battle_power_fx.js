/**
 * 부적 대전 — 리듬 전투 연출 (battle_power_fx): 필살 컷인 · 속성 폭발 · 강공격 예고/방패 · 기세 오라 · 게이지
 * - battle_power.js 의 P.events 를 꺼내 그림으로, 소리는 전부 Web Audio 합성(파일 없음)
 * - 가볍게: 빛은 미리 만든 동그란 빛 그림을 겹쳐 씀 (shadowBlur 없음), 조각 수 상한 있음
 * battle_field.js 뒤에 불러온다 (B.draw 를 감쌈)
 */
(function () {
  var L = window.GangsiLab, S = L.stage, B = S.battle, P = B.pw, E = B.ELEMENTS;
  if (!P) return;
  var TAU = Math.PI * 2, last = 0;
  var bits = [], pillars = [], rings = [], cut = null, shield = 0, shieldBreak = 0, warnT = 0, beam = 0, tint = null, hint = {};

  // ---------- 빛 그림 ----------
  var glows = {};
  function glow(color) {
    if (glows[color]) return glows[color];
    var c = document.createElement("canvas"), g = c.getContext("2d"), n = parseInt(color.slice(1), 16);
    c.width = c.height = 64;
    var rgb = (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(" + rgb + ",0.85)"); gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (glows[color] = c);
  }
  function lit(ctx, color, x, y, r, a) {
    if (a <= 0 || r <= 0) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(glow(color), x - r, y - r, r * 2, r * 2);
  }
  function label(ctx, s, x, y, size, color, align) {
    ctx.font = "900 " + Math.round(size) + "px sans-serif";
    ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, size * 0.2); ctx.strokeStyle = "rgba(0,0,0,0.8)"; ctx.strokeText(s, x, y);
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }

  // ---------- 소리 ----------
  function tone(f0, f1, dur, vol, type, when) {
    var c = L.audio && L.audio.getContext && L.audio.getContext();
    if (!c || c.state !== "running") return;
    var t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(L.audio.getMaster()); o.start(t); o.stop(t + dur + 0.02);
  }
  function whoosh(p) { try { if (L.sfx && L.sfx.whoosh) L.sfx.whoosh(p); } catch (e) {} }
  var SND = {
    ready: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.22, 0.1, "triangle", i * 0.06); }); },
    warn: function () { tone(180, 110, 0.35, 0.22, "sawtooth"); tone(180, 110, 0.35, 0.22, "sawtooth", 0.4); },
    block: function () { tone(1400, 900, 0.12, 0.12, "triangle"); tone(2100, 1600, 0.09, 0.06, "sine"); },
    counter: function () { tone(300, 1500, 0.22, 0.14, "triangle"); whoosh(1.2); },
    ult: function () { tone(90, 700, 0.5, 0.16, "sawtooth"); tone(180, 1400, 0.5, 0.08, "triangle"); },
    react: function () { tone(660, 1320, 0.16, 0.12, "triangle"); tone(990, 1980, 0.2, 0.07, "sine", 0.05); }
  };

  // 처음 겪을 때 한 번만 나오는 짧은 설명 (판마다 X, 이 기기에서 처음 두 번)
  function tip(id, msg, color) {
    if (hint[id]) return;
    hint[id] = 1;
    try {
      var k = "gangsi.bt." + id, n = +(localStorage.getItem(k) || 0);
      if (n >= 2) return;
      localStorage.setItem(k, n + 1);
    } catch (e) {}
    B.banner(msg, color || "#bfefff");
  }

  function spray(x, y, color, n, sp, up, g) {
    for (var i = 0; i < n && bits.length < 160; i++) {
      var a = Math.random() * TAU, v = sp * (0.3 + Math.random() * 0.7);
      bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), g: g || 0, life: 0, max: 0.4 + Math.random() * 0.5, r: 4 + Math.random() * 9, c: color });
    }
  }

  function eat(G) {
    while (P.events.length) {
      var e = P.events.shift(), foeY = G.gy - G.ih * 0.55, px = B.px && B.px.on; // px = 도트 전장: 소리와 글씨만 여기서, 그림은 battle_px.js
      if (px) B.px.power(e);
      if (e.type === "ready") { SND.ready(); tip("ready", "필살 준비! GREAT 이상이면 발동", "#ffd457"); rings.push({ x: G.mx, y: G.gy, c: "#ffd457", life: 0 }); }
      else if (e.type === "ult") { SND.ult(); if (!px) cut = { life: 0, name: e.name, el: e.el, dur: e.dur }; }
      else if (e.type === "strike") {
        var c = E[e.el].color;
        pillars.push({ x: G.ax + (e.i - 1.5) * G.ih * 0.22 * (G.right ? 1 : -1), el: e.el, life: 0, big: e.i === 3, seed: Math.random() * 9 });
        spray(G.ax, foeY, c, e.i === 3 ? 26 : 12, G.ih * 1.6, G.ih * 0.5, G.ih * 2);
        B.impact(G.ax, foeY, c, e.i === 3);
        tint = { c: c, life: 0 };
        whoosh(e.i === 3 ? 1.6 : 0.8);
      } else if (e.type === "react") {
        SND.react(); B.banner(e.name + "! " + e.desc, E[e.el].color);
        spray(G.ax, foeY, E[e.el].color, 18, G.ih * 1.3, G.ih * 0.3, G.ih);
        rings.push({ x: G.ax, y: G.gy, c: E[e.el].color, life: 0 });
      } else if (e.type === "warn") { SND.warn(); warnT = 0.9; tip("warn", "3번 잘 맞히면 막고 반격!", "#8fd8ff"); }
      else if (e.type === "guard") { if (e.ok || e.half) { SND.block(); shield = 0.35; } }
      else if (e.type === "counter") { SND.counter(); beam = 0.45; B.banner("완벽 방어 → 반격!", "#8fd8ff"); B.impact(G.ax, foeY, "#8fd8ff", true); }
      else if (e.type === "heavy") { shieldBreak = 0.5; B.impact(G.mx, foeY, "#ff4a4a", true); B.banner(e.pt >= 2 ? "막아 냈다! 피해 줄임" : "강공격을 맞았다!", e.pt >= 2 ? "#8fd8ff" : "#ff6a5a"); }
    }
  }

  // ---------- 필살: 속성 기둥 ----------
  function pillar(ctx, p, G, dt) {
    p.life += dt;
    var d = p.big ? 0.55 : 0.4, k = p.life / d;
    if (k >= 1) return false;
    var h = G.ih * (p.big ? 2.3 : 1.7), w = G.ih * (p.big ? 0.34 : 0.22), c = E[p.el].color, up = Math.min(1, k * 4), a = 1 - k, i;
    if (p.el === "ice") { // 얼음 송곳이 땅에서 솟음
      ctx.globalAlpha = Math.min(1, a * 1.6);
      for (i = -2; i <= 2; i++) {
        var hh = h * (0.75 - Math.abs(i) * 0.17) * up, bx = p.x + i * w * 0.55;
        ctx.fillStyle = i % 2 ? "#bff2ff" : "#eafcff";
        ctx.beginPath(); ctx.moveTo(bx - w * 0.3, G.gy); ctx.lineTo(bx + i * w * 0.18, G.gy - hh); ctx.lineTo(bx + w * 0.3, G.gy); ctx.fill();
        ctx.fillStyle = "rgba(70,170,230,0.45)";
        ctx.beginPath(); ctx.moveTo(bx, G.gy); ctx.lineTo(bx + i * w * 0.18, G.gy - hh); ctx.lineTo(bx + w * 0.3, G.gy); ctx.fill();
      }
      lit(ctx, c, p.x, G.gy - h * 0.3, h * 0.5, a * 0.6);
    } else if (p.el === "sleep") { // 달빛 물결
      lit(ctx, c, p.x, G.gy - G.ih * 0.7, G.ih * (0.4 + k), a);
      ctx.strokeStyle = "#e9dcff"; ctx.globalAlpha = a;
      for (i = 0; i < 3; i++) { ctx.lineWidth = 5 * a; ctx.beginPath(); ctx.arc(p.x, G.gy - G.ih * 0.7, G.ih * (0.15 + k * 0.7 + i * 0.14), 0, TAU); ctx.stroke(); }
    } else { // 불기둥 · 홍련(꽃잎처럼 휘는 불)
      ctx.globalCompositeOperation = "lighter";
      for (i = 0; i < 11; i++) {
        var f = i / 10, wob = Math.sin(p.seed + f * 7 + p.life * 26) * w * (p.el === "burn" ? 1 : 0.45);
        lit(ctx, i % 3 ? c : "#ffd457", p.x + wob, G.gy - h * f * up, w * (1.5 - f), a * (1.1 - f * 0.6));
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.globalAlpha = 1;
    return true;
  }

  // ---------- 필살 컷인: 비스듬한 먹 띠 + 이단 얼굴 + 기술 이름 ----------
  var face = new Image(); face.src = "./assets/chars/kim_idan_portrait.webp?v=1";
  function cutin(ctx, r, G, dt) {
    cut.life += dt;
    var k = cut.life / cut.dur;
    if (k >= 1) { cut = null; return; }
    var a = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1, c = E[cut.el].color, bh = Math.min(r.h * 0.26, 170), y = r.y + r.h * 0.5;
    var dir = G.right ? 1 : -1, slide = (1 - Math.min(1, k * 5)) * r.w * 0.6 * dir;
    ctx.save();
    ctx.globalAlpha = a * 0.55; ctx.fillStyle = "#05060a"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.globalAlpha = a;
    ctx.translate(r.x + r.w / 2 + slide, y); ctx.rotate(-0.07 * dir);
    ctx.fillStyle = "#0b0d14"; ctx.fillRect(-r.w, -bh / 2, r.w * 2, bh);
    ctx.fillStyle = c; ctx.fillRect(-r.w, -bh / 2 - 5, r.w * 2, 5); ctx.fillRect(-r.w, bh / 2, r.w * 2, 5);
    ctx.globalAlpha = a * 0.35; // 속도선
    for (var i = 0; i < 9; i++) { var ly = -bh / 2 + bh * ((i * 0.37) % 1), lx = ((i * 211 + cut.life * 1900) % (r.w * 1.6)) - r.w * 0.8; ctx.fillRect(-lx * dir, ly, r.w * 0.25, 2); }
    ctx.globalAlpha = a;
    var fx = r.w * 0.29 * dir;
    lit(ctx, c, fx, 0, bh * 0.8, a * 0.8); ctx.globalAlpha = a;
    if (face.complete && face.naturalWidth) {
      ctx.save(); ctx.beginPath(); ctx.arc(fx, 0, bh * 0.44, 0, TAU); ctx.clip();
      ctx.drawImage(face, 0, 0, face.naturalWidth, face.naturalWidth, fx - bh * 0.46, -bh * 0.46, bh * 0.92, bh * 0.92); ctx.restore();
      ctx.strokeStyle = "#ffd457"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(fx, 0, bh * 0.44, 0, TAU); ctx.stroke();
    }
    var size = Math.min(bh * 0.3, r.w * 0.082);
    label(ctx, "필살 부적", -r.w * 0.13 * dir, -size * 0.85, size * 0.5, "#ffd457");
    label(ctx, cut.name, -r.w * 0.13 * dir, size * 0.15, size, "#ffffff");
    ctx.restore();
  }

  // ---------- 강공격 예고: 붉은 기운 + 조여드는 고리 + 막은 수 ----------
  function guardFx(ctx, r, G, t, ui, lean) {
    var g = P.guard; if (!g) return;
    var pulse = 0.5 + 0.5 * Math.sin(t * 9), foeY = G.gy - G.ih * 0.55, left = Math.max(0, (g.until - t) / (g.until - g.from));
    if (!lean) {
      lit(ctx, "#ff2f2f", G.ax, foeY, G.ih * (0.75 + 0.12 * pulse), 0.55); ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(255,80,70,0.9)"; ctx.lineWidth = 3 * ui;
      ctx.beginPath(); ctx.arc(G.ax, foeY, G.ih * (0.35 + left * 0.75), 0, TAU); ctx.stroke();
    }
    // 위에 뜨는 안내: 강공격! ● ● ○
    var cy = r.y + r.h * 0.42 - 36 * ui, cx = r.x + r.w * (G.right ? 0.36 : 0.64), w = 184 * ui, h = 34 * ui, i;
    ctx.fillStyle = "rgba(40,6,8,0.86)"; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.strokeStyle = "#ff5a4a"; ctx.lineWidth = 2; ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
    label(ctx, "강공격 막기", cx - w * 0.17, cy, 15 * ui, "#ffd9c8");
    for (i = 0; i < B.GUARD; i++) {
      var x = cx + w * 0.23 + (i - 0.5) * 21 * ui, got = g.got[i];
      ctx.beginPath(); ctx.arc(x, cy, 7.5 * ui, 0, TAU);
      ctx.fillStyle = !got ? "rgba(255,255,255,0.14)" : got === "MISS" ? "#7a2620" : got === "GOOD" ? "#d9a441" : "#6fd0ff";
      ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      if (got === "MISS") label(ctx, "✕", x, cy, 10 * ui, "#fff");
    }
    if (lean) return;
    // 내 앞의 부적 방패: 막은 만큼 뚜렷해짐
    var ok = g.got.filter(function (x) { return x !== "MISS"; }).length;
    hex(ctx, G, 0.25 + 0.25 * ok + (shield > 0 ? 0.3 : 0), "#6fd0ff");
  }
  function hex(ctx, G, a, c) {
    var x = G.mx + G.ih * 0.42 * (G.right ? -1 : 1), y = G.gy - G.ih * 0.55, R = G.ih * 0.5, i;
    ctx.globalAlpha = Math.min(0.95, a); ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath();
    for (i = 0; i < 6; i++) ctx.lineTo(x + Math.cos(i * TAU / 6 + Math.PI / 6) * R * 0.45, y + Math.sin(i * TAU / 6 + Math.PI / 6) * R);
    ctx.closePath(); ctx.stroke();
    ctx.globalAlpha *= 0.25; ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = 1;
  }

  // ---------- 기세 오라 (콤보가 높을수록 부대 발밑이 박자에 맞춰 빛남) ----------
  function aura(ctx, G, bounce) {
    var lv = P.combo >= 40 ? 3 : P.combo >= 20 ? 2 : P.combo >= 10 ? 1 : 0;
    if (!lv && !P.ready) return;
    var c = P.ready ? "#ffd457" : E[B.me.feel].color;
    ctx.globalCompositeOperation = "lighter";
    lit(ctx, c, G.mx, G.gy - G.ih * 0.4, G.ih * (0.6 + 0.12 * lv + 0.16 * bounce), 0.28 + 0.1 * lv + 0.25 * bounce);
    B.me.units.forEach(function (u) { if (u._x !== undefined) lit(ctx, c, u._x, u._top + G.uh, G.uh * (0.32 + 0.08 * lv + 0.15 * bounce), 0.25 + 0.4 * bounce); });
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  }

  // ---------- 게이지 (내 릴 바로 아래) ----------
  function gauge(ctx, r, G, t, ui, bounce) {
    ctx.save(); ctx.scale(ui, ui);
    var q = { x: r.x / ui, y: r.y / ui, w: r.w / ui }, cs = Math.min(38, q.w * 0.075), w = Math.max(96, cs * 3 + 8), h = 11;
    var x = G.right ? q.x + q.w * 0.96 - w : q.x + q.w * 0.04, y = q.y + 76 + 32 + cs + 8, v = P.ready ? 1 : P.gauge / 100;
    ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = P.ready ? (Math.sin(t * 12) > 0 ? "#fff3b0" : "#ffc93a") : "#d99a2a";
    ctx.fillRect(G.right ? x + w * (1 - v) : x, y, w * v, h);
    ctx.strokeStyle = P.ready ? "#fff" : "#8c7444"; ctx.lineWidth = 1.5; ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    if (P.ready) lit(ctx, "#ffd457", x + w / 2, y + h / 2, 40 + 14 * bounce, 0.35 + 0.3 * bounce);
    ctx.globalAlpha = 1;
    label(ctx, P.ready ? "필살 준비!" : "필살", x + w / 2, y + h / 2 + 0.5, 10, "#fff");
    var lv = P.combo >= 40 ? 15 : P.combo >= 20 ? 10 : P.combo >= 10 ? 5 : 0;
    if (lv) label(ctx, "기세 +" + lv + "%", G.right ? x + w : x, y + h + 11, 11, "#ffe08a", G.right ? "right" : "left");
    ctx.restore();
  }

  // 도트 전장: 붉은 테두리 · 막은 수 · 게이지만 (나머지는 battle_px.js 가 도트로)
  function lean(ctx, t, r, bounce, G, dt, ui) {
    pillars = []; bits = []; rings = []; tint = null; beam = shield = shieldBreak = 0;
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    if (warnT > 0) { warnT -= dt; ctx.globalAlpha = Math.abs(Math.sin(warnT * 7)) * 0.8; ctx.strokeStyle = "#ff3020"; ctx.lineWidth = 14 * ui; ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; }
    guardFx(ctx, r, G, t, ui, true); ctx.restore();
    if (!B.result) gauge(ctx, r, G, t, ui, bounce);
  }

  var base = B.draw;
  B.draw = function (ctx, t, r, bounce) {
    base(ctx, t, r, bounce);
    var G = B.geo; if (!G) return;
    var now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), ui = window.GangsiFit ? window.GangsiFit.k : 1, i;
    last = now;
    eat(G);
    if (B.px && B.px.on) return lean(ctx, t, r, bounce, G, dt, ui);
    ctx.save();
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    aura(ctx, G, bounce);
    pillars = pillars.filter(function (p) { return pillar(ctx, p, G, dt); });
    ctx.globalCompositeOperation = "lighter";
    for (i = bits.length - 1; i >= 0; i--) {
      var b = bits[i]; b.life += dt;
      if (b.life >= b.max) { bits.splice(i, 1); continue; }
      b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      lit(ctx, b.c, b.x, b.y, b.r * ui, 1 - b.life / b.max);
    }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    for (i = rings.length - 1; i >= 0; i--) {
      var q = rings[i]; q.life += dt * 2;
      if (q.life >= 1) { rings.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - q.life; ctx.strokeStyle = q.c; ctx.lineWidth = 6 * (1 - q.life);
      ctx.beginPath(); ctx.ellipse(q.x, q.y, G.ih * (0.2 + q.life), G.ih * (0.06 + q.life * 0.28), 0, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (tint) { tint.life += dt * 5; if (tint.life >= 1) tint = null; else { ctx.globalAlpha = 0.28 * (1 - tint.life); ctx.fillStyle = tint.c; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1; } }
    if (warnT > 0) { // 붉은 테두리 두 번 번쩍
      warnT -= dt; ctx.globalAlpha = Math.max(0, Math.abs(Math.sin(warnT * 7))) * 0.8; ctx.strokeStyle = "#ff3020"; ctx.lineWidth = 14 * ui; ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
    }
    if (shield > 0) shield -= dt;
    guardFx(ctx, r, G, t, ui);
    if (beam > 0) { // 반격 광선
      beam -= dt; var k = Math.max(0, beam / 0.45), y = G.gy - G.ih * 0.55;
      ctx.globalAlpha = k; ctx.lineCap = "round"; ctx.strokeStyle = "#6fd0ff"; ctx.lineWidth = G.ih * 0.3 * k; ctx.beginPath(); ctx.moveTo(G.mx, y); ctx.lineTo(G.ax, y); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = G.ih * 0.12 * k; ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (shieldBreak > 0) { shieldBreak -= dt; hex(ctx, G, shieldBreak * 1.5, "#ff6a5a"); }
    if (cut) cutin(ctx, r, G, dt);
    ctx.restore();
    if (!B.result) gauge(ctx, r, G, t, ui, bounce);
  };
  B.fxReset = function () { bits = []; pillars = []; rings = []; cut = null; tint = null; beam = shield = shieldBreak = warnT = 0; hint = {}; };
})();
