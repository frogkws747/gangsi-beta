/**
 * 이계 (hunt_px) — 명상수련의 도트 세상: 이단 · 동료 · 사념체 · 본체 · 혼 조각 · 장비
 * - 바닥 · 석등 · 담장 · 석상은 hunt_pxland.js
 * - 언덕 위에 선 것은 그 높이만큼 들어 그리고, 앞 언덕에 가린 곳은 잘라 냄 (hunt_hill.js)
 * - hunt_draw.js 의 world() 가 불러 씀. 판정 · 피해 · 자리는 하나도 안 건드리고 그림만 그림
 * - 도트 한 칸 = 세상 1.5칸쯤 (화면 점의 정수배가 되게 조금 맞춤)
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, A = P.art, TAU = Math.PI * 2, cv = null, Z = 3, ICON = {}, rgbs = {};
  function ax(x) { return Math.round(x / P.U) + P.ox; }
  function ay(y) { return Math.round(y / P.U) + P.oy; }
  function rgb(hex) { if (rgbs[hex]) return rgbs[hex]; var n = parseInt(hex.slice(1), 16); return (rgbs[hex] = (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255)); }

  // 도트 한 칸 = 화면 점의 정수배가 되게 그림판의 촘촘함을 맞춤. native = 화면 점과 1:1 인 기기(컴퓨터 등)는 거의 맞으면 그대로 두어 글씨가 또렷하게
  P.fit = function (S, dpr, native) { var t = S * dpr * 1.5, z = Math.max(1, Math.round(t)); if (native && Math.abs(z / t - 1) <= 0.13) return dpr; if (native) z = Math.ceil(t); return z / (S * 1.5); };
  function resize(w, h, dpr, S) {
    Z = Math.max(1, Math.round(S * dpr * 1.5)); P.U = Z / (S * dpr); var lw = Math.ceil(w * dpr / Z) + 4, lh = Math.ceil(h * dpr / Z) + 4; lw += lw & 1; lh += lh & 1;
    if (!cv) { cv = document.createElement("canvas"); P.q = cv.getContext("2d", { alpha: false }); }
    if (cv.width !== lw || cv.height !== lh) { cv.width = lw; cv.height = lh; } P.w = lw; P.h = lh; P.q.imageSmoothingEnabled = false;
  }

  function edge() { // 가장자리 어둠 (계단처럼)
    var w = P.w, h = P.h; P.q.drawImage(P.paint("edge" + w + "x" + h, w, h, function (g) {
      var I = g.createImageData(w, h), d = I.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], x, y, i = 0;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++, i += 4) { var v = Math.hypot((x - w / 2) / (w * 0.74), (y - h / 2) / (h * 0.64)), a = Math.floor(Math.max(0, Math.min(1, (v - 0.5) / 0.5)) * 5 + B[(y & 3) * 4 + (x & 3)] / 16) / 5; d[i] = 6; d[i + 1] = 3; d[i + 2] = 16; d[i + 3] = Math.min(1, a) * 165; }
      g.putImageData(I, 0, 0);
    }), 0, 0);
  }
  function ring(W) { // 이단 발밑의 의식 진: 단의 빛깔로 천천히 돎
    var i = Math.floor(W.t * 0.25 / TAU * 96) % 96, k = P.paint("ring" + W.st.c + i, 132, 108, function (g) { var m = P.ramp(W.st.c); g.fillStyle = m[3]; P.ring(g, 66, 54, 60, 62, 0.8); g.fillStyle = m[2]; P.ring(g, 66, 54, 40, 41, 0.8); g.fillStyle = m[4]; P.gua(g, 66, 54, 45, 5, 8, i / 96 * TAU, 0.8, 2); });
    P.q.globalAlpha = 0.26 + Math.round(W.pulse * 3) / 3 * 0.32; P.q.drawImage(k, ax(W.x) - 66, ay(W.y - 4) - 54); P.q.globalAlpha = 1;
  }

  // ---------- 몸들 ----------
  function pick(W, f) { // 어떤 그림을 쓰나: [장, 이름, 뒤집기]
    var foe = f.foe, th = foe.low ? null : X.THOUGHT[foe.id], half = f.kind === "big" && f.hp < f.max * 0.5, pre = f.kind === "big" ? "g_" : "s_";
    if (f.mob) return H.seal.look(f);
    if (f.boss) return [P.sheetOf(foe), "b_" + (H.cage.ram(f) ? "action2" : f.act ? (f.skill ? "action2" : "action") : f.face || "front"), false];
    if (f.mini) return ["lw_" + foe.id + "_mini", f.act ? "action" : f.face || "front", false];
    if (th) return [P.sheetOf(foe), pre + (half ? "rage" : f.near ? "attack" : W.phaseBeat < 0.45 ? "move" : "float"), !!f.right];
    return [P.sheetOf(foe), pre + (f.near || half ? "action" : f.face || "front"), false];
  }
  function out(f) { // 작은 적이 화면에서 완전히 벗어났나 (그림 · 빛 · 불꽃까지 넉넉히)
    if (f.boss || f.mob) return false; var x = ax(f.x), y = ay(f.y) - Math.round(f.hz || 0), r = Math.ceil(f.h * 1.3 / P.U) + 30; return x < -r || x > P.w + r || y < -r || y > P.h + r + Math.ceil(f.h / P.U);
  }
  function drawFoe(W, f) {
    var k = f.px = pick(W, f), g = P.q, x = ax(f.x), y = ay(f.y), wisp = !f.boss && !f.mini, c = f.mini ? rgb(f.foe.color) : W.st.tier ? W.st.c : X.THOUGHT[f.foe.id] && wisp ? X.THOUGHT[f.foe.id] : rgb(f.foe.color); f.foe.rgb = rgb(f.foe.color);
    var lift = Math.round((wisp ? 5 + Math.sin(W.t * 3 + f.ph) * 3 : f.boss ? 4 + Math.sin(W.t * 2) * 3 : Math.abs(Math.sin(Math.min(1, W.phaseBeat * 1.6) * Math.PI)) * f.h * 0.14) / P.U) + Math.round(f.fly || 0), hu = Math.max(0, f.flash) / 0.12 * (f.boss ? 0.09 : 0.26), sq = W.pulse * 0.07, o = { flip: k[2], sx: f.flash > 0 ? 1 + hu : 1 - sq, sy: f.flash > 0 ? 1 - hu * 0.7 : 1 + sq };
    if (H.cage.holds(f)) x += H.cage.wave(f); else if (f.bind || f.stop > 0) x += Math.floor(W.t * 40 + f.ph) % 2 ? 1 : -1; // 굳은 채 부르르
    P.shadow(x, y, Math.round(f.r * 0.85 / P.U)); P.light(c, x, ay(f.y - f.h * 0.45), f.h * (f.boss ? 0.8 : 0.66) / P.U, (f.boss ? 0.42 : 0.36) + W.st.tier * 0.02);
    if (f.mob) H.seal.aura(f, x, y);
    if (f.born < 0.34) { g.globalAlpha = f.born < 0.12 ? 0.35 : f.born < 0.24 ? 0.65 : 0.85; }
    o.lit = !f.boss && !f.mob; P.chr(k[0], k[1], x, y - lift, o); if (f.mob) H.seal.shade(k, x, y - lift, o);
    var t = f.slow > W.t ? "#7fdcff" : f.burn > W.t ? "#ff7a30" : f.haste > W.t ? "#ffe08a" : f.quick ? "rgb(" + W.st.c + ")" : "";
    if (f.flash > 0) { o.c = "#fff"; g.globalAlpha = f.flash > 0.04 ? 1 : 0.5; P.chr(k[0], k[1], x, y - lift, o); } else if (t) { o.c = t; g.globalAlpha = 0.3; P.chr(k[0], k[1], x, y - lift, o); }
    g.globalAlpha = 1; var ph = Math.floor(f.ph * 3), hw = f.boss ? 20 : f.kind === "big" ? 12 : 8;
    if (f.burn > W.t) { P.fx("burn", P.loop("burn", W.t + ph, 12), x - hw, y + 1, true, f.boss ? 1.5 : 1); P.fx("burn", P.loop("burn", W.t + ph + 0.3, 12), x + hw, y + 3, true, f.boss ? 1.5 : 1); }
    if (f.slow > W.t + 0.35) P.fx("frozen", P.loop("frozen", W.t + ph, 5), x, y + 4, true, f.boss ? 2 : 1);
    if (f.el && f.el.bolt > W.t + 2.4) P.fx("stun", P.loop("stun", W.t + ph, 12), x, y - Math.round(f.h * 0.8 / P.U));
    if (f.boss) H.boss.over(f, x, y - lift);
    if (f.bind) tag(W, f, x, y - lift - Math.round(f.h * 0.5 / P.U));
    if (f.mob) bar(x, y + 6, 46, f.hp / f.max, "#ff5a4a"); else if ((f.kind === "big" || f.mini) && f.hp < f.max) bar(x, y + 4, 28, f.hp / f.max, f.foe.color);
  }
  function tag(W, f, x, y) { // 누르는 동안 닿은 적에게 붙는 부적
    var z = f.boss ? 2 : 1, k = P.paint("tag", 11, 17, function (g) { [["#3a1a08", 0, 0, 11, 17], ["#ffd86a", 1, 1, 9, 15], ["#fff2b8", 1, 1, 9, 2], ["#e0a83a", 1, 14, 9, 2], ["#c2281f", 5, 3, 1, 11], ["#c2281f", 3, 4, 5, 1], ["#c2281f", 3, 7, 5, 1], ["#c2281f", 2, 10, 7, 1], ["#c2281f", 3, 12, 1, 2], ["#c2281f", 7, 12, 1, 2]].forEach(function (r) { g.fillStyle = r[0]; g.fillRect(r[1], r[2], r[3], r[4]); }); });
    if (!f.bind.cage) P.light(f.bind.c, x, y, 16 * z, 0.45 + 0.25 * Math.sin(W.t * 20)); P.q.drawImage(k, x - 5 * z, y - 8 * z, 11 * z, 17 * z);
  }
  function bar(x, y, w, p, c) { var g = P.q; p = Math.max(0, Math.min(1, p)); g.fillStyle = "#0c0814"; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); g.fillStyle = "#2c2240"; g.fillRect(x - w / 2, y, w, 3); g.fillStyle = c; g.fillRect(x - w / 2, y, Math.round(w * p), 3); g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(x - w / 2, y, Math.round(w * p), 1); }
  function drawMe(W) {
    var x = ax(W.x), y = ay(W.y), left = W.face === "left", side = left || W.face === "right", n = "front", o = { flip: side && left };
    if (W.over === "lose") return; // 쓰러질 때는 맨 앞에서 P.fall (hunt_pxsoul.js)
    P.shadow(x, y + Math.round(W.z - W.gz), 12); if (W.safe > 0 && Math.floor(W.t * 16) % 2) P.q.globalAlpha = 0.45;
    if (P.ki.on(W)) { P.ki.me(W, x, y + 1); n = ""; } // 공격: 기공 자세 (hunt_pxki.js)
    else if (W.moving) n = side ? "side" + Math.floor(W.walk * 20) % 17 : (W.face === "up" ? "up" : "down") + Math.floor(W.walk * 9.4) % 8;
    else n = side ? "right" : W.face === "up" ? "back" : "front";
    if (n) P.chr("idan", n, x, y + 1, o); P.q.globalAlpha = 1;
    var p = W.hp / W.max; bar(x, y + 6, 32, p, p > 0.5 ? "#6fe08a" : p > 0.25 ? "#ffc84a" : "#ff5a4a");
  }
  function ghostMe(W) { // 언덕 뒤에 있을 때 비치는 모습 (체력도 보이게)
    var x = ax(W.x), y = ay(W.y), side = W.face === "left" || W.face === "right", p = W.hp / W.max; if (W.over === "lose") return;
    P.q.globalAlpha = 0.5; P.chr("idan", W.moving ? (side ? "side" + Math.floor(W.walk * 20) % 17 : (W.face === "up" ? "up" : "down") + Math.floor(W.walk * 9.4) % 8) : side ? "right" : W.face === "up" ? "back" : "front", x, y + 1, { flip: W.face === "left", c: "#7fdcff" }); P.q.globalAlpha = 1; bar(x, y + 6, 32, p, p > 0.5 ? "#6fe08a" : p > 0.25 ? "#ffc84a" : "#ff5a4a");
  }
  function ghostFoe(f) { if (!f.px || f.born < 0.34) return; P.q.globalAlpha = 0.24; P.chr(f.px[0], f.px[1], ax(f.x), ay(f.y) - 3, { flip: f.px[2], c: "#fff" }); P.q.globalAlpha = 1; }
  function drawPet(W, p) {
    var x = ax(p.x), y = ay(p.y), n = p.face === "left" ? "left" : "right"; P.shadow(x, y, 9);
    P.chr(p.p.px, n, x, y - Math.round((Math.sin(p.hop * Math.PI) * 16 + (p.run ? Math.abs(Math.sin(W.t * 10 + p.x * 0.02)) * 4 : 0)) / P.U));
  }
  function icon(it) { // 떨어진 장비: 선 그림을 20칸 도트로
    var K = H.gear.KINDS[it.k], c = H.gear.GRADES[it.g].c, key = "it" + it.k + c; if (ICON[key]) return ICON[key];
    return (ICON[key] = P.paint(key + Math.random(), 24, 24, function (g) {
      g.save(); g.translate(2, 2); g.scale(20 / 24, 20 / 24); g.fillStyle = "#fff"; g.fill(new Path2D(K.d), "evenodd"); g.restore();
      var I = g.getImageData(0, 0, 24, 24), d = I.data, x, y, on = function (x, y) { return x >= 0 && y >= 0 && x < 24 && y < 24 && d[(y * 24 + x) * 4 + 3] > 110; }, m = P.ramp(c), O = []; 
      for (y = 0; y < 24; y++) for (x = 0; x < 24; x++) { if (on(x, y)) O.push([x, y, m[!on(x, y - 1) || !on(x - 1, y) ? 5 : !on(x, y + 1) || !on(x + 1, y) ? 2 : 3]]); else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) O.push([x, y, "#140c20"]); }
      g.clearRect(0, 0, 24, 24); O.forEach(function (o) { g.fillStyle = o[2]; g.fillRect(o[0], o[1], 1, 1); });
    }));
  }
  function loot(W) {
    var g = P.q; W.loot.forEach(H.hill.lifted(function (q) {
      var gr = H.gear.GRADES[q.it.g], x = ax(q.x), b = Math.round(Math.sin(W.t * 4 + q.x) * 2) - 5, y = ay(q.y), hi = Math.round((60 + q.it.g * 12) / P.U), i, m = P.ramp(gr.c);
      for (i = 0; i < 4; i++) { g.globalAlpha = 0.5 - i * 0.12; g.fillStyle = m[i < 2 ? 4 : 3]; g.fillRect(x - 5 + i, y - Math.round(hi * (i + 1) / 4), 10 - i * 2, Math.ceil(hi / 4)); } g.globalAlpha = 1;
      P.light(gr.c, x, y + b, 18, 0.7); g.drawImage(icon(q.it), x - 12, y - 12 + b);
    }));
    W.gems.forEach(H.hill.lifted(function (q) { var n = q.v > 2 ? "gem2" : "gem", x = ax(q.x), y = ay(q.y) + Math.round(Math.sin(W.t * 5 + q.x) * 1.4); if (x < -9 || y < -9 || x > P.w + 9 || y > P.h + 9) return; if (q.hid === undefined || q.go) q.hid = !q.go && H.hill.hid(q.x, q.y); if (q.hid) g.globalAlpha = 0.35; P.fx(n, P.loop(n, W.t + q.x * 0.1, 8), x, y); g.globalAlpha = 1; }));
  }

  // ---------- 한 장면 ----------
  P.begin = function (v) { P.tick++; resize(v.w, v.h, v.dpr, v.S); };
  P.blit = function (g, v, zoom) { // 정수배로 키워서 화면에 (당겨질 때만 잠깐 더 크게)
    var z = Z * zoom, W2 = v.w * v.dpr / 2, H2 = v.h * v.dpr / 2; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(cv, Math.round(W2) - (P.w >> 1) * z, Math.round(H2) - (P.h >> 1) * z, P.w * z, P.h * z); g.imageSmoothingEnabled = true; g.restore();
  };
  P.world = function (g, W, v) { // v = { w, h, dpr, S, text }
    P.begin(v); var cam = H.fx.cam(), ox = W.x + cam.x, oy = W.y - 22 + cam.y - W.cz * P.U + H.room.cam(), L = [], B = H.hill.body, me = Math.round(W.z), q = P.q, vw = H.view.w / 2, vh = H.view.h / 2;
    P.ox = (P.w >> 1) - Math.round(ox / P.U); P.oy = (P.h >> 1) - Math.round(oy / P.U);
    if (W.room) { H.room.ground(); H.room.stand(L); } else { P.land.ground(W); P.land.stand(W, L); H.room.door(L); H.shrine.under(); } P.light("255,196,120", ax(W.x), ay(W.y - 10) - me, 84 + Math.round(W.pulse * 3) * 4, 0.17 + W.pulse * 0.08, 0.72);
    H.hill.up(me, function () { ring(W); }); A.under(W); H.kit.under(); H.cage.under(); H.boss.under(); H.parade.under(); H.storm.under(); loot(W);
    W.foes.forEach(function (f) { if (Math.abs(f.x - ox) < vw + 90 && Math.abs(f.y - oy) < vh + 170 && !out(f)) L.push([f.y, function () { B(f.x, f.y, f.hz || 0, Math.round(f.h * 0.5 / P.U) + 6, function () { drawFoe(W, f); }, function () { ghostFoe(f); }); }]); else if (!f.px) f.px = pick(W, f); });
    W.pets.forEach(function (p) { L.push([p.y, function () { B(p.x, p.y, p.hz || 0, 20, function () { drawPet(W, p); }); }]); }); L.push([W.y, function () { B(W.x, W.y, W.z, 34, function () { drawMe(W); }, function () { ghostMe(W); }); }]); A.stand(W, L); H.sword.stand(W, L); H.parade.stand(W, L); H.storm.stand(W, L); H.cage.stand(W, L); H.kit.stand(W, L);
    L.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { o[1](); });
    W.shots.forEach(H.hill.lifted(function (s) { A.shot(W, s); })); W.bad.forEach(H.hill.lifted(function (s) { A.bad(W, s); })); A.chain(W); P.ki.beam(W); A.over(W); H.sword.over(W); H.cage.over(); H.kit.over(); A.bits(W); A.hits(W); P.land.motes(W); H.room.front(); edge(); H.shrine.gauge(); H.shrine.ways(); if (W.over === "lose") P.fall(W, ax(W.x), ay(W.y) - me);
    H.room.cover(); if (H.gate) H.gate.reveal(ax(W.x), ay(W.y)); P.blit(g, v, cam.z);
    // 글자는 또렷하게
    g.save(); g.scale(v.S, v.S); g.translate(H.view.w / 2, H.view.h / 2); g.scale(cam.z, cam.z); g.translate(-ox, -oy); v.words(W); g.restore();
  };
})();
