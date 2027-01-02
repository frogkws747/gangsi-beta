/**
 * 명상수련 여래신장 (hunt_palm) — 범종의 완성형: 금빛으로 비치는 부처님 손바닥
 * - 내지름 (일반 콤보): 박자를 맞힐 때마다 이단에게서 손바닥이 곧게 뻗어 나가 적을 뚫고 밀어냄
 * - 내려찍음 (누르기 콤보): 꾹 누르기 시작하면 적이 몰린 바닥에 손 그늘이 지고 하늘에 큰 손이 모임(위에서 내려치므로 손등이 보임). 누르는 동안 맞힌 박자마다 더 밝고 세짐
 *   → 손을 떼면(또는 네 박을 채우면) 살짝 물러났다가 불꼬리를 끌며 떨어져 박자에 맞춰 쾅. 밑의 적은 눌리고 둘레는 밀리고 날아오는 탄은 지워짐
 *   → 한 박 뒤 한 번 더 꾹 누르고 금빛으로 흩어짐. 바닥에 손바닥 자국이 남음. 길게 누르고 있으면 다시 모임
 * - 키운 것은 그대로: 힘 = 피해 · 크기 = 닿는 넓이 · 빠르기 = 내지르는 빠르기. 숫자는 hunt_rules.js 의 PALM
 * - 그림: assets/pixel/palm.webp 는 그림이 아니라 지도 (tools/palm_dots.py). 여기서 빛나는 선 · 도는 기운 · 불꼬리를 칠함
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, P = H.px, K = H.kit, TAU = Math.PI * 2, W = null, M = null, RING = [], MARK = [], SHOT = [], C = X.ARTS.bell.c;
  var PW = 176, PH = 268, CX = 88, CY = 176, SW = 104, SH = 148, SX = 52, SY = 97, PAD = 46, AW = SW + PAD * 2, AH = SH + PAD * 2, TAIL = 50, FULL = 4, END = 1.55, MAP = null, NZ = null, BIG = null, SMALL = [], WIND = {}, BLOW = {}, job = null, turn = 0, LINE = null;
  var B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // 금빛 여덟 단계 [빨강, 초록, 파랑, 비치는 정도]
  var GOLD = [[140, 82, 8, 118], [184, 116, 14, 138], [220, 154, 26, 158], [244, 188, 48, 180], [255, 212, 84, 204], [255, 232, 138, 226], [255, 244, 190, 242], [255, 255, 246, 255]].map(rgba);
  var FIRE = [[168, 80, 8, 66], [214, 124, 14, 100], [244, 168, 30, 136], [255, 200, 62, 168], [255, 218, 100, 200]].map(rgba);
  function rgba(c) { return (c[3] << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; }
  function reach() { return Math.min(X.PALM.wave * H.cards.stat("bell").size, 330); }

  // ---------- 내지름 ----------
  function aim() { // 한 줄로 가장 많이 꿰는 쪽
    var best = null, bs = 0, L = W.foes.filter(K.seen), a; L.forEach(function (f) { var dx = f.x - W.x, dy = f.y - W.y, d = Math.hypot(dx, dy) || 1, c = f.boss ? 4 : 1; if (d > X.PALM.far) return; L.forEach(function (o) { var ox = o.x - W.x, oy = o.y - W.y, t = (ox * dx + oy * dy) / d; if (o !== f && t > 0 && t < X.PALM.far && Math.abs(ox * dy - oy * dx) / d < X.PALM.wide) c++; }); c /= d + 160; if (c > bs) { bs = c; best = f; } });
    if (best) return Math.atan2(best.y - W.y, best.x - W.x); a = { left: Math.PI, right: 0, up: -Math.PI / 2 }[W.face]; return a === undefined ? Math.PI / 2 : a;
  }
  function push(perfect) {
    var a = aim(), S = H.cards.stat("bell"); if (SHOT.length > 5) SHOT.shift(); SHOT.push({ x: W.x + Math.cos(a) * 26, y: W.y + Math.sin(a) * 20, a: a, c: Math.cos(a), s: Math.sin(a), d: K.dmg("bell", X.PALM.push, perfect), w: X.PALM.wide * S.size, v: X.PALM.speed * Math.min(1.5, S.spd), t: 0, go: 0, hit: [], e: 0, k: turn++ % 3, n: Math.round(a / TAU * 16 + 16) % 16 }); H.palmfx.launch(SHOT[SHOT.length - 1]); H.sfx.palm("push"); H.fx.kick(-Math.cos(a), -Math.sin(a), 5); H.fx.shake(3);
  }
  function fly(dt) {
    SHOT = SHOT.filter(function (p) {
      var v = p.v * (1.25 - 0.5 * p.go / X.PALM.far) * dt, i; p.t += dt; p.x += p.c * v; p.y += p.s * v; p.go += v; K.lift(p, dt); H.palmfx.trail(p, dt); p.e -= dt; if (p.e <= 0) { p.e = 0.03; i = Math.random() - 0.5; K.chip({ k: "ember", x: p.x - p.s * i * 80 - p.c * 20, y: p.y + p.c * i * 50 - p.s * 10, z: 10 + Math.random() * 70, vx: -p.c * 60, vy: -p.s * 40, vz: 20, max: 0.5, hz: p.hz, c: "255,205,100" }); }
      W.foes.slice().forEach(function (f) { if (f.dead || W.over || f.born < 0.1 || p.hit.indexOf(f) >= 0 || Math.hypot(f.x - p.x, (f.y - p.y) * 1.15) > p.w + f.r) return; p.hit.push(f); H.palmfx.pierce(f, p); H.world.hurt(f, p.d, C, p.c, p.s, true); if (!f.dead && !f.boss) { f.vx *= 2; f.vy *= 2; f.stun = Math.max(f.stun || 0, 0.22); } });
      if (p.go < X.PALM.far && !W.over) return true; for (i = 0; i < 9; i++) K.chip({ k: "ember", x: p.x + (Math.random() - 0.5) * 70, y: p.y, z: 10 + Math.random() * 90, vx: p.c * 90 + (Math.random() - 0.5) * 80, vy: p.s * 60, vz: 40, max: 0.6, hz: p.hz, c: "255,215,120" }); return false;
    });
  }

  // ---------- 내려찍음 ----------
  function boss() { return W.room ? W.bosses.filter(function (f) { return !f.dead; })[0] : null; } // 보스방에서는 본체 바로 위
  function gather() {
    var s = K.spot(X.PALM.r, [], 128), tall = H.view.h > H.view.w, b = boss(), dy, d; if (b) { s.x = b.x; s.y = b.y; } else {
      s.y = Math.max(W.y - (tall ? Math.max(120, (K.ay(W.y) - 230) * P.U) : 40), tall ? Math.min(s.y, W.y + Math.max(120, H.view.h / 2 - 305)) : s.y); // 큰 손이 위로 잘리거나 조이스틱에 가리지 않게
      dy = (s.y - W.y) * 1.25; d = Math.abs(dy) < 118 ? Math.sqrt(118 * 118 - dy * dy) : 0; if (Math.abs(s.x - W.x) < d) s.x = W.x + (s.x < W.x ? -d : d); // 이단은 덮지 않게 옆으로
    }
    M = { x: s.x, y: s.y, b0: Math.round(K.b), land: 0, f0: 0, m: "sky", lit: 0, sq: 0, all: [], n: 0, from: s.x > W.x + 40 ? -1 : 1, room: W.room, sd: Math.random() * 99 | 0 }; K.lift(M, 0); H.sfx.palm("gather");
  }
  function drop(at) { M.land = at; M.f0 = K.b; H.sfx.palm("fall"); }
  function slam() {
    var r = X.PALM.r, d = K.dmg("bell", X.PALM.drop * (1 + X.PALM.charge * Math.min(FULL, M.n))), i, a, n = 0, R = reach(); M.m = "on"; M.lit = 1; M.sq = 1; H.palmfx.slam(M);
    MARK.push({ x: M.x, y: M.y, hz: M.hz, t: 0, c: [] }); if (MARK.length > 3) MARK.shift(); for (i = 0; i < 13; i++) { a = (i + Math.random() * 0.7) / 13 * TAU; MARK[MARK.length - 1].c.push([a, 1.25 + Math.random() * 0.75, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.7]); }
    for (i = 0; i < 26; i++) { a = i / 26 * TAU; K.chip({ k: "dust", x: M.x + Math.cos(a) * 92, y: M.y + Math.sin(a) * 74, vx: Math.cos(a) * (90 + i * 31 % 70), vy: Math.sin(a) * 66, vz: 14, max: 0.6, hz: M.hz, c: i % 3 ? "#8a7468" : "#d8a850" }); }
    for (i = 0; i < 16; i++) { a = Math.random() * TAU; K.chip({ k: "ember", x: M.x + Math.cos(a) * 80, y: M.y + Math.sin(a) * 60, z: 10, vx: Math.cos(a) * 150, vy: Math.sin(a) * 90, vz: 90 + Math.random() * 130, max: 0.8, hz: M.hz, c: "255,200,90" }); }
    RING.push({ x: M.x, y: M.y, r: R, t: 0 }); H.fx.stop(0.11); H.fx.frame("heavy", C); H.fx.punch(0.09); H.fx.shake(18); H.fx.kick(0, 1, 12); H.sfx.palm("slam"); H.buzz([50, 20, 70]);
    K.near(M.x, M.y, R, function (f) {
      var dx = f.x - M.x, dy = f.y - M.y, under = Math.hypot(dx, dy * 1.15) < r + f.r; H.world.hurt(f, under ? d : d * X.PALM.side, C, dx, dy || 1, true); if (under) n++; if (f.dead || f.boss) return;
      if (under && K.light(f)) { M.all.push(f); f.vx = f.vy = 0; f.stun = 0.4; } else if (!under) { f.vx *= 2.2; f.vy *= 2.2; f.stun = Math.max(f.stun || 0, 0.3); }
    });
    W.bad = W.bad.filter(function (b) { if (Math.hypot(b.x - M.x, b.y - M.y) > R) return true; K.chip({ k: "ember", x: b.x, y: b.y + 20, z: 14, vz: 60, c: C, max: 0.4 }); return false; });
    if (n > 5) K.say(M.x, M.y - 150, "쾅!", C);
  }
  function press() { // 한 박 뒤 한 번 더 꾹
    var d = K.dmg("bell", X.PALM.k); M.again = true; M.lit = 0.7; M.sq = 0.8; H.palmfx.slam(M, true); H.fx.shake(9); H.fx.punch(0.03); H.sfx.palm("press"); K.near(M.x, M.y, X.PALM.r, function (f) { H.world.hurt(f, d, C, f.x - M.x, f.y - M.y || 1, true); });
  }
  function strike(perfect) {
    if (W.over) return; if (!W.chain) return push(perfect); if (!M || M.m !== "sky" || M.land) return; // 누르는 동안은 기운이 하늘의 손바닥으로 빨려 올라감
    M.n++; M.lit = Math.max(M.lit, 0.6); for (var i = 0; i < 6; i++) { var a = Math.random() * TAU; K.chip({ k: "ember", x: M.x + Math.cos(a) * 90, y: M.y + Math.sin(a) * 60, z: 4, vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 40, vz: 260, max: 0.6, hz: M.hz, c: "255,210,110" }); }
  }
  function step(dt) {
    H.palmfx.step(dt); RING = RING.filter(function (r) { return (r.t += dt) < 0.5; }); MARK = MARK.filter(function (r) { return (r.t += dt) < 2.6; }); fly(dt); if (W.over) { if (M && M.m === "sky") M = null; return; }
    if (M && M.room !== W.room) { M = null; MARK = []; RING = []; SHOT = []; } var c = W.chain, left;
    if (c && (!M || M.m === "rest") && (!c.palm || c.end - H.music.beat() > 1.6)) { c.palm = true; gather(); } // 얼마 안 남았으면 다시 모으지 않음
    if (!M) return; M.lit *= Math.exp(-dt * 5); M.sq *= Math.exp(-dt * 10); K.lift(M, dt);
    if (M.m === "sky") {
      var t = M.land ? null : boss(); if (t) { M.x += (t.x - M.x) * Math.min(1, dt * 4); M.y += (t.y - M.y) * Math.min(1, dt * 4); } // 떨어지기 전까지 본체를 따라감
      if (!M.land) { left = c ? c.end - H.music.beat() : 0; if (!c) drop(Math.max(M.b0 + 1, Math.ceil((K.b + 0.35) * 2) / 2)); else if (K.b >= M.b0 + FULL - 0.5) drop(M.b0 + FULL); else if (left < 0.5) drop(Math.max(K.b + 0.3, Math.round(K.b + left))); }
      else if (K.b >= M.land) slam();
    } else if (M.m === "on") { M.all = M.all.filter(function (f) { return !f.dead; }); M.all.forEach(function (f) { f.vx = f.vy = 0; f.stun = 0.15; }); if (K.b >= M.land + 1 && !M.again) press(); if (K.b >= M.land + END) { M.m = "rest"; M.all = []; } }
  }

  // ---------- 칠하기 ----------
  function sheet(w, h) { var t = document.createElement("canvas"); t.width = w; t.height = h; t.g = t.getContext("2d"); t.I = t.g.createImageData(w, h); t.o = new Uint32Array(t.I.data.buffer); t.last = ""; return t; }
  function map() { if (!MAP) { job = job || mapping(); while (!job.next().done); } return MAP; }
  function* mapping() { // 지도를 읽어 각도마다 [안쪽 칸들, 불꼬리 칸들] 로. 오래 걸려서 나눠서 할 수 있게 함
    var L = [], Z, c = document.createElement("canvas"), g, d, k, x, y, i, j, a, b, rnd = 7, t, n = 128, im = P.img("palm"); c.width = im.width; c.height = im.height; g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); d = g.getImageData(0, 0, c.width, c.height).data; yield;
    for (k = 0; k < 12; k++) { // 0~2 하늘에서 떨어지는 손등 · 3 바닥 자국(손바닥) · 4~11 내지르는 손 (오른쪽부터 시계 방향)
      var I = [], F = [], w = k < 4 ? PW : SW, h = k < 4 ? PH : SH, ox = k < 4 ? k * PW : (k - 4) * SW, oy = k < 4 ? 0 : PH * 2, q = k < 4 ? w : AW, p = k < 4 ? 0 : PAD; for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = ((y + oy) * c.width + ox + x) * 4; j = ((y + oy + h) * c.width + ox + x) * 4; a = d[j]; b = d[j + 1]; if (a > 20) I.push((y + p) * q + x + p, d[i], d[i + 1], d[i + 2], a); else if (k < 3 && (b > 12 || d[j + 2] > 12)) F.push(y * w + x, b, d[j + 2]); } L.push({ I: new Uint16Array(I), F: new Uint16Array(F) }); yield;
    }
    Z = new Float32Array(n * n); function r() { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; }
    for (var o of [[4, 1], [8, 0.6], [16, 0.4], [32, 0.22]]) { var q = o[0], G = new Float32Array(q * q), s; for (s = 0; s < q * q; s++) G[s] = r(); for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var fx = x * q / n, fy = y * q / n, ix = fx | 0, iy = fy | 0, jx = (ix + 1) % q, jy = (iy + 1) % q; fx -= ix; fy -= iy; fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); Z[y * n + x] += o[1] * ((G[iy * q + ix] * (1 - fx) + G[iy * q + jx] * fx) * (1 - fy) + (G[jy * q + ix] * (1 - fx) + G[jy * q + jx] * fx) * fy); } yield; }
    a = 9; b = -9; for (i = 0; i < n * n; i++) { a = Math.min(a, Z[i]); b = Math.max(b, Z[i]); } for (i = 0; i < n * n; i++) Z[i] = (Z[i] - a) / (b - a);
    t = { a: new Float32Array(256), b: new Float32Array(256) }; for (i = 0; i < 256; i++) { t.a[i] = 0.2 + 0.24 * i / 255 + 0.36 * Math.exp(-Math.pow((i / 255 - 0.5) / 0.045, 2)); t.b[i] = 0.2 * Math.exp(-Math.pow((i / 255 - 0.48) / 0.05, 2)); } L.T = t; // 밝은 실 같은 기운
    BIG = sheet(PW, PH); SMALL = [0, 1, 2].map(function () { return sheet(AW, AH); }); NZ = Z; MAP = L;
  }
  function view(n) { return 4 + (Math.round(n / 2) & 7); } // 아래로 나가면 손바닥, 위로 나가면 손등이 보임
  function wind(n, k0) { var k = n + k0 * 16; if (!WIND[k]) { BLOW[k] = BLOW[k] || blow(n, k0); while (!BLOW[k].next().done); BLOW[k] = null; } return WIND[k]; }
  function* blow(n, k0) { // 내지른 손바닥의 불기운: 나가는 쪽(16방향)에서 갈라져 온 길로 길게 흩날림. [칸, 세기, 길 따라, 길 가로] 묶음
    var key = n + k0 * 16, I = map()[k0].I, on = new Uint8Array(AW * AH), fat = new Uint8Array(AW * AH), c = Math.cos(n * TAU / 16), s = Math.sin(n * TAU / 16), L = [], i, k, x, y, u, v, X0, Y0, al, ac; for (i = 0; i < I.length; i += 5) if (I[i + 4] > 127) on[I[i]] = 1;
    for (y = 5; y < AH - 5; y++) for (x = 5; x < AW - 5; x++) if (on[y * AW + x] && !(on[y * AW + x - 1] && on[y * AW + x + 1] && on[(y - 1) * AW + x] && on[(y + 1) * AW + x])) for (v = -4; v <= 4; v++) for (u = -4; u <= 4; u++) if (u * u + v * v < 19) fat[(y + v) * AW + x + u] = 1;
    for (y = 0; y < AH; y++) { if (y % 24 === 0) yield; for (x = 0; x < AW; x++) { i = y * AW + x; if (on[i]) continue; al = x * c + y * s; ac = (y - PAD - 70) * c - (x - PAD - SX) * s; for (k = 0; k < TAIL; k += 2) { v = ac * k / TAIL * 0.5; X0 = Math.round(x + c * k - s * v); Y0 = Math.round(y + s * k + c * v); if (X0 < 0 || Y0 < 0 || X0 >= AW || Y0 >= AH) { k = TAIL; break; } if (fat[Y0 * AW + X0] || on[Y0 * AW + X0]) break; } if (k >= TAIL) continue; L.push(i, Math.round(255 * (k ? 1 - k / TAIL : 0.72)), Math.round(al * 0.7 + 512) & 127, Math.round(ac * 2.4 + 1024) & 127); } }
    WIND[key] = new Uint16Array(L);
  }
  // 손바닥 한 장: k 각도 · lit 번쩍 · on 나타난 정도(0~1) · fire 불꼬리. 1초에 스무 장만 새로 칠함
  function paint(k, lit, on, fire, to) { // to = 내지른 것 {k: 몇 번째 종이, n: 방향}
    var m = map()[k], tex = k < 4 ? BIG : SMALL[to ? to.k : 0], PW = tex.width, f = Math.floor(W.t * 20), key = f + "/" + k + "/" + Math.round(on * 12) + "/" + Math.round(lit * 8) + "/" + (fire ? 1 : 0) + (to ? "/" + to.n : ""); if (key === tex.last) return tex; tex.last = key;
    var o = tex.o, I = m.I, F = m.F, i, q, x, y, u, v, n, L, b, t1 = f * 1.3 | 0, t2 = f * 2.2 | 0, t3 = f * 9, A = MAP.T.a, B = MAP.T.b, cut = (1 - on) * 1.15 - 0.08, dim = k < 3 || k > 8 ? 0.74 : 1; o.fill(0);
    for (i = 0; i < I.length; i += 5) { q = I[i]; u = I[i + 2]; v = I[i + 3]; n = NZ[((v - t2) & 127) << 7 | (u + t1) & 127]; if (n < cut) continue; x = q % PW; y = (q / PW) | 0; b = B4[(y & 3) << 2 | x & 3] / 16; if (I[i + 4] < 250 && I[i + 4] / 255 + n * 0.5 - 0.3 < b * 0.7) continue; L = I[i + 1] / 255; L += (A[n * 255 | 0] + B[NZ[((v * 2 - t2) & 127) << 7 | (u + 40) & 127] * 255 | 0]) * (1 - L * 0.6) * dim + lit * 0.27; if (n < cut + 0.07 && on < 1) L = 1; L = L * 7.6 + (b - 0.5) * 0.55; o[q] = GOLD[L < 0 ? 0 : L > 7 ? 7 : L | 0]; }
    if (to) for (F = wind(to.n, k), i = 0; i < F.length; i += 4) { n = F[i + 1] / 255 - NZ[((F[i + 2] + t3) & 127) << 7 | F[i + 3]] * 0.95; if (n <= 0) continue; q = F[i]; L = n * 7.3 + B4[((q / PW) & 3) << 2 | (q % PW) & 3] / 16 - 0.5; o[q] = FIRE[L < 0 ? 0 : L > 4 ? 4 : L | 0]; }
    else if (fire) for (v = M && M.from < 0 ? 2 : 1, i = 0; i < F.length; i += 3) { q = F[i]; x = q % PW; y = (q / PW) | 0; n = F[i + v] / 255 - NZ[((y + t3) & 127) << 7 | (x * 2 + (v > 1 ? 1024 - y * 0.66 : y * 0.66)) & 127] * 0.95; if (n <= 0) continue; L = n * 7.3 + B4[(y & 3) << 2 | x & 3] / 16 - 0.5; o[q] = FIRE[L < 0 ? 0 : L > 4 ? 4 : L | 0]; }
    tex.g.putImageData(tex.I, 0, 0); return tex;
  }
  function shape(k) { // 바닥의 손바닥: 0 = 눌린 자리(어두움) · 1 = 달아오른 금 · 2 = 떨어질 자리의 테두리
    return P.paint("palm_mark" + k, PW, PH, function (g) { var I = map()[3].I, i, x, y, s; for (i = 0; i < I.length; i += 5) { x = I[i] % PW; y = (I[i] / PW) | 0; s = I[i + 1]; if (I[i + 4] < 150 && B4[(y & 3) << 2 | x & 3] * 10 > I[i + 4]) continue; if (!k) g.fillStyle = s > 120 ? "#050307" : "#0c070c"; else if (k === 2 ? s > 205 : s > 88) g.fillStyle = s > 180 ? "#ffe9a0" : s > 130 ? "#f0a93a" : "#b4631c"; else continue; g.fillRect(x, y, 1, 1); } });
  }
  function sky() { // 지금 [x, y, 각도, 나타난 정도] (도트)
    var x = K.ax(M.x), y = K.ay(M.y), z0 = Math.max(74, Math.min(236, y - 124)), on = Math.max(0, Math.min(1, (K.b - M.b0 + 0.1) / 0.75)), u, k, up; if (!M.land) return [x + 46 * M.from, y - z0 + Math.round(Math.sin(W.t * 2.6) * 3), 0, on];
    u = Math.min(1, (K.b - M.f0) / Math.max(0.1, M.land - M.f0)); up = u < 0.35 ? Math.sin(u / 0.35 * Math.PI / 2) : 1; k = Math.pow(Math.max(0, (u - 0.3) / 0.7), 2.3); return [x + Math.round((46 + 7 * up) * M.from * (1 - k)), y - Math.round((z0 + 15 * up) * (1 - k)), k < 0.4 ? 0 : k < 0.84 ? 1 : 2, Math.max(on, u)]; // 떨어지기 직전 살짝 물러남
  }
  function air() {
    var s = sky(), g = P.q, a = Math.max(0, Math.min(1, (K.b - M.b0 + 0.1) / 0.5)) * (M.land ? Math.max(0, Math.min(1, (M.land - K.b) / 0.3)) : 1), i, k, t, n = Math.min(FULL, M.n); k = K.ay(M.y); H.palmfx.sky(M, K.ax(M.x) + 46 * M.from, Math.max(38, k - Math.max(74, Math.min(236, k - 124)) - 96), M.land ? K.b - M.f0 : 0, M.land ? Math.min(1, 0.3 + (M.land - K.b) / 0.4) : a, W.t); if (s[3] <= 0) return; t = paint(s[2], Math.min(1, M.lit * 0.7 + n * 0.05), s[3], !!M.land || n > 2);
    k = Math.abs(s[0] - K.ax(W.x)) < 76 && s[1] + 70 > K.ay(W.y) - 58 && s[1] - 120 < K.ay(W.y) ? 0.6 : 1; if (M.land) for (i = 2; i > 0; i--) { g.globalAlpha = k * 0.22 * (3 - i); g.drawImage(t, s[0] - CX + i * 7 * M.from, s[1] - CY - i * 20); } // 떨어지는 잔상. 이단을 가리면 비침
    g.globalAlpha = k; g.drawImage(t, s[0] - CX, s[1] - CY); g.globalAlpha = 1; P.light("255,200,90", s[0], s[1] - 20, 96, (0.16 + n * 0.05) * s[3] + M.lit * 0.25);
  }
  function hand(p) { // 내지른 손바닥: 불기운과 금빛 실이 온 길로 흘러감
    var g = P.q, x = K.ax(p.x), y = K.ay(p.y) - 14, t = paint(view(p.n), 0.12, 1, true, p), a = Math.min(1, (X.PALM.far - p.go) / 60, 0.4 + p.go / 190), z = Math.min(1, 0.4 + p.go / 170), i, m = P.ramp("255,205,100"), q, u, l, x0, y0, w = Math.round(AW * z), h = Math.round(AH * z);
    H.palmfx.front(p, x, y, a * 0.9); for (i = 0; i < 10; i++) { u = (p.t * 3.4 + i * 0.37) % 1; q = (i * 7 % 10 - 4.5) * 8; l = 10 + i * 5 % 14; u = 14 + u * 74; if (u > p.go / P.U + 10) continue; x0 = x - p.s * q - p.c * u; y0 = y - 22 + p.c * q - p.s * u; g.globalAlpha = a * (1 - u / 96); g.fillStyle = m[3 + i % 3]; P.line(g, x0, y0, x0 - p.c * l, y0 - p.s * l, i % 3 ? 1 : 2); }
    for (i = 2; i >= 0; i--) { g.globalAlpha = a * (i ? 0.13 * (3 - i) : 1); g.drawImage(t, 0, 0, AW, AH, x - Math.round((SX + PAD) * z + p.c * i * 12), y - Math.round((SY + PAD) * z + p.s * i * 12), w, h); } g.globalAlpha = 1; P.light("255,200,90", x, y - 20, 46, 0.3 * a);
  }
  function floor() { // 바닥에 눌린 손바닥
    var x = K.ax(M.x), y = K.ay(M.y), g = P.q, u = K.b - M.land, on = u < 1.05 ? 1 : Math.max(0, 1 - (u - 1.05) / (END - 1.05)), t = paint(2, M.lit, on, false); g.globalAlpha = K.veil(M.x, M.y + 60, 84, 190) < 1 ? 0.55 : 1; g.drawImage(t, x - CX, y - CY + Math.round(M.sq * 3)); g.globalAlpha = 1; if (M.lit > 0.05) P.light("255,210,110", x, y - 24, 112, 0.5 * M.lit);
  }
  function marks() {
    var g = P.q; MARK.forEach(H.hill.lifted(function (r) {
      var x = K.ax(r.x), y = K.ay(r.y), a = Math.min(1, (2.6 - r.t) / 0.7), h = Math.max(0, 1 - r.t / 1.7), m = P.ramp(C);
      r.c.forEach(function (v) { var q = v[0] + v[2], x0 = x + Math.cos(v[0]) * 48, y0 = y - 10 + Math.sin(v[0]) * 48, x1 = x + Math.cos(q) * 62 * v[1] * 0.85, y1 = y - 10 + Math.sin(q) * 50 * v[1] * 0.85, x2 = x + Math.cos(q + v[3] * 0.3) * 62 * v[1], y2 = y - 10 + Math.sin(q + v[3] * 0.3) * 50 * v[1]; g.globalAlpha = a; g.fillStyle = "#08060e"; P.line(g, x0, y0, x1, y1, 2); P.line(g, x1, y1, x2, y2); if (h > 0.35) { g.globalAlpha = a * h; g.fillStyle = m[h > 0.75 ? 5 : 3]; P.line(g, x0, y0, x1, y1); } });
      g.globalAlpha = a * 0.62; g.drawImage(shape(0), x - CX, y - CY); if (h > 0) { g.globalAlpha = a * Math.ceil(h * 6) / 6; g.drawImage(shape(1), x - CX, y - CY); } g.globalAlpha = 1;
    }));
  }
  function* part(n) { var k0 = view(n), k = n + k0 * 16; if (WIND[k]) return; BLOW[k] = BLOW[k] || blow(n, k0); while (!WIND[k] && !BLOW[k].next().done) yield; BLOW[k] = null; } // 나눠서 만드는 중에 먼저 쓰이면 wind() 가 남은 것을 마저 함
  H.warm.add("bell", function () {
    var A = [function* () { if (!MAP) { job = job || mapping(); while (!MAP && !job.next().done) yield; } }], n; for (n = 0; n < 16; n++) A.push(part.bind(null, n)); [0, 1].forEach(function (k) { A.push(shape.bind(null, k)); });
    return A.concat(H.palmfx.warm(), K.bits("rock", 5), [0, 1].map(function (i) { return P.art.waves.bind(null, reach() / P.U * (1 - i * 0.16), i ? "255,170,70" : C, 0.83, !i); }));
  });
  H.palm = K.add("bell", {
    lines: function () { if (!LINE) { LINE = { w: PW, h: PH, cx: CX, cy: CY, L: [] }; var I = map()[3].I, i; for (i = 0; i < I.length; i += 5) if (I[i + 4] > 150 && I[i + 1] > 172) LINE.L.push(I[i] % PW, (I[i] / PW) | 0); } return LINE; }, reset: function (w) { H.palmfx.reset(); W = w; M = null; RING = []; MARK = []; SHOT = []; }, strike: strike, step: step, state: function () { return { m: M && M.m !== "rest" ? M.m : SHOT.length ? "push" : "rest", x: M ? M.x : 0, y: M ? M.y : 0, M: M, S: SHOT }; }, holds: function (f) { return !!M && M.m === "on" && M.all.indexOf(f) >= 0; },
    under: function () {
      marks(); H.palmfx.under(); if (M && M.m === "sky") H.hill.up(M.hz || 0, function () { var u = M.land ? 1 : Math.min(0.75, (K.b - M.b0 + 0.1) / 3), x = K.ax(M.x), y = K.ay(M.y), g = P.q; g.globalAlpha = 0.14 + 0.4 * u; g.drawImage(shape(0), x - CX, y - CY); if (Math.floor(W.t * 12) & 1) { g.globalAlpha = 0.25 + 0.45 * u; g.drawImage(shape(2), x - CX, y - CY); } g.globalAlpha = 1; }); // 떨어질 자리: 손 그늘
      RING.forEach(H.hill.lifted(function (r) { var x = K.ax(r.x), y = K.ay(r.y), i, u; for (i = 0; i < 2; i++) { u = (r.t - i * 0.07) / 0.36; if (u > 0 && u < 1) P.art.wave(x, y, r.r / P.U * (1 - i * 0.16), u, i ? "255,170,70" : C, 0.83, !i); } }));
    },
    stand: function (L) { SHOT.forEach(function (p) { L.push([p.y + 12, function () { H.hill.up(p.hz || 0, function () { hand(p); }); }]); }); if (M && M.m === "on") L.push([M.y + 62, function () { H.hill.up(M.hz || 0, floor); }]); },
    over: function () {
      if (M && M.m === "sky") H.hill.up(M.hz || 0, air); MARK.forEach(H.hill.lifted(function (r) { if (r.t > 0.45 && r.t < 2.1) H.palmfx.rise(K.ax(r.x), K.ay(r.y), W.t, Math.min(1, (r.t - 0.45) * 2.2, (2.1 - r.t) * 1.4) * 0.9); })); H.palmfx.over();
    },
    plain: function (g) { // 도트 그림이 없는 기기: 간단한 손바닥
      function draw(x, y, k, hot) { g.fillStyle = "rgba(255,214,110," + (hot ? 0.8 : 0.5) + ")"; g.strokeStyle = "#fff0b8"; g.lineWidth = 3; g.lineJoin = "round"; g.beginPath(); [[-70, 30], [-78, -40], [-58, -62], [-52, -150], [-26, -152], [-22, -74], [-16, -172], [12, -172], [14, -74], [24, -154], [48, -150], [44, -66], [54, -116], [74, -110], [72, 10], [48, 62], [-36, 62]].forEach(function (p, i) { g[i ? "lineTo" : "moveTo"](x + p[0] * k, y + p[1] * k); }); g.closePath(); g.fill(); g.stroke(); }
      SHOT.forEach(function (p) { draw(p.x, p.y, 0.5, false); }); if (!M || M.m === "rest") return; var u = M.land ? Math.min(1, (K.b - M.f0) / Math.max(0.1, M.land - M.f0)) : 0; draw(M.x, M.y - (M.m === "sky" ? 320 * (1 - u * u * u) : 0), 1, M.lit > 0.3);
    }
  });
  H.palm.art = function (k, n) { return paint(k, 0, 1, true, n === undefined ? null : { k: 0, n: n }); };
})();
