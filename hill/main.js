/**
 * 입체 언덕 시험판 — 움직임 · 조작 · 제단 (본 게임과 따로 노는 시험용. 저장하는 것 없음)
 */
(function () {
  var L = window.HillLand, GL = window.HillGL, D = window.GangsiPxData, DOT = L.DOT, $ = function (i) { return document.getElementById(i); }, cv = $("c");
  var me = { x: 0, z: 17, y: 0, vy: 0, face: "up", left: false, walk: 0, go: false }, cam = { yaw: 0, y: 0, x: 0, z: 17, pitch: 0.6 }, inp = { x: 0, y: 0 }, keys = {}, foes = [], NF = 0, t = 0, gauge = 0, done = 0, motes = [], WARM = [1, 1, 1];
  var KIND = ["lw_mongdal_mini", "lw_agwi_mini", "lw_dokkaebul_mini"], FSTEP = [0, 30, 80, 150], fi = 0, Q = [2, 1.5, 1.1, 0.8], qi = 0, auto = true, fps = 60, slow = 0, last = 0, W = 0, H = 0;
  me.y = L.height(me.x, me.z); cam.y = me.y;

  // ---------- 작은 그림: 그림자 · 빛 · 고리 (도트로 찍음) ----------
  function paint(w, h, f) { var k = document.createElement("canvas"); k.width = w; k.height = h; f(k.getContext("2d")); return k; }
  function radial(n, pow, dith) { return paint(n, n, function (g) { var I = g.createImageData(n, n), x, y, d, i; for (y = 0; y < n; y++) for (x = 0; x < n; x++) { d = 1 - Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2); i = (y * n + x) * 4; I.data[i] = I.data[i + 1] = I.data[i + 2] = 255; d = d <= 0 ? 0 : Math.pow(d, pow); if (dith) d = Math.round(d * 6 + ((x + y) % 2) * 0.5 - 0.25) / 6; I.data[i + 3] = Math.max(0, Math.min(255, d * 255)); } g.putImageData(I, 0, 0); }); }
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error(src)); }; i.src = src; }); }

  // ---------- 조작 ----------
  var stick = null, turn = null, knob = $("knob"), base = $("stick");
  function put() { knob.style.transform = "translate(" + inp.x * 34 + "px," + inp.y * 34 + "px)"; }
  cv.addEventListener("pointerdown", function (e) { cv.setPointerCapture(e.pointerId); if (e.clientX < innerWidth / 2 && !stick && e.pointerType !== "mouse") { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.left = e.clientX - 55 + "px"; base.style.top = e.clientY - 55 + "px"; base.style.bottom = "auto"; } else if (!turn) turn = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  cv.addEventListener("pointermove", function (e) {
    if (stick && e.pointerId === stick.id) { var x = (e.clientX - stick.x) / 44, y = (e.clientY - stick.y) / 44, d = Math.max(1, Math.hypot(x, y)); inp.x = x / d; inp.y = y / d; put(); }
    if (turn && e.pointerId === turn.id) { cam.yaw -= (e.clientX - turn.x) * 0.006; cam.pitch = Math.max(0.42, Math.min(1.05, cam.pitch + (e.clientY - turn.y) * 0.003)); turn.x = e.clientX; turn.y = e.clientY; }
  });
  function up(e) { if (stick && e.pointerId === stick.id) { stick = null; inp.x = inp.y = 0; put(); base.style.left = ""; base.style.top = ""; base.style.bottom = ""; } if (turn && e.pointerId === turn.id) turn = null; }
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  addEventListener("keydown", function (e) { keys[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener("keyup", function (e) { keys[e.code] = 0; }); addEventListener("blur", function () { keys = {}; });
  $("foes").onclick = function () { fi = (fi + 1) % FSTEP.length; NF = FSTEP[fi]; spawn(); this.textContent = "원귀 " + NF; };
  $("qual").onclick = function () { if (auto) { auto = false; qi = 0; } else if (++qi >= Q.length) { qi = 0; auto = true; } size(); };
  function label() { $("qual").textContent = "화질 " + (auto ? "자동" : ["최고", "높음", "보통", "가볍게"][qi]); }

  // ---------- 원귀: 폰이 버티는지 보려고 세워 둠 (싸움은 없음) ----------
  function spawn() { while (foes.length > NF) foes.pop(); while (foes.length < NF) { var a = Math.random() * 6.283, r = 8 + Math.random() * 16, x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r, y = L.height(x, z); if (y < -0.8 || Math.hypot(x, z) > 38) continue; foes.push({ x: x, z: z, y: y, vy: 0, k: foes.length % 3, s: 1.5 + Math.random() * 0.8, p: Math.random() * 6, left: false }); } }
  function fall(p, dt) { var h = L.height(p.x, p.z); if (p.y > h + 0.06) { p.vy -= 26 * dt; p.y = Math.max(h, p.y + p.vy * dt); if (p.y === h) p.vy = 0; } else { p.y = h; p.vy = 0; } }

  function step(dt) {
    var x = inp.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = inp.y + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), d = Math.hypot(x, y), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), i, j, f, o, k; t += dt;
    if (keys.KeyQ) cam.yaw += dt * 1.8; if (keys.KeyE) cam.yaw -= dt * 1.8; me.go = d > 0.12;
    if (me.go) { if (d > 1) { x /= d; y /= d; } var ox = me.x, oz = me.z; L.move(me, (x * c + y * s) * 5.2 * dt, (y * c - x * s) * 5.2 * dt, true); me.walk += Math.hypot(me.x - ox, me.z - oz) / 5.2; if (Math.abs(x) > Math.abs(y) * 0.8) { me.face = "side"; me.left = x < 0; } else me.face = y < 0 ? "up" : "down"; }
    fall(me, dt);
    for (i = 0; i < foes.length; i++) { f = foes[i]; x = me.x - f.x; y = me.z - f.z; d = Math.hypot(x, y) || 1; x /= d; y /= d; if (d < 1.3) { x = -y * 0.4; y = x; } for (j = Math.max(0, i - 14); j < i; j++) { o = foes[j]; k = Math.hypot(f.x - o.x, f.z - o.z); if (k < 0.95 && k > 0.01) { x += (f.x - o.x) / k * 1.1; y += (f.z - o.z) / k * 1.1; } } L.move(f, x * f.s * dt, y * f.s * dt, false); fall(f, dt); f.left = x * c - y * s < 0; }
    // 제단: 원 안에 머물면 차고 벗어나면 줄어듦
    var A = L.ALTAR, inn = Math.hypot(me.x - A.x, me.z - A.z) < A.r && me.y > 4; if (done > 0) { done -= dt; if (done <= 0) gauge = 0; } else { gauge = Math.max(0, Math.min(1, gauge + (inn ? dt / 7 : -dt / 5))); if (gauge >= 1) done = 6; }
    $("bar").style.width = Math.round(gauge * 100) + "%"; $("goal").textContent = done > 0 ? "정화 완료!" : inn ? "정화하는 중 " + Math.round(gauge * 100) + "%" : gauge > 0 ? "원 안으로 돌아가요" : "언덕 위 서낭당으로 올라가요";
    // 카메라: 조금 늦게 따라오고, 언덕에 파묻히지 않게
    k = 1 - Math.exp(-dt * 7); cam.x += (me.x - cam.x) * k; cam.z += (me.z - cam.z) * k; cam.y += (me.y - cam.y) * (1 - Math.exp(-dt * 5));
    for (i = 0; i < motes.length; i++) { o = motes[i]; o.y += dt * o.s; if (o.y > o.h + 4) o.y = o.h; if (Math.hypot(o.x - me.x, o.z - me.z) > 17) { x = Math.random() * 6.283; d = 4 + Math.random() * 12; o.x = me.x + Math.cos(x) * d; o.z = me.z + Math.sin(x) * d; o.h = L.height(o.x, o.z); o.y = o.h + Math.random() * 4; } }
  }

  // ---------- 그리기 ----------
  function man(sheet, r, p, y, flip, c, wh, z) { var k = DOT * (z || 1), a = flip ? r[2] - r[4] : r[4]; GL.spr("cut", sheet, [p.x, y, p.z], -a * k, (r[2] - a) * k, 0, r[3] * k, r, c, wh, flip); }
  function blob(x, z, r, a, n, y0) { var h = L.height(x, z), P = function (u, v) { var X = x + u * r, Z = z + v * r; return [X, Math.min(h + 0.5, L.height(X, Z)) + 0.03, Z]; }; if (y0 != null) a *= Math.max(0.25, 1 - (y0 - h) * 0.3); GL.quad(n || "flat", "disc", P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [0, 0, 32, 32], n ? a : [0.01, 0.005, 0.03, a], n ? 0 : 1); }
  function light(x, y, z) { var c = L.lit(x, y, z); return [0.74 + c[0] * 0.34, 0.73 + c[1] * 0.34, 0.8 + c[2] * 0.34]; }
  function draw() {
    var asp = W / H, d = asp < 0.75 ? 17.5 : asp < 1.1 ? 16 : 14.5, i, o, f, c, r, h, k, A = L.ALTAR, fl = 1 + 0.07 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23), pi = cam.pitch, C;
    for (k = 0; k < 14; k++) { C = [cam.x + Math.sin(cam.yaw) * Math.cos(pi) * d, cam.y + 1 + Math.sin(pi) * d, cam.z + Math.cos(cam.yaw) * Math.cos(pi) * d]; if (L.height(C[0], C[2]) + 1.3 > C[1] || L.height((C[0] + cam.x) / 2, (C[2] + cam.z) / 2) + 0.5 > (C[1] + cam.y + 1) / 2) pi = Math.min(1.3, pi + 0.05); else break; } draw.p = (draw.p == null ? pi : draw.p + (pi - draw.p) * 0.14);
    C = GL.cam([cam.x, cam.y + 1.0, cam.z], cam.yaw, draw.p, d, 0.74, asp); GL.begin();
    function near(x, z, m) { var X = x - C.p[0], Z = z - C.p[2]; return X * -C.b[0] + Z * -C.b[2] > -9 && X * X + Z * Z < (m || 46) * (m || 46); }
    L.things.forEach(function (o, i) {
      if (!near(o[1], o[2])) return; var L1 = o[0] === "lantern", b = L1 ? D.fx.lantern : D.land[o[0]], fr = L1 ? b[2] : b[2], n = fr.length, j = n > 1 ? (o[0] === "eye" ? [0, 0, 0, 0, 0, 0, 1, 2, 3, 2, 1, 0][Math.floor(t * 6 + i * 3) % 12] : Math.floor(t * 9 + i * 1.7) % n) : 0, k = DOT * o[3], w = L1 ? 26 : b[0], h = L1 ? 49 : b[1], q = fr[j]; o.c = o.c || (L.LAMP[o[0]] ? [0.92, 0.92, 0.96] : light(o[1], o.y + 0.6, o[2]));
      GL.spr("cut", L1 ? "fx" : "land", [o[1], o.y, o[2]], -w / 2 * k, w / 2 * k, -0.03, h * k, [q[0], q[1], w, h], o.c, 0, !!o[4]); if (o[0] !== "lotus") blob(o[1], o[2], Math.max(0.45, o.r * 1.5 || 0.7), 0.6);
      var g = L.LAMP[o[0]]; if (g) GL.spr("add", "glow", [o[1], o.y + g[2] * o[3], o[2]], -g[1] * 0.3, g[1] * 0.3, -g[1] * 0.3, g[1] * 0.3, [0, 0, 64, 64], [g[0][0], g[0][1], g[0][2], 0.2 * fl], 1);
    });
    foes.forEach(function (f, i) { if (!near(f.x, f.z, 30)) return; var n = KIND[f.k], r = D.chars[n][f.left ? "left" : "right"], h = Math.abs(Math.sin(t * 7 + f.p)) * 0.1; if (i % 4 === Math.floor(t * 30) % 4 || !f.c) f.c = light(f.x, f.y + 0.6, f.z); man(n, r, f, f.y + h, false, f.c); blob(f.x, f.z, 0.42, 0.55, null, f.y); });
    // 이단
    r = me.go ? me.face === "side" ? "side" + Math.floor(me.walk * 20) % 17 : me.face + Math.floor(me.walk * 9.4) % 8 : me.face === "side" ? "right" : me.face === "up" ? "back" : "front"; r = D.chars.idan[r]; c = light(me.x, me.y + 0.8, me.z); c = [c[0] + 0.2, c[1] + 0.19, c[2] + 0.12]; man("idan", r, me, me.y, me.face === "side" && me.left, c); blob(me.x, me.z, 0.55, 0.7, null, me.y);
    k = me.face === "side" && me.left ? r[2] - r[4] : r[4]; GL.spr("ghost", "idan", [me.x, me.y, me.z], -k * DOT, (r[2] - k) * DOT, 0, r[3] * DOT, r, [0.35, 0.95, 1, 0.42], 1, me.face === "side" && me.left); // 언덕에 가리면 비쳐 보임
    ring(me.x, me.z, 0.62, 0.72, [0.4, 0.95, 1, 0.5], 28, 0, 1, 0, me.y);
    // 제단의 원: 찬 만큼 밝은 띠
    if (near(A.x, A.z)) { var K = done > 0 ? 1 : 0, G = [0.35 + 0.6 * K, 0.95, 0.9 - 0.35 * K]; ring(A.x, A.z, A.r - 0.34, A.r, [G[0], G[1], G[2], 0.28 + 0.08 * Math.sin(t * 3)], 72, 0); if (gauge > 0) ring(A.x, A.z, A.r - 0.3, A.r - 0.04, [G[0], G[1], G[2], 0.95], 72, 0, gauge); ring(A.x, A.z, A.r - 0.62, A.r - 0.5, [G[0], G[1], G[2], 0.6], 48, t * 0.25, 1, 2); if (done > 5) ring(A.x, A.z, (6 - done) * 9, (6 - done) * 9 + 0.5, [1, 0.95, 0.6, (done - 5) * 0.8], 72, 0, 1, 0, 5.4); if (done > 0) for (i = 0; i < 3; i++) GL.spr("add", "glow", [A.x, 5.4, A.z], -1.6 + i * 0.4, 1.6 - i * 0.4, -1, 11, [0, 0, 64, 64], [1, 0.9, 0.55, 0.35 * Math.min(1, done / 2)], 1); }
    motes.forEach(function (o, i) { var a = Math.sin((o.y - o.h) / 4 * 3.14), e = DOT * (i % 3 ? 1 : 2); GL.spr("add", "dot", [o.x + Math.sin(t * 0.8 + i) * 0.4, o.y, o.z], -e, e, -e, e, [0, 0, 1, 1], i % 4 ? [0.4, 0.95, 0.9, a * 0.8] : [0.72, 0.5, 1, a * 0.8], 1); });
    GL.frame({ t: t, me: [me.x, me.y + 0.9, me.z], fl: fl, dot: DOT, glow: qi < 3 });
  }
  function ring(x, z, r0, r1, c, n, rot, part, gap, y) { // y 를 주면 그 높이에서 많이 벗어나는 곳(절벽)은 안 그림
     var i, a, b, P = function (a, r) { var X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; return [X, L.height(X, Z) + 0.05, Z]; }; part = part == null ? 1 : part; for (i = 0; i < n * part; i++) { if (gap && i % 4 >= gap) continue; a = i / n * 6.2832 + rot - 1.5708; b = a + 6.2832 / n; if (y != null && (Math.abs(P(a, r1)[1] - y) > 0.45 || Math.abs(P(b, r1)[1] - y) > 0.45)) continue; GL.quad("flatadd", "dot", P(a, r1), P(b, r1), P(b, r0), P(a, r0), [0, 0, 1, 1], c, 1); } }

  function size() { var k = Math.min(devicePixelRatio || 1, Q[qi]); W = innerWidth; H = innerHeight; GL.size(Math.round(W * k), Math.round(H * k)); label(); }
  function loop(now) {
    requestAnimationFrame(loop); var ms = now - last; last = now; if (ms > 400) return; var dt = Math.min(0.05, ms / 1000); fps += (1000 / Math.max(1, ms) - fps) * 0.05; step(dt); draw();
    if (auto) { slow = fps < 47 ? slow + dt : Math.max(0, slow - dt); if (slow > 2 && qi < Q.length - 1) { qi++; slow = 0; fps = 60; size(); } } // 느리면 스스로 화질을 낮춤
    if ((loop.n = (loop.n || 0) + 1) % 20 === 0) $("fps").textContent = "1초에 " + Math.round(fps) + "장 · " + cv.width + "×" + cv.height;
  }
  addEventListener("resize", function () { if (loop.on) size(); }); // 땅이 준비되기 전에 크기가 바뀌어도 탈이 없게
  function fail(e) { $("msg").textContent = "이 기기에서는 입체 화면을 못 열었어요. (" + (e && e.message || e) + ")"; $("msg").hidden = false; }
  window.HillTest = { me: me, cam: cam, foes: foes, GL: GL, set: function (n) { NF = n; spawn(); }, info: function () { return { fps: Math.round(fps), W: cv.width, H: cv.height, draws: GL.draws, quads: GL.count, gauge: gauge, done: done, q: qi }; } };

  var A = "../assets/pixel/"; Promise.all([load(A + "floor.webp"), load(A + "land.webp"), load(A + "fx.webp"), load(A + "idan.webp")].concat(KIND.map(function (k) { return load(A + k + ".webp"); }))).then(function (m) {
    if (!GL.init(cv, L.mesh())) return fail("WebGL 없음"); GL.tex("floor", m[0], false, true); GL.tex("land", m[1]); GL.tex("fx", m[2]); GL.tex("idan", m[3]); KIND.forEach(function (k, i) { GL.tex(k, m[4 + i]); }); GL.tex("disc", radial(32, 0.9, true)); GL.tex("glow", radial(64, 2), true); GL.tex("dot", paint(1, 1, function (g) { g.fillStyle = "#fff"; g.fillRect(0, 0, 1, 1); }));
    for (var i = 0; i < 46; i++) motes.push({ x: 999, z: 999, y: 0, h: 0, s: 0.25 + Math.random() * 0.5 }); loop.on = true; size(); last = performance.now(); $("msg").hidden = true; requestAnimationFrame(loop);
  }).catch(fail);
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); fail("화면이 끊김. 새로고침해 주세요"); });
})();
