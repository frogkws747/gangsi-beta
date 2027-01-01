// 그리기: 블러드가 적어 준 목록(무엇을 어디에)을 화면에 옮김
(function () {
  "use strict";
  const A = window.KG_ATLAS, KR = 400 / A.knightPpu;
  const D = { seen: new Set(), calls: 0, side: 0 };
  let cv, g, im, W = 1, H = 1, dpr = 1, S = 1, feet = 1, hz = 1, wide = 800, calm = false;
  const tmp = document.createElement("canvas"), tg = tmp.getContext("2d");
  tmp.width = 500; tmp.height = 660;
  const cracks = [], embers = [];
  for (let i = 0; i < 34; i++) embers.push({ x: Math.random(), y: Math.random(), v: 0.03 + Math.random() * 0.07, s: 1 + Math.random() * 2.2, p: Math.random() * 7 });

  function blob(stops) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const q = c.getContext("2d"), r = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([k, s]) => r.addColorStop(k, s));
    q.fillStyle = r; q.fillRect(0, 0, 128, 128);
    return c;
  }
  const SHADE = blob([[0, "rgba(6,5,12,.72)"], [0.55, "rgba(6,5,12,.42)"], [1, "rgba(6,5,12,0)"]]);
  const PUFF = blob([[0, "rgba(206,176,158,.85)"], [0.45, "rgba(150,120,112,.5)"], [1, "rgba(120,94,94,0)"]]);
  const GLOW = blob([[0, "rgba(255,236,190,1)"], [0.25, "rgba(255,176,84,.72)"], [0.6, "rgba(226,84,36,.24)"], [1, "rgba(200,50,20,0)"]]);

  D.init = function (canvas, images) {
    cv = canvas; im = images; g = cv.getContext("2d", { alpha: false });
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    D.size();
  };
  D.size = function () {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const tall = H / W;
    S = Math.min(W / (tall > 1.25 ? 470 : 560), H / 440);
    feet = Math.round(H * (tall > 1.25 ? 0.62 : tall > 0.75 ? 0.72 : 0.83));
    wide = W / S; hz = feet - 84 * S;
  };
  D.wide = () => wide;
  D.crack = function (x, r) { cracks.push({ x, r, t: 0, k: Math.random() * 99 }); if (cracks.length > 5) cracks.shift(); };

  const rnd = (k) => { const v = Math.sin(k * 127.1) * 43758.5; return v - Math.floor(v); };

  function back(cam, t) {
    const m = 70 + W * (0.07 + D.side), off = 750 - cam;
    const sw = Math.max(W * 1.25 + m * 2, (hz + m) * 1.9), sh = sw * 540 / 960;
    g.drawImage(im.sky, W / 2 - sw / 2 + off * 0.05 * S, hz - sh * 0.97, sw, sh);
    const fw = Math.max(W * 1.34 + m * 2, 1620 * S), fh = fw * 380 / 1600;
    g.drawImage(im.far, W / 2 - fw / 2 + off * 0.17 * S, hz - fh + 2, fw, fh);
    const bot = H + m, tall = bot - hz, n = 22, gw = Math.max(3200 * S, W * 2.4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) ** 1.5, b = ((i + 1) / n) ** 1.5, y = hz + tall * a, h = tall * (b - a);
      let f = ((y + h / 2 - hz) / S + 62) / (84 + 62);
      if (f > 1) f = 1 + 0.8 * (1 - Math.exp(1 - f)); // 발밑보다 앞쪽은 조금만 더 빨리 (그림 끝이 보이지 않게)
      g.drawImage(im.ground, 0, a * 280, 1500, (b - a) * 280, W / 2 - gw / 2 + off * f * S, y, gw, h + 1);
    }
    const fog = g.createLinearGradient(0, hz - 60 * S, 0, hz + 46 * S);
    fog.addColorStop(0, "rgba(150,104,98,0)"); fog.addColorStop(0.58, "rgba(168,116,102," + (0.3 + 0.05 * Math.sin(t * 0.6)) + ")"); fog.addColorStop(1, "rgba(150,104,98,0)");
    g.fillStyle = fog; g.fillRect(-m, hz - 60 * S, W + m * 2, 106 * S);
  }

  // 그림 한 장을 한 가지 색으로만
  function shape(sheet, c, color) {
    tg.globalCompositeOperation = "source-over";
    tg.clearRect(0, 0, c[2] + 2, c[3] + 2);
    tg.drawImage(sheet, c[0], c[1], c[2], c[3], 0, 0, c[2], c[3]);
    tg.globalCompositeOperation = "source-in";
    tg.fillStyle = color; tg.fillRect(0, 0, c[2] + 2, c[3] + 2);
    return tmp;
  }
  function body(r, o, sheet, c, k, only) {
    g.save();
    g.translate(r[o + 2], -r[o + 3]);
    if (r[o + 6]) { g.translate(0, -84); g.rotate(r[o + 6]); g.translate(0, 84); }
    g.scale(r[o + 4] * k, r[o + 5] * k);
    g.globalAlpha = Math.max(0, r[o + 7]);
    if (only) g.drawImage(shape(sheet, c, only), 0, 0, c[2], c[3], -c[4], -c[5], c[2], c[3]);
    else {
      g.drawImage(sheet, c[0], c[1], c[2], c[3], -c[4], -c[5], c[2], c[3]);
      if (r[o + 8] > 0 && older("w" + sheet.src.length + Math.round(r[o + 3]) + "," + Math.round(r[o + 9]) + "," + c[0]) < 4) { g.globalAlpha *= 0.82; g.drawImage(shape(sheet, c, "#fff3d6"), 0, 0, c[2], c[3], -c[4], -c[5], c[2], c[3]); }
    }
    g.restore();
  }
  // 멈칫하는 동안에도 불꽃은 계속 퍼지고, 하얀 번쩍임은 석 장만에 걷힘
  const age = new Map();
  function older(key) { const v = age.get(key) || { n: 0, at: 0 }; v.n = D.calls - v.at > 1 ? 1 : v.n + 1; v.at = D.calls; age.set(key, v); if (age.size > 60) for (const [k, q] of age) if (D.calls - q.at > 2) age.delete(k); return v.n; }
  const knight = (i) => i < 28 ? [im.knightA, A.knightA[i]] : [im.knightB, A.knightB[i - 28]];

  function moon(cx, cy, R, a0, a1, w, color) {
    const n = 20;
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; g.lineTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R); }
    for (let i = n; i >= 0; i--) { const k = i / n, a = a0 + (a1 - a0) * k, q = R - w * Math.sin(Math.PI * Math.min(1, k * 0.82 + 0.06)) * (0.35 + k * 0.65); g.lineTo(cx + Math.cos(a) * q, cy - Math.sin(a) * q); }
    g.fill();
  }
  function swish(kind, x, dir, t) {
    g.save();
    g.translate(x, 0); g.scale(dir, 1); g.globalCompositeOperation = "lighter";
    const held = older("s" + kind + "," + t), late = (from, len) => Math.max(0, 1 - Math.max(0, t - from) / len) * Math.max(0, 1 - Math.max(0, held - 3) / 9);
    const C = ["rgba(214,70,28,.55)", "rgba(255,150,60,.7)", "rgba(255,244,214,.95)"];
    if (kind < 2) {
      g.globalAlpha = late(4, 5);
      const y = -174, tip = 186 + t * 3, tail = 62 + Math.max(0, t - 3) * 16;
      [[20, 0], [12, 10], [5, 22]].forEach(([h, d], i) => {
        g.fillStyle = C[i]; g.beginPath(); g.moveTo(tail + d, y);
        g.quadraticCurveTo(tip - 50, y - h, tip - d * 0.3, y - h * 0.24); g.quadraticCurveTo(tip + 7, y, tip - d * 0.3, y + h * 0.24); g.quadraticCurveTo(tip - 50, y + h, tail + d, y); g.fill();
      });
    } else if (kind === 2) {
      g.globalAlpha = late(8, 6);
      const e = -0.5 + Math.min(1, (t - 4) / 4) * 0.85;
      [[52, 0], [32, 6], [12, 12]].forEach(([w, d], i) => moon(8, -118, 172 - d, -0.72 + d * 0.01, e, w, C[i]));
    } else {
      g.globalAlpha = late(5, 6);
      const e = 1.9 - Math.min(1, t / 4) * 2.35;
      [[84, 0], [52, 8], [20, 16]].forEach(([w, d], i) => moon(18, -110, 204 - d, 2.1 - d * 0.01, e, w, C[i]));
    }
    g.restore();
  }
  function burst(x, y, size, k, rot) {
    g.save(); g.translate(x, -y); g.globalCompositeOperation = "lighter";
    const big = size > 70, a = 1 - k, grow = 0.5 + 0.5 * Math.min(1, k * 4);
    g.globalAlpha = a * a * (big ? 0.72 : 0.6); const q = size * (big ? 3.8 : 2.9);
    g.drawImage(GLOW, -q / 2, -q / 2, q, q);
    g.rotate(rot); g.globalAlpha = a;
    const n = big ? 11 : 8;
    [[1, "rgba(255,120,40,.9)"], [0.72, "rgba(255,206,110,.95)"], [0.42, "#fffdf2"]].forEach(([z, c]) => {
      g.fillStyle = c; g.beginPath();
      for (let i = 0; i < n * 2; i++) { const R = i % 2 ? size * 0.26 : size * (0.8 + 0.5 * rnd(i + rot * 9)), w = R * z * grow * (1 - k * 0.55), b = i / n * Math.PI; g.lineTo(Math.cos(b) * w, Math.sin(b) * w); }
      g.fill();
    });
    g.rotate(-rot); g.lineWidth = (big ? 13 : 6) * a; g.strokeStyle = "rgba(255,226,170,.9)";
    g.beginPath(); g.ellipse(0, 0, size * (0.5 + k * (big ? 2.1 : 1.3)), size * (0.44 + k * (big ? 1.7 : 1.1)), 0, 0, 7); g.stroke();
    g.restore();
  }
  function label(s, x, y, px, fill, edge, a) {
    g.globalAlpha = a; g.font = "italic 900 " + px + "px Georgia, serif"; g.textAlign = "center"; g.lineJoin = "round";
    g.lineWidth = px * 0.2; g.strokeStyle = edge; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); g.globalAlpha = 1;
  }
  function crackle(cam, dt) {
    for (const c of cracks) {
      c.t += dt;
      const a = Math.max(0, 1 - c.t / 3.2); if (!a) continue;
      const hot = Math.max(0, 1 - c.t / 0.7), x = c.x - cam + wide / 2;
      g.save(); g.translate(x, 5); g.scale(1, 0.3); g.lineCap = "round"; g.lineJoin = "round";
      for (let p = 0; p < 2; p++) {
        if (p && !hot) break;
        g.strokeStyle = p ? "rgba(255,150,60," + hot + ")" : "rgba(10,7,12," + a * 0.9 + ")";
        for (let i = 0; i < 11; i++) {
          const b = i / 11 * 6.283 + rnd(c.k + i) * 0.5, L = c.r * (0.6 + rnd(c.k + i * 3) * 0.6);
          g.lineWidth = (p ? 2.6 : 6.5) * (0.6 + rnd(i + c.k)); g.beginPath(); g.moveTo(Math.cos(b) * 8, Math.sin(b) * 8);
          for (let j = 1; j < 5; j++) { const q = b + (rnd(c.k + i * 7 + j) - 0.5) * 0.6, z = L * j / 4 * Math.min(1, c.t * 14); g.lineTo(Math.cos(q) * z, Math.sin(q) * z); }
          g.stroke();
        }
      }
      g.restore();
    }
  }

  D.frame = function (r, n, t, dt) {
    const z = r[1], cam = r[4], kx = r[9], flash = calm ? 0 : r[8];
    const quiet = calm ? 0.25 : 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const px = kx * S, py = feet - 130 * S;
    g.translate(px + D.side * W + r[2] * S * quiet, py - r[3] * S * quiet); g.rotate(r[6] * quiet); g.scale(z, z); g.translate(-px, -py);
    const cut = flash >= 2, ink = flash >= 3 ? "#120a12" : "#ffe9c2";
    if (cut) { // 센 타격: 두 장 동안 그림자만 남는 장면
      g.fillStyle = flash >= 3 ? "#ffdf9e" : "#1a0b10"; g.fillRect(-W, -H, W * 3, H * 3);
      let hx = kx, hy = 150;
      for (let i = 1; i < n; i++) if (r[i * 10] === 6) { hx = r[i * 10 + 2]; hy = r[i * 10 + 3]; }
      g.save(); g.translate(hx * S, feet - hy * S); g.fillStyle = flash >= 3 ? "#e8552c" : "#c8331f"; g.beginPath();
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd(i) * 0.2, w = 0.02 + rnd(i + 5) * 0.05, R = W + H, q = (90 + rnd(i * 3) * 120) * S; g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); g.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); }
      g.fill(); g.restore();
    } else back(cam, t);
    g.save();
    g.translate(0, feet); g.scale(S, S);
    if (!cut) crackle(cam, dt);
    for (let i = 1; i < n; i++) {
      const o = i * 10, a = r[o + 1], x = r[o + 2], y = r[o + 3], ex = r[o + 9];
      switch (r[o]) {
        case 0: if (!cut) { g.globalAlpha = r[o + 7]; g.drawImage(SHADE, x - a * 0.95, -a * 0.21, a * 1.9, a * 0.46); g.globalAlpha = 1; } break;
        case 1: { const [s, c] = knight(a | 0); D.seen.add("k" + (a | 0)); body(r, o, s, c, KR, cut ? ink : null); break; }
        case 2: D.seen.add("g" + (a | 0)); body(r, o, im.goblin, A.goblin[a | 0], 1, cut ? ink : null); break;
        case 3: {
          const L = a * (1.2 + r[o + 4] * 0.9), w = a * 0.34;
          g.save(); g.translate(x, -y); g.rotate(-r[o + 6]); g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, 1.6 - ex * 1.5);
          g.fillStyle = ex < 0.35 ? "#ffe7ae" : ex < 0.7 ? "#ffa044" : "#d8481e";
          g.beginPath(); g.moveTo(L * 0.4, 0); g.lineTo(0, w); g.lineTo(-L, 0); g.lineTo(0, -w); g.fill(); g.restore(); break;
        }
        case 4: {
          const nx = x + (window.KG.dir || 1) * 40, ny = y + 22;
          const big = ex > 0, s = (big ? 46 : 34) * r[o + 4];
          label(String(a | 0), nx, -ny, s, big ? "#ffd25e" : "#fff6e2", big ? "#7a1d12" : "#2a1620", Math.max(0, r[o + 7]));
          if (big) label("반격!", nx, -ny - s * 0.92, s * 0.52, "#ffedc4", "#7a1d12", Math.max(0, r[o + 7])); break;
        }
        case 5: {
          const w = ex > 0 ? 190 : 84, h = ex > 0 ? 10 : 7;
          g.fillStyle = "#0d0c14"; g.fillRect(x - w / 2 - 2, -y - 2, w + 4, h + 4); g.fillStyle = "#3a2026"; g.fillRect(x - w / 2, -y, w, h);
          g.fillStyle = ex > 0 ? "#e5562f" : "#a9c23c"; g.fillRect(x - w / 2, -y, w * Math.max(0, a), h); break;
        }
        case 6: if (!cut) burst(x, y, a, Math.min(0.98, Math.max(ex, (older("b" + r[o + 6].toFixed(3)) - 1) / (a > 70 ? 19 : 11))), r[o + 6]); break;
        case 7: {
          const p = 1 + 0.16 * Math.sin(a * 0.55), col = ex > 0 ? "#ff5a36" : "#ffd25e";
          g.save(); g.translate(x, -y); g.scale(p * Math.min(1, a / 4), p * Math.min(1, a / 4)); label("!", 0, 14, 54, col, "#2a0f12", 1); g.restore(); break;
        }
        case 8: g.globalAlpha = Math.max(0, r[o + 7]); g.drawImage(PUFF, x - a, -y - a * 0.8, a * 2, a * 1.5); g.globalAlpha = 1; break;
        case 9: if (!cut) swish(a | 0, x, r[o + 4], ex); break;
        case 10: {
          g.save(); g.translate(x, -y); g.globalCompositeOperation = "lighter";
          const q = 40 + a * 90 + (a >= 1 ? 16 * Math.sin(ex * 0.5) : 0); g.globalAlpha = 0.35 + a * 0.6; g.drawImage(GLOW, -q, -q, q * 2, q * 2);
          g.strokeStyle = "#ffd89a"; g.lineWidth = 3; g.lineCap = "round";
          for (let j = 0; j < 9; j++) { const k = (ex * 0.045 + j * 0.37) % 1, b = j * 2.4, R = (1 - k) * 110 + 16; g.globalAlpha = k * (0.4 + a * 0.6); g.beginPath(); g.moveTo(Math.cos(b) * R, Math.sin(b) * R); g.lineTo(Math.cos(b) * (R + 20 * k + 5), Math.sin(b) * (R + 20 * k + 5)); g.stroke(); }
          g.restore(); break;
        }
      }
    }
    g.restore();
    if (!cut) {
      g.globalCompositeOperation = "lighter"; g.fillStyle = "#ff9a48";
      for (const e of embers) {
        e.y -= e.v * dt; e.x += Math.sin(t * 0.9 + e.p) * 0.012 * dt + 0.01 * dt; if (e.y < -0.05) { e.y = 1.05; e.x = Math.random(); } if (e.x > 1.05) e.x = -0.05;
        const q = (((e.x - cam * 0.0004 * e.s) % 1.1) + 1.1) % 1.1; g.globalAlpha = (0.35 + 0.35 * Math.sin(t * 3 + e.p)) * Math.min(1, e.y * 2.2 + 0.1); g.fillRect(q * W, e.y * H, e.s, e.s);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      if (flash === 1) { g.fillStyle = "rgba(255,232,190,.28)"; g.fillRect(-W, -H, W * 3, H * 3); }
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!cut) {
      const v = g.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.42, W / 2, H * 0.52, Math.hypot(W, H) * 0.6);
      v.addColorStop(0, "rgba(8,6,16,0)"); v.addColorStop(1, "rgba(8,6,16,.62)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
    }
    D.calls++;
  };
  window.KGDraw = D;
})();
