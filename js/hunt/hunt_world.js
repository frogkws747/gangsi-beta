/**
 * 명상수련 세상 (hunt_world) — 움직임 · 공격 · 적 · 혼 조각. 그림은 hunt_draw.js
 * 자리는 모두 "세상 칸"(세로 폰에서 가로 450칸쯤). 이단이 늘 화면 가운데
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, TAU = Math.PI * 2, W = null;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function lvOf(id) { return (W.up[id] || 0) * 0.3; } // 패시브 10단계 = 3

  function rgbOf(hex) { var n = parseInt(hex.slice(1), 16); return (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255); }
  // cfg = { st: H.level.stage(단), foe, foe2: 다스릴 원귀(와 쌍혼), party: [{ id, atk, art, icon, pose, theme }], me: 능력치 H.level.body() }
  function start(cfg) {
    var st = cfg.st;
    W = H.W = {
      cfg: cfg, st: st, t: 0, x: 0, y: 0, hp: X.HP + cfg.me.hp, max: X.HP + cfg.me.hp, face: "down", moving: false, walk: 0, safe: 0, hit: 0, cast: 0,
      foes: [], shots: [], bad: [], gems: [], loot: [], got: [], fx: [], pets: [], trail: [], up: {},
      lv: 1, xp: 0, kills: 0, combo: 0, best: 0, n: { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 }, dmg: 0,
      orb: null, chain: null, since: 0, pressed: -9, who: 0, spawnT: 0.6, bosses: [], phase: 1, left: st.kill[0], over: "", endT: 0, judge: null,
      due: 0, hand: null, lead: -1e9 // due = 아직 안 고른 깨달음 수 · hand = 뽑아 둔 카드 세 장 (hunt_pick.js) · lead = 이 박까지는 음악만 (멈췄다 이을 때)
    };
    W.tempo = H.song.tempo(); W.echo = []; H.fx.reset(); H.arts.reset(W); H.minion.reset(W); H.multi.reset(W); H.rush.reset(W); H.hill.reset(W); H.shrine.reset(W); W.txt = 0;
    W.atk = cfg.party.length ? cfg.party.reduce(function (s, p) { return s + p.atk; }, 0) / cfg.party.length : 4; // 술법의 세기 = 동료 평균
    cfg.party.forEach(function (p, i) { W.pets.push({ p: p, x: -20 - i * 16, y: 12, face: "right", hop: 0 }); });
    nextOrb();
  }

  // ---------- 혼구슬 ----------
  function nextOrb() {
    var kinds = ["blue", "green", "purple"], id, r = Math.random() * 100;
    W.since++;
    if (W.combo >= 5 && (Math.random() < X.chance(W.combo) || W.since >= X.PITY)) { id = Math.random() < X.GOLD ? "gold" : "red"; W.since = 0; }
    else for (var i = 0; i < 3; i++) { id = kinds[i]; r -= X.ORBS[id].w; if (r < 0) break; }
    W.who = W.pets.length ? (W.who + 1) % W.pets.length : 0;
    W.orb = { id: id, pet: W.pets[W.who] || null, born: 0 };
  }
  function flow() { return Math.min(1, W.flow / X.FLOW); }
  function pace() { return X.PACE ? Math.pow(H.music.bl / X.PACE, X.LIFT) : 1; } // 느린 곡일수록 한 방이 세게
  function power(pet) { return (W.soft || 1) * (H.shrine.on("blue") ? 1.3 : 1) * (H.minion.has("weak") ? 0.7 : 1) * (1 + X.FLOW_ATK * flow()) * W.syn.all * X.SHOT * (pet ? pet.p.atk * (pet.p.theme === H.music.id ? 1.2 : 1) : W.atk) * W.cfg.me.atk * (1 + 0.2 * lvOf("power")) * (1 + Math.min(0.3, W.combo * 0.004)); }
  function nearest(from, max, skip) {
    var b = null, bd = max;
    W.foes.forEach(function (f) { if (f.dead || skip && skip.indexOf(f) >= 0) return; var d = dist(from, f) - f.r; if (d < bd) { bd = d; b = f; } });
    return b;
  }
  function shoot(o, ang, dmg, more) { W.shots.push(Object.assign({ x: o.x, y: o.y - 18, vx: Math.cos(ang) * 430, vy: Math.sin(ang) * 430, dmg: dmg, r: 11, t: 0, max: 0.95, hits: [], pierce: 0, thru: X.THRU, lift: o === W ? 25 : 0, c: "255,255,255" }, more)); }

  // 이단의 기공 자세를 남김 (그림만: hunt_pxki.js). 한 손씩 번갈아, both = 두 손. L = 겨눈 적들 (맨 앞을 바라봄), line = 줄기도 그림
  function ki(c, L, both, line) {
    var o = W.ki, t = L[0], f = { left: Math.PI, right: 0, up: -Math.PI / 2, down: Math.PI / 2 }[W.face];
    W.ki = { h: both ? 2 : o && o.h === 0 ? 1 : 0, a: t ? Math.atan2(t.y - W.y, t.x - W.x) : f, c: c, t: W.t, to: line ? L.slice(0, 6) : [] };
  }

  // 누름: 박에 맞으면 공격, 아니면 MISS. 같은 박을 두 번 누른 건 그냥 넘어감
  H.press = function () {
    if (!W || W.over || H.state !== "play" || W.chain) return;
    var b = H.music.beat(), n = Math.round(b), err = Math.abs(b - n) * H.music.bl, g = null;
    if (n === W.pressed || b < W.lead) return;
    for (var i = 0; i < 3 && !g; i++) if (err <= Math.min(X.GRADES[i].win, 0.4 * H.music.bl)) g = X.GRADES[i];
    W.pressed = n;
    W.flow = !g || g.name === "GOOD" ? 0 : g.name === "GREAT" ? Math.floor(W.flow / 2) : W.flow + 1;
    if (!g) { W.combo = 0; W.n.MISS++; W.judge = { name: "MISS", c: "190,170,180", t: 0 }; H.sfx.miss(); return; }
    W.n[g.name]++; W.combo++; W.best = Math.max(W.best, W.combo); W.judge = { name: g.name, c: g.c, t: 0 };
    var o = W.orb, k = X.ORBS[o.id]; W.soft = pace();
    var from = o.pet || W, d = power(o.pet) * g.mul * (g.name === "PERFECT" ? (1 + 0.2 * lvOf("sense")) * W.cfg.me.beat : 1), AL = H.arts.stat(o.id);
    W.cast = 0.28;
    if (o.pet) { o.pet.hop = 1; var hl = g.name === "PERFECT" && o.pet.p.heal; if (hl && W.hp < W.max) { W.hp = Math.min(W.max, W.hp + hl); W.fx.push({ k: "text", x: W.x, y: W.y - 88, text: "+" + hl, c: "130,240,150", t: 0, max: 0.7, pop: 1 }); } }
    W.power = g.name === "PERFECT" ? 1.25 : g.name === "GREAT" ? 1 : 0.8; W.fresh = true; // fresh = 이번에 던진 부적의 첫 명중은 더 크게
    if (!k.hold) H.sfx.cast(g.name, ["blue", "green", "purple"].indexOf(o.id));
    if (H.onOrb) H.onOrb(k.c, W.power);
    if (k.hold) { // 특수: 누르고 있는 동안 튕겨 다님
      W.chain = { id: o.id, c: k.c, x: from.x, y: from.y - 18, px: from.x, py: from.y - 18, tx: from.x, ty: from.y - 18, k: 1, dmg: d * k.dmg, now: b, end: b + k.hold + 2 * lvOf("chain"), half: Math.floor(b * 2), seen: [], all: [], path: [[from.x, from.y - 18, 0]], n: 0 };
      ki(k.c, [nearest(W, 420)].filter(Boolean), true); H.sfx.chainOn(o.id === "gold"); H.fx.frame("heavy", k.c); H.fx.stop(0.1); H.fx.punch(0.07); H.fx.shake(9); if (o.pet || !H.px.on) H.fx.burst(from.x, from.y - 30, k.c, 1.9); H.buzz([25, 20, 40]);
      W.soft = 1; return;
    }
    var t = nearest(from, 420), a = t ? Math.atan2(t.y - (t.h || 30) * 0.4 - from.y + 18, t.x - from.x) : W.face === "left" ? Math.PI : W.face === "right" ? 0 : W.face === "up" ? -Math.PI / 2 : Math.PI / 2, j;
    ki(k.c, o.pet ? [nearest(W, 420) || t].filter(Boolean) : t ? [t] : []); if (o.pet) H.fx.burst(from.x + Math.cos(a) * 24, from.y - 24 + Math.sin(a) * 24, k.c, 0.55 * W.power, a); else if (!H.px.on) H.fx.burst(W.x + Math.cos(a) * 24, W.y - 24 + Math.sin(a) * 24, k.c, 0.55 * W.power, a); // 도트 이단은 손 앞에 파란 기 (hunt_pxki.js)
    H.fx.kick(-Math.cos(a), -Math.sin(a), 3.5 * W.power); H.buzz(g.name === "PERFECT" ? 14 : 8); // 던지는 순간의 반동
    d *= AL.dmg;
    if (o.id === "blue") { if (AL.evo) for (j = 0; j < 1 + AL.num; j++) shoot(from, a + (j - AL.num / 2) * 0.24, d * 2, { pierce: 99, c: "255,225,130", r: 30 * AL.size, max: 1.5 }); else for (j = 0; j < 1 + AL.num; j++) shoot(from, a + (j - AL.num / 2) * 0.16, d * 1.25, { pierce: 3, c: k.c, r: 13 * AL.size }); }
    else if (o.id === "green") { if (AL.evo) W.thunder = true; else for (j = 0, n = 3 + AL.num; j < n; j++) shoot(from, a + (j - (n - 1) / 2) * 0.27, d * 0.85, { c: k.c, r: 11 * AL.size }); } // 완성되면 부적 대신 검 다섯 자루 (hunt_sword.js)
    else if (AL.evo) W.march = true; // 완성되면 부적 대신 강시 행렬 (hunt_parade.js)
    else { n = 2 + AL.num; for (j = 0; j < n; j++) shoot(from, a + (j - (n - 1) / 2) * 0.8, d, { home: 1, max: 1.5, c: k.c, r: 11 * AL.size }); }
    H.arts.beat(g.name === "PERFECT"); W.soft = 1;
    nextOrb();
  };
  H.release = function () { if (W && W.chain) endChain(); };
  function endChain() {
    var c = W.chain; W.chain = null;
    W.fx.push({ k: "path", pts: c.path, c: c.c, t: 0, max: 0.6, w: 4 });
    if (c.n) { H.fx.burst(c.x, c.y, c.c, 1.7); H.multi.start(c); } // 닿았던 적에게 다단히트 (hunt_multi.js)
    nextOrb();
  }
  function skill() { W.soft = pace() * X.HOLD.art; H.arts.beat(true); W.soft = 1; } // 꾹 누르기 가운데 한 대 = 박자를 맞힌 한 번
  // 반 박마다 다음 적에게로: 방금 맞은 적은 빼고 가장 가까운 적. 하나뿐이면 이단에게 돌아왔다 다시
  function stepChain(b, dt) {
    var c = W.chain, h = Math.floor(b * 2); c.now = b;
    if (b >= c.end) return endChain();
    if (h !== c.half) {
      c.half = h;
      var t = nearest(c, 300, H.multi.skip(c)) || nearest(c, 300, c.seen.slice(-3)) || nearest(c, 300, c.seen.slice(-1)), home = !t || Math.hypot(t.x - W.x, t.y - W.y) > 460;
      c.px = c.x; c.py = c.y; c.k = 0; c.to = home ? null : t;
      if (home) { c.tx = W.x; c.ty = W.y - 30; c.seen = []; } else c.seen.push(t);
      if (W.foes.length && (X.HOLD.all || h % 2 === 0)) skill(); // 튕길 때마다 한 번으로 세어, n번마다 나가는 스킬이 그 수만큼 나감
    }
    if (c.k < 1) {
      if (c.to) { c.tx = c.to.x; c.ty = c.to.y - c.to.h * 0.45; }
      c.k = Math.min(1, c.k + dt / Math.min(0.13, H.music.bl * 0.3));
      var e = 1 - Math.pow(1 - c.k, 3); c.x = c.px + (c.tx - c.px) * e; c.y = c.py + (c.ty - c.py) * e;
      var pl = c.path[c.path.length - 1]; if (!pl || c.k >= 1 || Math.hypot(c.x - pl[0], c.y - pl[1]) > 14) c.path.push([c.x, c.y, W.t]);
      if (c.k >= 1 && c.to) {
        c.n++; W.combo++; W.best = Math.max(W.best, W.combo);
        ki(c.c, [c.to], false, true); H.multi.bind(c, c.to); c.to.stop = 0.08; hurt(c.to, c.dmg, c.c, c.x - c.px, c.y - c.py); echo(c.to, c.dmg, c.c); splash(c.x, c.y, c.dmg, c.to, c.c); H.arts.mark(c.to, X.ORBS[c.id].el, c.dmg);
        var gold = c.id === "gold", ca = Math.atan2(c.y - c.py, c.x - c.px);
        H.sfx.chain(c.n, gold); H.fx.kick(Math.cos(ca), Math.sin(ca), gold ? 13 : 10); H.fx.punch(gold ? 0.05 : 0.035); H.fx.shake(gold ? 7 : 5); H.fx.frame("line", c.c); H.fx.burst(c.x, c.y, c.c, gold ? 1.7 : 1.35, ca); H.buzz(gold ? 22 : 16);
      }
    }
    while (c.path.length && W.t - c.path[0][2] > 1.1) c.path.shift();
  }

  // ---------- 피해 ----------
  // soft = 술법 · 반응의 피해 (멈칫 없이 가볍게) · "dot" = 타는 피해 · "multi" "end" = 누르기 마무리 (불꽃과 소리는 hunt_multi.js 가) · "echo" = 빠른 곡의 다단히트
  function hurt(f, d, c, kx, ky, soft) {
    if (f.dead || W.over) return;
    var crit = soft !== "dot" && Math.random() < W.cfg.me.crit; if (crit) d *= 1 + W.cfg.me.cd; // 치명타
    f.hp -= d; f.flash = soft === "dot" || soft === "multi" || soft === "echo" ? 0.05 : 0.12; W.dmg += d;
    // 밀려남: 한 번에 옮기지 않고 확 밀렸다 서서히 멈춤. 밀리는 동안은 못 다가옴
    var m = Math.hypot(kx, ky) || 1, kb = (f.boss ? 25 : f.kind === "big" ? 120 : 235) * (soft === "end" ? 1.5 : soft === "multi" ? 0 : soft ? 0.45 : 1), ux = kx / m, uy = ky / m;
    if (soft !== "dot" && soft !== "echo") { f.vx = ux * kb; f.vy = uy * kb; if (!f.boss) f.stun = Math.max(f.stun || 0, 0.1); }
    if (soft === "end" || soft === "multi") { if (soft === "end" && !f.boss) f.stun = 0.5; }
    else if (soft) { if (soft !== "dot" && soft !== "echo") { H.fx.burst(f.x, f.y - f.h * 0.45, c, 0.5); H.sfx.hit(0.5); } }
    else if (!W.chain) { // 부적 명중 (튕기기는 stepChain 이 따로 더 크게)
      var pw = W.power || 1, one = W.fresh; W.fresh = false;
      H.fx.burst(f.x - ux * 6, f.y - f.h * 0.45, c, (one ? 1 : 0.7) * pw * (f.kind === "small" ? 0.85 : 1.15), Math.atan2(uy, ux)); H.sfx.hit((one ? 1.15 : 0.7) * pw);
      f.stop = pw > 1.1 ? 0.085 : 0.055; // 세상은 그대로 흐르고 맞은 적만 굳었다가 튕겨 나감
      if (one) { H.fx.kick(ux, uy, 7 * pw); H.fx.shake(3.5 * pw); if (pw > 1.1) H.fx.punch(0.022); H.buzz(pw > 1.1 ? 18 : 10); }
    }
    if (W.fx.length < 160 && (!soft || crit || soft === "end" || W.txt < 24)) { W.txt++; W.fx.push({ k: "text", num: 1, hz: f.hz, x: f.x + rnd(-8, 8), y: f.y - f.h - 4, text: Math.max(1, Math.round(d)) + (crit ? "!" : ""), c: crit ? "255,120,40" : c, t: 0, max: 0.6, pop: 1, big: crit || d > 40 * W.cfg.me.atk }); spray(f.x, f.y - f.h * 0.45, c, soft ? 2 : 4); }
    if (f.hp <= 0 && f.bind && !f.boss) { f.hp = 0.01; return; } // 부적이 붙은 적은 마무리까지 버팀
    if (f.hp <= 0) die(f, c, ux, uy);
  }
  // 빠른 곡: 맞은 자리에 타 타 타 (노래 주인 강시의 레벨만큼 여러 번. 횟수로 세는 스킬에는 안 들어감)
  function echo(f, d, c) { var m = W.tempo.multi; if (m && !f.dead && W.echo.length < X.TEMPO.multi.cap) W.echo.push({ f: f, d: d * m.k / m.n, c: c, n: m.n, at: W.t + X.TEMPO.multi.gap }); }
  function stepEcho() {
    W.echo = W.echo.filter(function (e) {
      var f = e.f; if (f.dead || W.over) return false; if (W.t < e.at) return true;
      e.at = W.t + X.TEMPO.multi.gap; var a = Math.random() * TAU; H.fx.burst(f.x + Math.cos(a) * f.r * 0.5, f.y - f.h * 0.45 + Math.sin(a) * f.r * 0.5, e.c, 0.45); H.sfx.hit(0.35); hurt(f, e.d, e.c, 0, 0, "echo"); return --e.n > 0;
    });
  }
  function splash(x, y, d, not, c, boom) {
    var n = lvOf("burst"), R = Math.max(boom || 0, n ? 34 + n * 14 : 0); if (!R) return; R *= W.tempo.wide; d *= W.tempo.area;
    W.fx.push({ k: "ring", x: x, y: y, r: R, c: c, t: 0, max: boom && H.px && H.px.on ? 0.42 : 0.25, boom: !!boom });
    W.foes.slice().forEach(function (f) { if (f !== not && !f.dead && Math.hypot(f.x - x, f.y - f.h * 0.4 - y) < R + f.r) hurt(f, d * (boom ? 0.6 : 0.4), c, f.x - x, f.y - y, true); });
  }
  function spray(x, y, c, n) { while (n-- > 0) { var a = Math.random() * TAU, s = rnd(30, 150); W.fx.push({ k: "dot", x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: c, t: 0, max: rnd(0.25, 0.5), r: rnd(1.5, 3.2) }); } }
  function die(f, c, ux, uy) {
    if (f.boss && W.st.tr.revive && !f.again) { // 염라: 한 번 되살아남
      f.again = true; f.hp = f.max * 0.2; f.act = ""; f.cd = 1.5; H.sfx.roar(); H.fx.frame("heavy", W.st.c); H.fx.shake(14); if (H.banner) H.banner(f.foe.name + " 되살아남!", f.foe.color); return;
    }
    f.dead = true; W.kills++; drop(f);
    if (f.boss && W.bosses.some(function (o) { return !o.dead; })) { // 쌍혼: 하나가 먼저 가라앉음
      H.sfx.heavy(); H.fx.frame("heavy", rgbOf(f.foe.color)); H.fx.stop(0.14); H.fx.shake(16); H.fx.burst(f.x, f.y - f.h * 0.45, "255,225,140", 3); W.fx.push({ k: "soul", f: f, x: f.x, y: f.y - f.h * 0.4, r: f.r, t: 0, max: 0.9, h: f.h, boss: 1 }); return;
    }
    W.fx.push({ k: "soul", f: f, hz: f.hz, x: f.x, y: f.y - f.h * 0.4, r: f.r, t: 0, max: 0.7, h: f.h, boss: f.boss, vx: ux * (f.boss ? 30 : 190), vy: uy * (f.boss ? 30 : 150), right: f.right }); // 빛이 되어 올라감 (정화)
    spray(f.x, f.y - f.h * 0.4, "255,236,176", f.boss ? 40 : 6);
    if (f.boss) { W.over = "win"; W.endT = 0; H.fx.stop(0.2); H.fx.slow(1.1, 0.28); H.fx.frame("heavy", rgbOf(W.cfg.foe.color)); H.fx.punch(0.16); H.fx.shake(24); H.fx.burst(f.x, f.y - f.h * 0.45, "255,225,140", 4.2); H.buzz([60, 30, 120]); W.bad = []; W.foes.forEach(function (o) { if (!o.dead) { o.dead = true; W.fx.push({ k: "soul", f: o, x: o.x, y: o.y - o.h * 0.4, r: o.r, t: 0, max: 0.9, h: o.h, right: o.right }); } }); H.sfx.win(); return; }
    H.sfx.kill(f.kind === "big");
    if (f.kind === "big") { H.sfx.heavy(); H.fx.frame("heavy", c, 1.6); H.fx.stop(0.085); H.fx.shake(9); H.fx.punch(0.045); H.fx.burst(f.x, f.y - f.h * 0.45, "255,236,176", 1.7); H.buzz(35); }
    if (f.kind === "big" && W.st.tr.split) for (var sp = -1; sp < 2; sp += 2) { var s2 = put("small"); s2.x = f.x + sp * 18; s2.y = f.y; s2.vx = sp * 160; s2.vy = 0; }
    W.gems.push({ x: f.x, y: f.y - 6, v: f.xp, t: 0, go: 0 });
    if (W.phase < 3 && --W.left <= 0) nextPhase(); // 정해진 수를 잡으면 다음 페이즈
  }
  // 장비 드롭: 바닥에 떨어지고, 다가가면 끌려옴. 이기면 남은 것도 모두 들어옴 (그 판에 주운 것은 다음 판부터 힘이 됨)
  function drop(f) {
    var n = f.boss ? (W.bosses.some(function (o) { return !o.dead; }) ? 1 : 2) : Math.random() < H.gear.chance(f, W.st.n) ? 1 : 0;
    while (n--) { var a = Math.random() * TAU; W.loot.push({ x: f.x, y: f.y - 4, vx: Math.cos(a) * 90, vy: Math.sin(a) * 60, it: H.gear.roll(W.st.n), t: 0, go: 0 }); }
  }
  function take(q) {
    var up = H.gear.take(q.it), gr = H.gear.GRADES[q.it.g]; W.got.push(q.it); H.sfx.pick();
    W.fx.push({ k: "text", x: W.x, y: W.y - 78 - (W.got.length % 3) * 28, text: H.gear.title(q.it) + (up ? " ▲" : ""), c: gr.c, t: 0, max: 1.3 });
  }
  function stepLoot(dt) {
    W.loot = W.loot.filter(function (q) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= Math.exp(-dt * 5); q.vy *= Math.exp(-dt * 5);
      var m = Math.hypot(q.x - W.x, q.y - W.y + 16);
      if (q.t > 0.45 && (q.go || W.over === "win" || m < 80 + 55 * lvOf("magnet"))) { q.go += dt; var s = Math.min(m, (200 + q.go * 900) * dt); q.x += (W.x - q.x) / (m || 1) * s; q.y += (W.y - 16 - q.y) / (m || 1) * s; if (m < 16) { take(q); return false; } }
      return true;
    });
  }
  function ouch(d, soft) { // soft = 작은 탄 · 뿌리: 화면 전체를 붉게 덮지 않음
    if (W.safe > 0 || W.over) return;
    W.hp -= d * W.st.hurt * W.cfg.me.hurt * (1 - X.FLOW_DEF * flow()) * (1 - 0.15 * lvOf("guard")) * H.arts.ward() * (H.shrine.on("black") ? 0.65 : 1) * (H.shrine.now() ? 0.75 : 1); if (W.st.tr.cut) W.combo = 0; W.safe = X.SAFE; W.hit = 1; H.sfx.ouch(); H.buzz(soft ? 25 : [40, 20, 40]); H.fx.shake(soft ? 6 : 13); if (!soft) { H.fx.frame("red"); H.fx.stop(0.08); H.fx.punch(0.04); }
    if (W.hp <= 0) { W.hp = 0; W.over = "lose"; W.endT = 0; W.chain = W.fin = null; H.fx.stop(0.14); H.fx.punch(0.12); H.fx.shake(14); H.sfx.lose(); H.buzz([70, 40, 30]); }
  }

  // ---------- 적: 1페이즈 작은 사념체 → 2페이즈 큰 사념체 → 3페이즈 본체 ----------
  function put(kind, mini) {
    var k = X.FOES[kind], st = W.st, quick = kind === "small" && st.tr.fast && Math.random() < 0.22, v = H.view, side = Math.random() * 2 * (v.w + v.h), x, y;
    // 화면 바로 밖 네모 둘레에서
    if (side < 2 * v.w) { x = side % v.w - v.w / 2; y = side < v.w ? -v.h / 2 - 10 : v.h / 2 + k.h + 10; }
    else { side -= 2 * v.w; y = side % v.h - v.h / 2; x = (side < v.h ? -1 : 1) * (v.w / 2 + k.r + 10); }
    var f = { kind: kind, boss: kind === "boss", x: W.x + x, y: W.y + y - (W.cz || 0) * (H.px && H.px.U || 1.5), hp: kind === "boss" ? st.boss * (st.tr.twin ? 0.6 : 1) : k.hp * st.hp * (quick ? 0.7 : 1), sp: k.sp * rnd(0.88, 1.12) * st.fast * (quick ? 1.75 : 1), quick: quick, foe: W.cfg.foe, shot: rnd(1.5, 4), r: k.r, hurt: k.hurt, xp: k.xp, h: k.h * (kind === "boss" ? 1 : rnd(0.92, 1.08)) * (1 + st.tier * 0.015), ph: Math.random() * TAU, flash: 0, born: 0 };
    f.max = f.hp; W.foes.push(f); if (mini) H.minion.make(f, mini); return f;
  }
  function spawn(dt) {
    var st = W.st, n = W.foes.length, cap = W.phase === 1 ? st.max : W.phase === 2 ? st.max * 0.75 : st.max * 0.2; // 본체와 싸울 땐 떼를 줄여서 부적이 본체에 닿게
    W.spawnT -= dt; if (H.rush.on()) return; // 떼거지가 몰려오는 동안에는 쉼
    if (W.spawnT > 0 || n >= cap) return;
    var slow = W.phase === 3 ? X.CALM : 1, few = W.t < 6 ? 1.5 : 1;
    W.spawnT = rnd(0.6, 1) / st.rate * slow * few * (n < 4 && W.phase < 3 ? 0.5 : 1); // 텅 비면 빨리
    var mini = H.minion.pick(), k, m, a; if (mini) { put("mini", mini); return; } if (W.phase === 2 && Math.random() < 0.55 / X.HORDE) { put("big"); return; }
    a = put("small"); m = Math.min(cap - n, Math.floor(rnd(1, 6))); W.spawnT *= m; // 한 자리에서 1~5마리씩 무리 지어
    for (k = 1; k < m; k++) { var c = put("small"); c.x = a.x + rnd(-34, 34); c.y = a.y + rnd(-34, 34); }
  }
  function nextPhase() {
    var foe = W.cfg.foe;
    W.phase++; W.left = W.st.kill[W.phase - 1] || 0; W.spawnT = 0.4;
    H.sfx.phase(); H.fx.frame("heavy", rgbOf(foe.color)); H.fx.shake(14); H.fx.punch(0.08); H.buzz([30, 30, 60]);
    if (W.phase === 2) { if (H.banner) H.banner("큰 사념체가 온다", foe.color); return; }
    for (var i = 0, n = W.st.tr.twin ? 2 : 1; i < n; i++) {
      var b = put("boss"); W.bosses.push(b); if (i) b.foe = W.cfg.foe2 || foe;
      b.x = W.x + (n > 1 ? (i ? 1 : -1) * 90 : 0); b.y = W.y - H.view.h * 0.4; b.cd = 2.2 + i * 1.3; b.act = ""; b.actT = 0;
    }
    if (H.banner) H.banner(foe.name + (n > 1 ? " 쌍혼!" : " 본체!"), foe.color);
  }
  function rest(f) { f.two = W.st.tr.twice && !f.two; f.cd = f.two ? 0.3 : W.st.cd; } // 업화: 기술을 이어서 한 번 더
  // 우두머리 기술 둘: 0 = 사방으로 퍼지는 원혼탄 · 1 = 붉은 길을 보여 준 뒤 돌진
  function bossAct(f, dt) {
    f.cd -= dt;
    if (W.st.tr.call && !f.called && f.hp < f.max * 0.5) { f.called = true; for (var q = 0; q < 10; q++) { var c = put("small"); c.x = f.x + Math.cos(q / 10 * TAU) * 66; c.y = f.y + Math.sin(q / 10 * TAU) * 50; } H.sfx.roar(); if (H.banner) H.banner("사념체를 불렀다!", f.foe.color, true); }
    if (!f.act && f.cd <= 0) {
      f.skill = f.skill ? 0 : 1; f.act = "ready"; f.actT = f.skill ? 0.85 : 0.65; f.ang = Math.atan2(W.y - f.y, W.x - f.x);
      H.sfx.roar();
      if (H.banner) H.banner(f.foe.skills[f.skill] + "!", f.foe.color, true);
    }
    if (!f.act) return false;
    f.actT -= dt;
    if (f.act === "ready" && f.actT <= 0) {
      if (f.skill) { f.act = "dash"; f.actT = 0.5; H.sfx.blast(); H.fx.kick(Math.cos(f.ang), Math.sin(f.ang), 10); }
      else {
        var n = W.st.shots, off = Math.random();
        for (var i = 0; i < n; i++) { var a = (i + off) / n * TAU; W.bad.push({ x: f.x, y: f.y - 40, vx: Math.cos(a) * 112, vy: Math.sin(a) * 112, t: 0, max: 4.2, r: 9 }); }
        f.act = ""; rest(f); H.sfx.blast(); H.fx.shake(8); H.fx.burst(f.x, f.y - 50, "255,60,90", 1.8);
      }
    } else if (f.act === "dash") {
      f.x += Math.cos(f.ang) * 520 * dt; f.y += Math.sin(f.ang) * 520 * dt; H.fx.shake(4);
      if (f.actT <= 0) { f.act = ""; rest(f); }
    }
    return true;
  }

  function step(dt) {
    var i, b = H.music.beat(), bn = Math.floor(b), ph = b - bn;
    W.phaseBeat = ph; W.pulse = Math.max(0, 1 - ph * 2.2);
    if (b < W.lead) { ease(dt); return; }
    W.t += dt;
    W.safe -= dt; W.cast -= dt; W.hit *= Math.exp(-dt * 6); W.orb.born += dt;
    if (W.judge) W.judge.t += dt;
    if (W.over) { W.endT += dt; if (W.over === "win") stepLoot(dt); H.hill.step(dt); ease(dt); return; }
    // 이단
    var d = H.input.dir(), sp = (H.minion.has("root") ? 0 : H.minion.has("slow") ? 0.55 : 1) * X.SPEED * W.cfg.me.spd * (1 + 0.12 * lvOf("speed")) * (H.shrine.on("white") ? 1.25 : 1);
    W.moving = Math.hypot(d[0], d[1]) > 0.05;
    if (W.moving) {
      H.hill.walk(d[0] * sp * dt, d[1] * sp * dt); W.walk += dt * Math.hypot(d[0], d[1]);
      W.face = Math.abs(d[1]) > Math.abs(d[0]) * 1.3 ? (d[1] < 0 ? "up" : "down") : d[0] < 0 ? "left" : "right";
    }
    // 동료: 발자국을 따라 줄지어
    var tr = W.trail; if (!tr.length || Math.hypot(tr[0][0] - W.x, tr[0][1] - W.y) > 6) { tr.unshift([W.x, W.y]); if (tr.length > 60) tr.pop(); }
    W.pets.forEach(function (p, k) {
      var q = tr[Math.min(tr.length - 1, 6 + k * 6)] || [W.x, W.y], tx = q[0], ty = q[1], dx = tx - p.x, dy = ty - p.y, m = Math.hypot(dx, dy);
      if (tr.length < 8 + k * 6) { tx = W.x - 26 - k * 20; ty = W.y + 8; dx = tx - p.x; dy = ty - p.y; m = Math.hypot(dx, dy); }
      if (m > 3) { var s = Math.min(m, Math.max(90, m * 6) * dt); p.x += dx / m * s; p.y += dy / m * s; if (Math.abs(dx) > 2) p.face = dx < 0 ? "left" : "right"; p.run = 1; } else p.run = 0;
      p.hop = Math.max(0, p.hop - dt * 3.5);
    });
    H.rush.step(b); spawn(dt);
    // 적: 박자에 맞춰 콩콩 다가옴 (박 바로 뒤에 빠르고, 다음 박 앞에서 느려짐)
    var hopSp = 0.45 + 1.3 * Math.pow(1 - ph, 2), F = W.foes, cell = {}, key;
    for (i = 0; i < F.length; i++) {
      var f = F[i]; f.flash -= dt; f.born += dt;
      if (f.bind && !f.boss) continue; // 부적이 붙어 굳음 (hunt_multi.js)
      if (f.stop > 0) { f.stop -= dt; continue; }
      if (f.vx || f.vy) { f.x += f.vx * dt; f.y += f.vy * dt; var fr = Math.exp(-dt * 9); f.vx *= fr; f.vy *= fr; if (Math.abs(f.vx) + Math.abs(f.vy) < 3) f.vx = f.vy = 0; }
      if (f.stun > 0) { f.stun -= dt; continue; }
      if (f.kind === "big" && W.st.tr.shoot && (f.shot -= dt) < 0) { f.shot = rnd(3, 5); var qx = W.x - f.x, qy = W.y - f.y, qm = Math.hypot(qx, qy); if (qm < 320) W.bad.push({ x: f.x, y: f.y - 36, vx: qx / qm * 125, vy: qy / qm * 125, t: 0, max: 4, r: 8 }); }
      if (f.mini && H.minion.step(f, dt)) { /* 부하는 저마다의 버릇대로 */ }
      else if (f.boss && bossAct(f, dt)) { /* 기술 쓰는 중엔 스스로 움직이지 않음 */ }
      else {
        var ax = W.x - f.x, ay = W.y - f.y, am = Math.hypot(ax, ay) || 1, v = f.sp * hopSp * (f.slow > W.t ? 0.45 : f.haste > W.t ? 1.4 : 1) * (f.climb && !f.boss ? 0.36 : 1); // climb = 벼랑을 넘는 중
        if (am > 900) { f.x = W.x - ax * 0.6; f.y = W.y - ay * 0.6; } // 너무 멀어진 적은 가까이 다시
        var sw = f.boss ? 0 : Math.sin(W.t * 1.7 + f.ph) * 0.35; // 저마다 조금씩 비틀거리며
        f.x += (ax / am - ay / am * sw) * v * dt; f.y += (ay / am + ax / am * sw) * v * dt;
        f.near = am < 60 + f.r; if (Math.abs(ax) > 6) f.right = ax > 0;
        f.face = Math.abs(ay) > Math.abs(ax) * 1.2 ? (ay < 0 ? "back" : "front") : ax < 0 ? "left" : "right";
      }
      // 서로 겹치지 않게 살짝 밀기 (가까운 칸끼리만)
      if (!f.boss) {
        key = Math.round(f.x / 34) + "," + Math.round(f.y / 34); var near = cell[key] || (cell[key] = []);
        for (var no = 0; no < near.length && no < 6; no++) { var o = near[no], ox = f.x - o.x, oy = (f.y - o.y) || 0.1, om = Math.hypot(ox, oy); if (om < f.r + o.r) { f.x += ox / om * 46 * dt; f.y += oy / om * 46 * dt; } }
        near.push(f);
      }
      if (f.act !== "ready" && Math.hypot(f.x - W.x, (f.y - W.y) * 1.25) < f.r * 0.8 + 9) ouch(f.hurt); // 기술을 준비하는 동안(빨간 길이 차오를 때)은 몸에 닿아도 안 다침
    }
    // 우리 부적
    W.shots = W.shots.filter(function (s) {
      s.t += dt;
      if (s.home) { var t = nearest(s, 260, s.hits); if (t) { var ta = Math.atan2(t.y - t.h * 0.45 - s.y, t.x - s.x), ca = Math.atan2(s.vy, s.vx), da = Math.atan2(Math.sin(ta - ca), Math.cos(ta - ca)); ca += Math.max(-8 * dt, Math.min(8 * dt, da)); s.vx = Math.cos(ca) * 380; s.vy = Math.sin(ca) * 380; } }
      s.x += s.vx * dt; s.y += s.vy * dt;
      for (var j = 0; j < F.length; j++) {
        var f = F[j]; if (f.dead || s.hits.indexOf(f) >= 0) continue;
        if (Math.hypot(f.x - s.x, f.y - f.h * 0.42 - s.y) < Math.max(f.r, f.h * 0.42) + s.r) {
          s.hits.push(f); hurt(f, s.dmg, s.c, s.vx, s.vy); echo(f, s.dmg, s.c); splash(s.x, s.y, s.dmg, f, s.c, s.boom);
          if (f.kind === "small" && s.thru-- > 0) continue; // 작은 것은 덤으로 꿰뚫고 지나감
          if (s.pierce-- <= 0) return false;
          if (W.over) return false;
        }
      }
      return s.t < s.max;
    });
    H.arts.step(dt); H.sword.step(dt); H.parade.step(dt); H.minion.zones(dt); H.hill.step(dt); H.shrine.step(dt);
    if (W.flow && !W.chain && b - W.pressed > 2.6) W.flow = 0; // 안 누르고 쉬면 풀림
    if (W.chain) stepChain(b, dt); H.multi.step(b); if (W.echo.length) stepEcho();
    W.bad = W.bad.filter(function (s) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.hypot(s.x - W.x, s.y - W.y + 22) < s.r + 12) { ouch(s.d || 8, !!s.d); if (s.ill) H.minion.ill(s.ill); return false; } return s.t < s.max; });
    W.foes = W.foes.filter(function (f) { return !f.dead; });
    stepLoot(dt);
    // 혼 조각
    var mag = (80 + 55 * lvOf("magnet")) * (H.shrine.on("white") ? 2.4 : 1); if (H.shrine.now()) mag = Math.max(mag * 1.6, 300); // 서낭당이 혼 조각을 끌어들임
    W.gems = W.gems.filter(function (g) {
      g.t += dt; var m = Math.hypot(g.x - W.x, g.y - W.y + 16);
      if (g.go || m < mag) { g.go += dt; var s = Math.min(m, (160 + g.go * 700) * dt); g.x += (W.x - g.x) / (m || 1) * s; g.y += (W.y - 16 - g.y) / (m || 1) * s; }
      if (m < 14) { W.xp += g.v; H.sfx.gem(g.v); return false; }
      return true;
    });
    if (W.gems.length > 120) W.gems[1].v += W.gems.shift().v; // 너무 많으면 오래된 것끼리 합침
    ease(dt);
    if (!W.over && W.xp >= X.need(W.lv)) { W.xp -= X.need(W.lv); W.lv++; W.due++; H.sfx.level(); }
  }
  function ease(dt) { W.txt = 0; W.fx = W.fx.filter(function (p) { p.t += dt; if (p.vx && p.k === "soul") { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 6); p.vy *= Math.exp(-dt * 6); } if (p.k === "dot") { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 4; p.vy *= 1 - dt * 4; } if (p.num) W.txt++; return p.t < p.max; }); }
  // 곡이 바뀌면 박자를 새로 셈. 그리던 그림은 남은 박만큼 그대로 이어짐
  H.onSong = function (end) { if (!W) return; W.tempo = H.song.tempo(); W.pressed = 0; W.lead = -1e9; var c = W.chain, b; if (c) { b = H.music.beat(); c.end = b + Math.max(0, c.end - c.now); c.now = b; c.half = Math.floor(b * 2); } if (W.fin) W.fin.q = null; H.rush.song(H.music.beat()); if (end && H.banner && H.state === "play" && !W.over) H.banner("♪ " + H.music.title, W.tempo.slow ? "#9fe4ff" : "#ffd457", true); };
  // 결과 화면으로 넘어가기 전에: 이겼는데 아직 날아오는 중인 것까지 챙김
  function sweep() { if (W.over === "win") while (W.loot.length) take(W.loot.pop()); }
  H.world = { skill: skill, sweep: sweep, ouch: ouch, flow: flow, start: start, step: step, level: lvOf, power: power, hurt: hurt, put: put, ki: ki };
})();
