/**
 * 배틀 도트 (battle_px) — 이단 · 동료 · 원귀의 움직임과 공격 순서. 전장을 도트로 그림
 * - 규칙은 하나도 안 건드림: battle_rules.js 의 B.events 와 battle_power.js 의 일들을 꺼내 "보여 주기"만 함
 * - 내 판정 한 번 = 이단의 기공포(바로) + 릴 첫 칸 동료의 기술. 셋이 맞으면 모두 함께
 * - 상대 공격 한 번 = 대장이 쉬고 있으면 대장의 기술(두 가지를 번갈아), 아니면 부하의 기술
 * - 그림이 아직 안 왔거나 못 받으면 예전 그림(battle_field.js 의 B.draw)으로 그림
 * 순서: hunt_pxdata · battle_pxdata · hunt_pxlib · battle_pxkit · battle_pxart · battle_pxstage → 이 파일 → battle_power_fx
 */
(function () {
  var L = window.GangsiLab, S = L.stage, B = S.battle, P = window.GangsiHunt.px, K = B.pxk, ST = B.pxStage, C = window.GangsiPxData.chars, E = B.ELEMENTS, G = window.GangsiSpirits;
  var KI = { fire: "255,120,40", ice: "110,215,255", burn: "255,75,105", sleep: "190,150,255" }, R = Math.round, TAU = Math.PI * 2;
  var X = (B.px = { on: false, off: /[?&]px=0/.test(window.location.search) }), last = 0, me0 = null, me = null, boss = null, right = true, cut = null, ult = 0, orb = 0, bossAlt = 0, lead = 0, endAt = 0, face = 0;

  // ---------- 그림 준비 ----------
  function good(n) { var i = P.img(n); return !!(i.complete && i.naturalWidth); }
  var SP = B.spirit, foeSheet = SP ? P.sheetOf(SP) : "bt_baek", foeWho = SP ? (SP.low ? "lw_" : "") + SP.id : "baek", foeRgb = K.rgb(SP ? SP.color : "#6fe0d0");
  var CORE = ["fx", "idan", "idan_ki", ST.src, foeSheet];
  if (!X.off) CORE.forEach(P.img);
  function unitSheet(id) { var u = B.UNITS[id], s = u && u.spr ? "bt_" + (id === "mimi" && L.rewards && L.rewards.mimiSkin ? L.rewards.mimiSkin() : u.spr) : ""; return C[s] ? s : ""; }
  function unitRgb(id) { var s = G && (G.byId(id) || G.lowById(id.replace(/^lw_/, ""))); return s ? K.rgb(s.color) : B.UNITS[id] && B.UNITS[id].color ? K.rgb(B.UNITS[id].color) : "255,205,90"; }

  // ---------- 배우 ----------
  // F = 적을 보는 쪽(+1 오른쪽)
  function actor(sheet, who, rgb, F, big) { return { sh: sheet, who: who, c: rgb, F: F, big: big, x: null, y: 0, st: "idle", t0: 0, alt: 0, flash: 0, kb: 0, seed: Math.random() * 9 }; }
  // 몸 그리기. o = { flip, bob 윗몸 내리기, leg 다리 뒤집기, sx, sy, rot, c 한 색, scan 사라지는 정도, cut 땅속에 잠긴 정도, a }
  function body(sh, n, x, y, o) {
    var r = C[sh] && C[sh][n], q = P.q, im, h, l, i, s; if (!r) return; x = R(x); y = R(y);
    if (o.a !== undefined) q.globalAlpha = o.a;
    if (o.rot || o.sx || o.sy) { P.chr(sh, n, x, y, { flip: o.flip, rot: o.rot, sx: o.sx, sy: o.sy, c: o.c, lit: !o.c }); q.globalAlpha = 1; return; }
    im = o.c ? P.sil(sh, o.c) : P.lit(sh); h = r[3]; l = o.flip ? r[2] - r[4] : r[4];
    q.save(); q.translate(x, y); if (o.flip) q.scale(-1, 1); l = -r[4];
    if (o.scan) for (i = 0; i < h; i++) { s = (i * 7 + 3) % 11 / 11; if (s < o.scan) continue; q.drawImage(im, r[0], r[1] + i, r[2], 1, l + R(Math.sin(i * 0.6 + K.t * 20) * o.scan * 5), i - h - R(o.scan * (o.rise || 0) * (1 - i / h)), r[2], 1); }
    else if (o.cut) { h = R(r[3] * (1 - o.cut)); if (h > 0) q.drawImage(im, r[0], r[1], r[2], h, l, -h, r[2], h); }
    else {
      s = R(h * 0.72); i = o.bob || 0; q.drawImage(im, r[0], r[1], r[2], s, l, -h + i, r[2], s);
      if (o.leg) { q.scale(-1, 1); q.drawImage(im, r[0], r[1] + s, r[2], h - s, -(r[2] + l), s - h, r[2], h - s); } else q.drawImage(im, r[0], r[1] + s, r[2], h - s, l, s - h, r[2], h - s);
    }
    q.restore(); q.globalAlpha = 1;
  }
  function view(a, act) { // 지금 보일 그림 이름과 뒤집기
    var b = a.big ? "b_" : "", set = C[a.sh], n;
    if (act) { n = b + (act === 2 && set[b + "action2"] ? "action2" : "action"); if (set[n]) return { n: n, flip: a.F < 0 }; }
    return { n: b + (a.F > 0 ? "right" : "left"), flip: false };
  }

  // ---------- 움직임 ----------  s = 흐른 초(빠르기 맞춤), D = 적 앞까지 거리
  var LAUNCH = { cast: 0.18, dash: 0.24, leap: 0.32, blink: 0.27, spin: 0.2, scream: 0.16, sink: 0.26 }, LONG = 0.78;
  function seg(s, a, b) { return Math.max(0, Math.min(1, (s - a) / (b - a))); }
  function move(mv, s, D, F, big) {
    var o = { dx: 0, dy: 0, act: s > 0.09 && s < 0.62 }, w = seg(s, 0, 0.12) * (1 - seg(s, 0.12, 0.2)), k, b;
    o.dx = -F * 5 * w; o.sy = 1 - 0.09 * w; o.sx = 1 + 0.05 * w;
    if (mv === "dash") { k = seg(s, 0.14, 0.24); b = seg(s, 0.46, 0.76); o.dx += D * (k * (2 - k) - b * b * (3 - 2 * b)); o.fast = s > 0.14 && s < 0.3; o.dy = -Math.sin(b * Math.PI) * 5; }
    else if (mv === "leap") { k = seg(s, 0.12, 0.32); b = seg(s, 0.48, 0.76); o.dx += D * (k - b); o.dy = -Math.sin(k * Math.PI) * (big ? 38 : 30) - Math.sin(b * Math.PI) * 14; o.fast = s > 0.12 && s < 0.34; if (s > 0.32 && s < 0.42) { o.sy = 0.9; o.sx = 1.08; } }
    else if (mv === "blink") { k = s < 0.2 ? seg(s, 0.08, 0.2) : s < 0.32 ? 1 - seg(s, 0.22, 0.32) : s < 0.6 ? seg(s, 0.48, 0.56) : 1 - seg(s, 0.6, 0.7); o.scan = k; if (s > 0.2 && s < 0.57) o.dx = D * 0.92; }
    else if (mv === "spin") { if (s > 0.14 && s < 0.5) { o.turn = Math.floor(s * 22) % 2; o.dx += D * 0.35 * Math.sin(seg(s, 0.14, 0.5) * Math.PI); o.fast = true; } }
    else if (mv === "scream") { if (s > 0.12 && s < 0.6) { o.dx += Math.floor(s * 40) % 2 ? 1 : -1; o.sy = 1.04; } }
    else if (mv === "sink") { o.cut = s < 0.5 ? seg(s, 0.08, 0.24) : 1 - seg(s, 0.5, 0.68); }
    else o.dx += F * 5 * seg(s, 0.14, 0.2) * (1 - seg(s, 0.3, 0.6));
    return o;
  }
  function hurt(a, p, c) { if (K.t > (a.fl || 0)) { a.flash = K.t + (p > 1 ? 0.06 : 0.035); a.fl = K.t + 0.26; } // 연타에 계속 하얘지지 않게 쉬었다 번쩍
    a.kb = Math.max(a.kb, p * 2.4); a.fc = c; }
  // 배우 a 가 자기 기술을 씀. s = 크기, foe = 맞는 배우
  function act(a, foe, s, alt) {
    var set = B.pxSkill[a.who] || B.pxSkill.etc, sk = set[alt ? 1 : 0], mv = sk[0], rate = a.big ? 1 : 1.4, busy = a.st === "atk" && K.t - a.t0 < LONG / rate * 0.6;
    if (!busy) { a.st = "atk"; a.t0 = K.t; a.mv = mv; a.alt = alt ? 2 : 1; a.rate = rate; a.D = foe.x - a.F * (foe.big ? 30 : a.big ? 44 : 22) - a.x; } else a.alt = alt ? 2 : 1;
    K.at(busy ? 0.06 : LAUNCH[mv] / rate, function () {
      var p = place(a), h = a.big ? 58 : 26, fh = foe.big ? 54 : foe === me ? 30 : 24;
      B.pxCast(a.who, alt, { x0: p.x + a.F * (a.big ? 26 : 12), y0: p.y - h, g0: p.y, x1: foe.x, y1: foe.y - fh, g1: foe.y, F: a.F, c: a.c, s: s,
        hit: function (n) { K.hit(foe.x + (Math.random() - 0.5) * 12, foe.y - fh + (Math.random() - 0.5) * 14, a.c, Math.min(n, a.big || s > 0.7 ? 3 : 2)); hurt(foe, n, a.c); } });
    });
  }
  function place(a) { // 지금 자리와 자세
    var o = a.st === "atk" ? move(a.mv, (K.t - a.t0) * a.rate, a.D, a.F, a.big) : { dx: 0, dy: 0 }; o.x = a.x + o.dx - a.F * a.kb; o.y = a.y + o.dy; return o;
  }

  function drawActor(a, bounce, o) { // o = { sleep, slow, burn, charge }
    if (a.x === null) return; var q = P.q, s = K.t - a.t0, p, v, d, bob = bounce > 0.55 ? 1 : 0, walk;
    if (a.st === "atk" && s * a.rate > LONG) a.st = "idle";
    p = place(a); a.kb *= 0.86; if (a.kb < 0.4) a.kb = 0;
    if (a.st === "down") { d = seg(s, 0, 0.18); p.x -= a.F * d * 16; p.rot = -a.F * (s < 0.7 ? d : 1 - seg(s, 0.7, 0.9)) * 0.5; if (s > 0.9) a.st = "idle"; }
    v = view(a, o.charge ? 1 : a.st === "atk" && p.act ? a.alt : 0); if (p.turn) v.flip = !v.flip;
    P.shadow(R(p.x), a.y + 1, Math.max(3, R((a.big ? 26 : 11) * (1 + p.dy / 90) * (p.cut ? 1 - p.cut * 0.6 : 1))));
    if (a.st === "in") { d = seg(s, 0, 0.3); p.y -= Math.sin(d * Math.PI) * 26; p.x += (a.from - a.x) * (1 - d); if (d >= 1) { a.st = "idle"; K.bits(a.x, a.y, 6, a.c, { v: 40, up: 20 }); } }
    if (p.fast) [0.035, 0.07].forEach(function (b, i) { var g = move(a.mv, (K.t - a.t0) * a.rate - b, a.D, a.F, a.big); body(a.sh, v.n, a.x + g.dx, a.y + g.dy, { flip: v.flip, c: "rgb(" + a.c + ")", a: 0.42 - i * 0.18 }); });
    walk = a.st === "idle" && a.vx; if (o.charge) p.x += Math.floor(K.t * 30) % 2;
    var opt = { flip: v.flip, bob: p.sy && p.sy !== 1 ? 0 : a.st === "idle" ? (o.sleep ? 2 + (Math.sin(K.t * 2) > 0 ? 1 : 0) : a.big ? (Math.sin(K.t * 2.3 + a.seed) > 0 ? 1 : 0) : bob) : 0, leg: walk && Math.floor(K.t * 9 + a.seed) % 2, rot: p.rot, scan: p.scan, cut: p.cut };
    if (a.st === "atk" && !p.scan && !p.cut && (Math.abs(p.sy - 1) > 0.02)) { opt.sx = p.sx; opt.sy = p.sy; }
    if (a.st === "idle" && !a.big && !o.sleep && !walk && bob) p.y -= 1;
    if (a.gone !== undefined) { opt.scan = Math.min(0.98, a.gone); opt.rise = 26; opt.rot = 0; opt.sx = opt.sy = 0; }
    if (a.big && !p.scan && !p.cut) P.light(a.c, R(p.x), R(p.y - 48), 63, 0.24);
    body(a.sh, v.n, p.x, p.y, opt); if (K.t < a.flash) { opt.c = "#ffffff"; opt.a = 0.75; body(a.sh, v.n, p.x, p.y, opt); }
    a.top = p.y - (a.big ? 104 : 44); a.px = p.x;
    if (o.slow && !opt.c) { opt.c = "#7fdcff"; opt.a = 0.3; body(a.sh, v.n, p.x, p.y, opt); P.fx("frozen", P.loop("frozen", K.t, 3), R(p.x), a.y + 3, 1, a.big ? 2 : 1); }
    if (o.burn) { P.fx("burn", P.loop("burn", K.t, 11), R(p.x - (a.big ? 15 : 5)), a.y, 1); P.fx("burn", P.loop("burn", K.t + 0.3, 11), R(p.x + (a.big ? 14 : 6)), a.y - (a.big ? 9 : 2), 1); }
    if (o.sleep && Math.random() < 0.03) K.num(p.x + a.F * 8, a.top + 12, "z", "#d9c8ff", a.big ? 2 : 1);
  }

  // ---------- 이단 ----------
  var HAND = { a: [20, 29], b: [23, 30], c: [20, 31] };
  function drawIdan(bounce) {
    var q = P.q, flip = me.F < 0, s = K.t - me.t0, x, y = me.y, r, k, m, h, c = KI[B.me.feel], draw = S.debug && S.debug.isDrawing && S.debug.isDrawing(), pose = me.st, dur = pose === "c" ? 0.5 : 0.26;
    if ((pose === "a" || pose === "b" || pose === "c") && s > dur) pose = me.st = "idle"; me.kb *= 0.84; if (me.kb < 0.4) me.kb = 0; x = R(me.x - me.F * me.kb);
    P.shadow(x, y + 1, 11);
    if (B.result === "lose") { k = seg(K.t - endAt, 0, 0.5); body("idan", "right", x, y, { flip: flip, rot: me.F * k * 1.45 }); return; }
    if (P0().combo >= 10 || P0().ready) P.light(P0().ready ? "255,205,80" : c, x, y - 24, 36 + R(bounce * 4) * 3, 0.3 + 0.3 * bounce);
    m = K.t < me.flash ? "#ffffff" : null;
    if (B.result === "win") { body("idan", "front", x, y - Math.abs(R(Math.sin(K.t * 9) * 5)), {}); return; }
    if (pose === "a" || pose === "b" || pose === "c") {
      k = s < 0.05 ? 1 : Math.max(0, 1 - (s - 0.05) / 0.16); var d = R(k * k * 4) * me.F, D = C.idan_ki, im = m ? P.sil("idan_ki", m) : P.lit("idan_ki"); function part(n, X, Y) { var z = D[n]; q.save(); q.translate(X, Y); if (flip) q.scale(-1, 1); q.drawImage(im, z[0], z[1], z[2], z[3], -z[4], -z[5], z[2], z[3]); q.restore(); }
      part("l_side0", x, y - 18); part("t_side_" + pose, x + d, y - 17); h = HAND[pose]; K.orb(q, x + (h[0] + 4) * me.F + d, y - h[1], (pose === "c" ? 8 : 5) * (1 - s / dur) + 1, c); return;
    }
    if (draw || cut) { body("idan", "cast", x, y, { flip: flip, bob: Math.floor(K.t * 12) % 2, c: m }); K.orb(q, x + (flip ? 22 : -22), y - 48, 3 + Math.floor(K.t * 12) % 2, c); if (Math.random() < 0.5) K.bits(x + (flip ? 22 : -22), y - 48, 1, c, { v: 20, up: 40, g: -40 }); return; }
    body("idan", "right", x, y, { flip: flip, bob: bounce > 0.55 ? 1 : 0, c: m });
  }
  function P0() { return B.pw || {}; }
  function kiShot(el, big) { // 손에서 떠난 기공포가 대장에게
    var c = KI[el], x0, y0, x1 = boss.x, y1 = boss.y - 50; face = 1 - face; me.st = big ? "c" : face ? "a" : "b"; me.t0 = K.t; x0 = me.x + me.F * 26; y0 = me.y - 30; K.snd("ki", big ? 1.3 : 0.8);
    K.fx(0.02, 0.11, function (u, q) { var x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, m = P.ramp(c), i; for (i = 0; i < 16; i++) { q.fillStyle = m[i < 5 ? 5 : i < 10 ? 3 : 2]; var w = Math.max(1, R((big ? 8 : 5) * (1 - i / 16))); q.fillRect(R(x - me.F * i * 2 - w / 2), R(y - (y1 - y0) / Math.abs(x1 - x0) * i * 2 - w / 2), w, w); } K.orb(q, x, y, big ? 8 : 5, c); });
    K.at(0.13, function () { K.hit(x1, y1, c, big ? 3 : 1); hurt(boss, big ? 3 : 1, c); splash(el, big); });
  }
  function splash(el, big) { // 속성마다 다른 끝맺음
    var x = boss.x, g = boss.y + 3;
    if (el === "fire") K.sheet(0, "fire", x + (Math.random() - 0.5) * 30, g, 0.45, { foot: 1 });
    else if (el === "ice") { K.sheet(0, "ice", x + (Math.random() - 0.5) * 30, g, 0.5, { foot: 1 }); }
    else if (el === "burn") for (var i = 0; i < 6; i++) K.fly("petal", x, g - 50, (Math.random() - 0.5) * 110, -40 - Math.random() * 60, "255,75,105", 0.8, 150);
    else K.ring(x, g - 50, 34, 0.4, KI.sleep, 1, 3);
    if (big) K.sheet(0, el === "ice" ? "r_shatter" : el === "sleep" ? "hit_purple" : "r_blast", x, g - 50, 0.45);
  }

  // ---------- 일어난 일 → 보여 주기 ----------
  function units(s) { return s.units.map(function (u) { return u._px; }).filter(Boolean); }
  function eat() {
    while (B.events.length) (function (ev) {
      var mine = ev.side === B.me, side = ev.side, list = units(side), foe = mine ? boss : me, a;
      if (ev.type === "attack") {
        if (mine) {
          kiShot(ev.el, false);
          if (ev.triple) { B.banner(B.UNITS[B.me.reels[0]].name + " ×3!", "#ffd457"); list.forEach(function (u, i) { K.at(i * 0.07, function () { act(u, foe, 0.75, i % 2); }); }); }
          else if (list.length) { a = side.units.filter(function (u) { return u.id === side.reels[0]; })[0]; a = (a && a._px) || list[lead++ % list.length]; K.at(0.05, function () { act(a, foe, 0.62, lead++ % 2); }); }
        } else if (B.result) return;
        else if (boss.st === "idle" && !P0().guard) { bossAlt++; if (SP && bossAlt % 3 === 1) B.banner(SP.name + " · " + SP.skills[bossAlt % 2 ? 0 : 1] + "!", SP.color); act(boss, me, 0.95, bossAlt % 2 === 0); }
        else if (list.length) { a = list[lead++ % list.length]; act(a, me, 0.55, lead % 2); }
      } else if (ev.type === "dmg") {
        a = side === B.me ? me : boss; var big = ev.amount >= 8 || ev.kind === "ult" || ev.kind === "counter" || ev.kind === "heavy";
        K.at(ev.kind === "burn" ? 0 : side === B.me ? 0.3 : 0.13, function () { K.num(a.x, a.y - (a === me ? 60 : 88), "-" + ev.amount, ev.kind === "burn" ? "#ff9a6a" : ev.kind === "siege" ? "#ffd457" : side === B.me ? "#ff7a70" : "#ffffff", big ? 2 : 1); });
      } else if (ev.type === "sleep") B.banner((side === B.me ? "내 부대가" : "상대 부대가") + " 잠들었다!", "#c9a7ff");
      else if (ev.type === "slept") list.concat(mine ? [] : [boss]).forEach(function (u) { K.num(u.x, u.y - 40, "zz", "#d9c8ff"); });
      else if (ev.type === "breach") { B.banner(mine ? "돌파! 대장에게 큰 피해" : "뚫렸다!", mine ? "#ffd457" : "#ff6a5a"); list.forEach(function (u, i) { K.at(i * 0.05, function () { act(u, foe, 0.7, i % 2); }); }); }
      else if (ev.type === "feel") { a = mine ? me : boss; B.banner((mine ? "" : "상대: ") + E[ev.el].feel + "!", E[ev.el].color); K.ring(a.x, a.y - 30, 44, 0.5, KI[ev.el], 1, 6); K.bits(a.x, a.y - 20, 14, KI[ev.el], { v: 60, up: 50, g: 40 }); }
      else if (ev.type === "miss") { K.num(mine ? me.x : boss.x, (mine ? me.y - 58 : boss.y - 96), "MISS", "#b9b4c4"); }
    })(B.events.shift());
  }
  // 리듬 전투(battle_power_fx.js 가 소리와 함께 넘겨줌)
  X.power = function (e) {
    if (!boss || boss.x === null) return; var x = boss.x, g = boss.y, i;
    if (e.type === "ready") { K.ring(me.x, me.y, 46, 0.5, "255,205,80", 0.35); K.bits(me.x, me.y - 20, 20, "255,205,80", { v: 60, up: 90 }); }
    else if (e.type === "ult") { cut = { t: K.t, d: e.dur, name: e.name, el: e.el }; ult = K.t + e.dur + 1.6; K.fx(e.dur * 0.5, 1.7 + e.dur * 0.5, function (u) { P.fx(e.el === "sleep" || e.el === "ice" ? "seal" : "seal_evo", P.loop("seal", K.t, 10), R(x), g + 2, 0); }, true); }
    else if (e.type === "strike") {
      var el = e.el, big = e.i === 3, c = KI[el], px = R(x + (e.i - 1.5) * 24 * (big ? 0 : 1)); me.st = "c"; me.t0 = K.t;
      if (el === "fire") { K.sheet(0, "fire_evo", px, g + 3, 0.5, { foot: 1 }); if (big) { K.sheet(0.04, "r_blast", px, g - 44, 0.5, { z: 2 }); [-34, 34].forEach(function (d) { K.sheet(0.05, "fire_evo", px + d, g + 3, 0.6, { foot: 1 }); }); } }
      else if (el === "ice") { K.sheet(0, big ? "ice_evo" : "ice", px, g + 4, big ? 0.9 : 0.6, { foot: 1, z: big ? 2 : 1 }); K.sheet(0, "bolt_evo", px, g + 4, 0.35, { foot: 1 }); if (big) K.sheet(0.1, "r_shatter", px, g - 50, 0.5, { z: 2 }); }
      else if (el === "burn") { K.sheet(0, "ice_evo", px, g + 4, 0.7, { foot: 1, red: 1 }); for (i = 0; i < (big ? 18 : 7); i++) K.fly("petal", px, g - 40, (Math.random() - 0.5) * 190, -60 - Math.random() * 100, c, 1, 150); if (big) [-36, 36].forEach(function (d) { K.sheet(0.05, "ice_evo", px + d, g + 4, 0.8, { foot: 1, red: 1 }); }); }
      else { K.sheet(0, big ? "bell_evo" : "bell", px, g - (big ? 60 : 70), 0.5); K.ring(px, g - 50, big ? 80 : 50, 0.5, c, 1, 7); if (big) K.sheet(0, "wind_evo", px, g + 4, 0.7, { foot: 1 }); }
      K.hit(px, g - 50, c, big ? 4 : 2); hurt(boss, big ? 4 : 2, c); K.snd("boom", big ? 1.4 : 0.9); if (big) { K.imp = 3; K.crack(x, g, 60, c); }
    } else if (e.type === "react") {
      i = { "융해 폭발": ["r_blast", 2], "온도 충격": ["r_shatter", 2], "탈진": ["r_steam", 2], "악몽": ["t_soul", 1] }[e.name] || ["r_blast", 1]; K.sheet(0.12, i[0], x, g - 50, 0.55, { z: i[1] }); if (e.name === "악몽") for (i = 0; i < 5; i++) K.wisp(x + (i - 2) * 16, g - 30 - i % 2 * 24, KI.sleep, 0.7, 9);
      K.at(0.12, function () { K.hit(x, g - 50, KI[e.el], 3); hurt(boss, 3, KI[e.el]); K.ring(x, g, 62, 0.5, KI[e.el], 0.35, 9); K.snd("boom"); });
    } else if (e.type === "warn") { K.ring(x, g - 48, 60, 0.4, "255,70,60", 1, 5); }
    else if (e.type === "guard") { if (e.ok || e.half) { K.ring(me.x + me.F * 18, me.y - 28, 24, 0.3, "110,205,255", 1.3, 4); K.bits(me.x + me.F * 18, me.y - 28, 8, "110,205,255", { v: 70 }); } }
    else if (e.type === "counter") {
      me.st = "c"; me.t0 = K.t; K.fx(0, 0.42, function (u, q) { var m = P.ramp("110,205,255"), w = 22 * (1 - u), y0 = me.y - 30, X0 = me.x + me.F * 24; [[1, 2], [0.7, 4], [0.35, 6]].forEach(function (z) { q.fillStyle = m[z[1]]; var h = R(w * z[0]); if (h > 0) for (var j = 0, n = Math.abs(x - X0); j < n; j += 2) q.fillRect(R(X0 + me.F * j) - 1, R(y0 + (g - 50 - y0) * j / n - h / 2), 3, h); }); });
      K.hit(x, g - 50, "110,205,255", 4); K.imp = 2; boss.st = "down"; boss.t0 = K.t; hurt(boss, 4); K.snd("metal", 1.3);
    } else if (e.type === "heavy") { bossAlt++; boss.st = "idle"; act(boss, me, 1.45, bossAlt % 2 === 0); K.at(0.45, function () { K.shake = 6; K.white = 2; hurt(me, 4); K.crack(me.x, me.y, 40, foeRgb); }); }
  };

  // ---------- 한 장면 ----------
  function step(dt, bounce) {
    var W = ST.W, gy = ST.gy, F = right ? -1 : 1, near = ST.H < 258 ? Math.round(W * 0.29) : Math.min(62, W * 0.22);
    if (me0 !== B.me) { // 새 판
      me0 = B.me; K.reset(); cut = null; ult = 0; endAt = 0; me = actor("idan", "idan", KI.fire, F, false); boss = actor(foeSheet, foeWho, foeRgb, -F, true); me.side = B.me; boss.side = B.ai;
      B.me.pool.concat(B.ai.pool).forEach(function (id) { var s = unitSheet(id); if (s) P.img(s); });
    }
    me.F = F; boss.F = -F; me.x = right ? W - 28 : 28; me.y = gy; boss.x = right ? near - 2 : W - near + 2; boss.y = gy;
    var LANE = [-15, 3, -6];
    [B.me, B.ai].forEach(function (s) {
      var mine = s === B.me, f1 = mine ? F : -F;
      s.units.forEach(function (u, i) {
        var a = u._px, f = mine ? B.front - 0.07 - i * 0.065 : B.front + 0.07 + i * 0.065, hx, sh; f = mine ? Math.max(0.13, Math.min(0.74, f)) : Math.min(0.9, Math.max(0.28, f)); hx = right ? W * (0.93 - 0.86 * f) : W * (0.07 + 0.86 * f);
        if (!a || a.side !== s) { sh = unitSheet(u.id); a = u._px = actor(sh, B.pxSkill[u.id] ? u.id : "etc", unitRgb(u.id), f1, false); a.side = s; a.x = hx; a.y = gy + LANE[i % 3]; a.st = "in"; a.t0 = K.t; a.from = mine ? me.x : boss.x; }
        a.F = f1; a.y = gy + LANE[i % 3]; var d = hx - a.x; a.vx = Math.abs(d) > 1.5; a.x += Math.abs(d) < 0.5 ? d : Math.max(-70 * dt, Math.min(70 * dt, d)); a.lvl = u.lvl;
        if (u.hurt > 0.3 && !(a.wasHurt > 0.3)) hurt(a, 2); a.wasHurt = u.hurt;
      });
      (s._pxOld || []).forEach(function (u) { if (s.units.indexOf(u) < 0 && u._px) { var a = u._px; K.wisp(a.x, a.y - 16, a.c, 0.7, 8); K.bits(a.x, a.y - 20, 12, a.c, { v: 50, up: 40 }); } }); s._pxOld = s.units.slice();
    });
    if (B.result && !endAt) { endAt = K.t; if (B.result === "win") { boss.st = "idle"; K.stop = 0.12; K.imp = 3; K.snd("bell", 1.4); } }
    if (B.result === "win") { boss.gone = seg(K.t - endAt, 0.25, 1.3); if (Math.random() < 0.6) K.bits(boss.x + (Math.random() - 0.5) * 50, boss.y - Math.random() * 90, 2, Math.random() < 0.4 ? "255,240,190" : foeRgb, { v: 14, up: 50, g: -30, m: 0.9 }); } else boss.gone = undefined;
  }

  function scene(t, bounce) {
    var W = ST.W, H = ST.H, gy = ST.gy, q = P.q, g = P0().guard, list = [], fx = right ? W * (0.93 - 0.86 * B.front) : W * (0.07 + 0.86 * B.front), i;
    ST.back(t, bounce); ST.lamp(right ? W - 13 : 13, gy - 22, t); ST.gate(R(right ? boss.x - 14 : boss.x + 14), gy - 12, foeRgb, t);
    ST.shade(K.t < ult ? 0.62 : g ? 0.34 : 0); ST.front(fx, t, bounce, KI[B.me.feel], KI[B.ai.feel], right);
    K.draw(true);
    list.push({ y: gy, d: function () { drawActor(boss, bounce, { sleep: B.ai.sleep > 0, slow: B.t < B.ai.slowUntil, burn: B.t < B.ai.burnUntil, charge: !!g && !B.result }); } }, { y: gy + 0.1, d: function () { drawIdan(bounce); } });
    [B.me, B.ai].forEach(function (s) { s.units.forEach(function (u) { var a = u._px; if (a) list.push({ y: a.y, d: function () {
      if (a.sh && good(a.sh)) drawActor(a, bounce, { sleep: s.sleep > 0, slow: B.t < s.slowUntil, burn: false }); else { P.shadow(R(a.x), a.y + 1, 8); K.flame(q, a.x, a.y - 14 + Math.sin(K.t * 3 + a.seed) * 2, 8, a.c, K.t); a.top = a.y - 34; }
      if (a.st === "atk") return; // 뛰는 동안은 별을 안 그림
      for (var j = 0; j < u.lvl; j++) { q.fillStyle = "#120a14"; q.fillRect(R(a.x) - 9 + j * 4 - 1, R(a.y - 47) - 1, 5, 4); } for (j = 0; j < u.lvl; j++) { q.fillStyle = s === B.me ? "#ffd457" : "#ff6a7a"; q.fillRect(R(a.x) - 9 + j * 4, R(a.y - 47), 3, 2); }
    } }); }); });
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.d(); });
    if (g && !B.result) guard(g, t);
    if (P0().ready && !B.result) for (i = 0; i < 3; i++) { orb = K.t * 2.4 + i * TAU / 3; K.spr("paper", "255,215,110", me.x + Math.cos(orb) * 24, me.y - 28 + Math.sin(orb) * 9, 0, false, 1); }
    K.draw(false); K.drawBits(); ST.fore(t);
    if (cut) cutin();
    K.drawNums();
    if (K.imp > 0) { impact(); K.imp--; } else if (K.white > 0) { q.globalAlpha = K.white > 1 ? 0.5 : 0.28; q.fillStyle = "#ffffff"; q.fillRect(0, 0, W, H); q.globalAlpha = 1; K.white--; }
  }
  function guard(g, t) { // 강공격 예고: 기운이 모이고 고리가 조여듦 + 막은 만큼 켜지는 부적 세 장
    var q = P.q, left = Math.max(0, (g.until - t) / (g.until - g.from)), y = boss.y - 50, r = R(30 + left * 46), m = P.ramp("255,75,60"), i, a = Math.random() * TAU;
    P.light("255,50,40", R(boss.x), y, 63, 0.4 + 0.15 * Math.sin(K.t * 9)); q.fillStyle = m[2]; P.ring(q, R(boss.x), y, r - 2, r + 1, 1); q.fillStyle = m[5]; P.ring(q, R(boss.x), y, r - 1, r, 1);
    if (K.D.length < 150) K.D.push({ x: boss.x + Math.cos(a) * 60, y: y + Math.sin(a) * 60, vx: -Math.cos(a) * 120, vy: -Math.sin(a) * 120, g: 0, l: 0, m: 0.45, s: 2, c: m, f: 999 });
    for (i = 0; i < 3; i++) { var got = g.got[i], x = me.x + me.F * 27, Y = me.y - 46 + i * 15; if (got && got !== "MISS") P.light("110,205,255", R(x), R(Y), 15, 0.7); q.globalAlpha = got ? 1 : 0.45; K.spr("paper", got === "MISS" ? "110,100,110" : got === "GOOD" ? "240,185,70" : got ? "120,215,255" : "225,215,190", x + R(Math.sin(K.t * 3 + i)), Y, 0, false, 1); q.globalAlpha = 1; }
  }
  function impact() { // 임팩트 프레임: 까만 바탕 + 하얀 그림자 + 집중선
    var q = P.q, W = ST.W, H = ST.H, i, a, x = boss.x, y = boss.y - 50, v = view(boss, 0); q.fillStyle = K.imp % 2 ? "#0b0612" : "#f6f0ff"; q.fillRect(0, 0, W, H); q.fillStyle = K.imp % 2 ? "#ffffff" : "#0b0612";
    for (i = 0; i < 22; i++) { a = i / 22 * TAU + i % 3 * 0.09; P.line(q, x + Math.cos(a) * (58 + i % 4 * 9), y + Math.sin(a) * (58 + i % 4 * 9), x + Math.cos(a) * 420, y + Math.sin(a) * 420, 1 + i % 3); }
    body(boss.sh, v.n, boss.x, boss.y, { flip: v.flip, c: K.imp % 2 ? "#ffffff" : "#0b0612" }); body("idan", "right", me.x, me.y, { flip: me.F < 0, c: K.imp % 2 ? "#ffffff" : "#0b0612" });
  }
  function cutin() { // 필살 컷인: 비스듬한 띠 안에 크게 찍은 이단
    var q = P.q, W = ST.W, H = ST.H, u = (K.t - cut.t) / cut.d, c = KI[cut.el], m = P.ramp(c), h = Math.min(84, R(H * 0.34)), y = R(H * 0.5), i, k, z = 2; if (u >= 1) { cut = null; return; }
    k = u < 0.14 ? u / 0.14 : u > 0.84 ? (1 - u) / 0.16 : 1; h = R(h * k); if (h < 2) return; function edge(x) { return R((x - W / 2) * 0.09 * me.F); }
    for (i = 0; i < W; i += 4) { q.fillStyle = "#0b0a16"; q.fillRect(i, y - (h >> 1) + edge(i), 4, h); q.fillStyle = m[1]; q.fillRect(i, y - (h >> 1) + edge(i) + R(h * 0.55), 4, R(h * 0.3)); q.fillStyle = m[3]; q.fillRect(i, y - (h >> 1) + edge(i) - 3, 4, 3); q.fillRect(i, y + (h >> 1) + edge(i), 4, 3); q.fillStyle = m[6]; q.fillRect(i, y - (h >> 1) + edge(i) - 1, 4, 1); q.fillRect(i, y + (h >> 1) + edge(i), 4, 1); }
    for (i = 0; i < 16; i++) { var sx = ((i * 83 + K.t * 520 * (1 + i % 3 * 0.4)) % (W + 80)) - 40; if (me.F < 0) sx = W - sx; q.fillStyle = m[i % 2 ? 4 : 2]; q.fillRect(R(sx), y - (h >> 1) + edge(sx) + (i * 37) % Math.max(1, h), 22 + i % 4 * 8, 1); }
    var r = C.idan.cast, x = R((me.F < 0 ? W * 0.76 : W * 0.24) - me.F * (1 - Math.min(1, u * 5)) * W * 0.5 + me.F * u * 8); q.save(); q.beginPath(); q.rect(0, y - (h >> 1) + edge(x) - (k === 1 ? 8 : 0), W, h + (k === 1 ? 6 : 0)); q.clip(); P.light(c, x, y, 66, 0.8); q.translate(x, y - 36 + edge(x)); if (me.F < 0) q.scale(-1, 1); q.drawImage(P.lit("idan"), r[0], r[1], r[2], r[3], -r[4] * z, 0, r[2] * z, r[3] * z); q.restore();
  }
  function cutText(ctx, r) { // 글씨는 또렷하게 큰 화면에
    if (!cut) return; var u = (K.t - cut.t) / cut.d, h = Math.min(84 * ST.k, r.h * 0.34), s = Math.min(h * 0.3, r.w * 0.08), x = r.x + r.w * (me.F < 0 ? 0.36 : 0.64) + me.F * (1 - Math.min(1, u * 6)) * 60, y = r.y + r.h * 0.5; if (u > 0.86 || u < 0.05) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.09 * me.F); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; [["필살 부적", -s * 0.95, s * 0.5, "#ffd457"], [cut.name, s * 0.1, s, "#ffffff"]].forEach(function (l) { ctx.font = "900 " + R(l[2]) + "px sans-serif"; ctx.lineWidth = l[2] * 0.24; ctx.strokeStyle = "#0b0612"; ctx.strokeText(l[0], 0, l[1]); ctx.fillStyle = l[3]; ctx.fillText(l[0], 0, l[1]); }); ctx.restore();
  }

  var old = B.draw;
  B.draw = function (ctx, t, r, bounce) {
    if (X.off || !(X.on || (X.on = CORE.every(good)))) return old(ctx, t, r, bounce);
    var now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; right = S.layout.hand() === "right";
    ST.fit(r, ctx.getTransform().a); dt = K.tick(dt); step(dt, bounce || 0); eat(); scene(t, bounce || 0); ST.blit(ctx, r);
    var k = ST.k; B.geo = { mx: r.x + me.x * k, ax: r.x + boss.x * k, gy: r.y + ST.gy * k, ih: 57 * k, uh: 43 * k, right: right };
    cutText(ctx, r); B.hud(ctx, t, r, bounce);
  };
  var hitOld = B.impact; B.impact = function (x, y, c, big) { if (!X.on) return hitOld(x, y, c, big); try { if (navigator.vibrate) navigator.vibrate(big ? 18 : 10); } catch (e) {} };
})();
