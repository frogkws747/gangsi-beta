/**
 * 명상수련 부하 (hunt_minion) — 대장 원귀 밑에 하급 원귀 셋이 섞여 나옴. 하나는 근거리, 하나는 원거리, 하나는 방해(디버프)
 * - 역할(ROLE): tank 단단함 · rush 돌진 · shot 던지기 · flash 약화 번쩍 · root 뿌리 묶기 · mist 느려지는 안개 · clock 둘레 원귀를 빠르게
 * - 이단에게 걸리는 것: slow 걸음 느려짐 · weak 공격 약해짐 · root 못 움직임 (W.ill = { 이름: 끝나는 시각 })
 */
(function () {
  var H = window.GangsiHunt, G = window.GangsiSpirits, W = null, TAU = Math.PI * 2;
  var ROLE = {
    heukgwi: { t: "tank", say: "근거리 · 단단함", hp: 2.4, sp: 0.8 },
    mongdal: { t: "rush", say: "근거리 · 돌진", hp: 1.2, sp: 1 },
    agwi: { t: "rush", say: "근거리 · 돌진", hp: 1.5, sp: 0.9 },
    dokkaebul: { t: "shot", say: "원거리 · 도깨비불", hp: 0.9, sp: 1, n: 1, v: 135, r: 10, cd: 2.8 },
    kkamagwi: { t: "shot", say: "원거리 · 빠른 깃털", hp: 0.8, sp: 1.3, n: 1, v: 215, r: 7, cd: 2.6 },
    japangi: { t: "shot", say: "원거리 · 세 갈래", hp: 1.4, sp: 0.7, n: 3, v: 120, r: 8, cd: 3.6 },
    geomi: { t: "shot", say: "방해 · 거미줄에 느려짐", hp: 1, sp: 1, n: 1, v: 150, r: 11, cd: 3.2, ill: "slow", d: 4 },
    hwajang: { t: "shot", say: "방해 · 맞으면 공격 약해짐", hp: 1, sp: 0.9, n: 2, v: 130, r: 9, cd: 3.4, ill: "weak", d: 4 },
    garodeung: { t: "flash", say: "방해 · 번쩍이면 공격 약해짐", hp: 1.3, sp: 0.8, cd: 4.5 },
    deombul: { t: "root", say: "방해 · 뿌리에 발이 묶임", hp: 1.2, sp: 0.7, cd: 4.5 },
    jihasil: { t: "mist", say: "방해 · 안개 속에서 느려짐", hp: 1.2, sp: 0.8, cd: 5 },
    sigye: { t: "clock", say: "방해 · 둘레 원귀가 빨라짐", hp: 1.6, sp: 0.8 }
  };
  // 대장 → [근거리, 원거리, 방해]
  var TEAM = {
    gaksital: ["mongdal", "dokkaebul", "deombul"], dalgyal: ["heukgwi", "kkamagwi", "hwajang"], mukkae: ["agwi", "japangi", "garodeung"], yageun: ["mongdal", "japangi", "sigye"],
    mulgwi: ["agwi", "kkamagwi", "hwajang"], geuseun: ["heukgwi", "dokkaebul", "garodeung"], jangsan: ["agwi", "kkamagwi", "deombul"], gumiho: ["mongdal", "dokkaebul", "geomi"],
    heukmu: ["heukgwi", "kkamagwi", "jihasil"], dueoksini: ["agwi", "dokkaebul", "sigye"], bulgasal: ["heukgwi", "japangi", "jihasil"], heuksaja: ["mongdal", "kkamagwi", "geomi"]
  };
  var ILL = { slow: { name: "느려짐!", c: "150,225,255", s: 2.4 }, weak: { name: "공격 약해짐!", c: "255,150,200", s: 3.5 }, root: { name: "발 묶임!", c: "150,240,110", s: 0.9 } };
  function ill(id) { var I = ILL[id]; if (W.over || (id === "root" && W.t < (W.free || 0))) return; if (!(W.ill[id] > W.t)) W.fx.push({ k: "text", x: W.x, y: W.y - 96, text: I.name, c: I.c, t: 0, max: 1 }); W.ill[id] = W.t + I.s; if (id === "root") W.free = W.t + I.s + 2.5; }
  function has(id) { return W.ill[id] > W.t; }

  function pick() { // 이번에 나올 부하 (없으면 null = 사념체)
    var a = W.cfg.team || [], far = 0, bad = 0, i;
    if (!a.length || Math.random() > (W.st.n < 2 ? 0.25 : 0.45) / H.rules.HORDE) return null;
    W.foes.forEach(function (f) { if (f.mini) { var r = f.role; if (r.t === "shot" && !r.ill) far++; else if (r.t !== "tank" && r.t !== "rush") bad++; } });
    i = Math.random(); i = i < 0.5 ? 0 : i < 0.8 ? 1 : 2;
    if ((i === 1 && far >= 4) || (i === 2 && bad >= 2)) i = 0; // 멀리서 쏘는 것 · 방해하는 것이 너무 많지 않게
    return a[i];
  }
  function make(f, foe) {
    var r = ROLE[foe.id]; f.foe = foe; f.mini = true; f.role = r; f.hp = f.max = f.hp * r.hp; f.sp *= r.sp; f.wait = 1.2 + Math.random() * 1.5;
    if (!W.met[foe.id]) { W.met[foe.id] = 1; if (H.banner && W.t > 2.5) H.banner(foe.name + " · " + r.say, foe.color, true); }
  }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255); }
  function fire(f, dx, dy, m) {
    var r = f.role, a = Math.atan2(dy, dx), i;
    for (i = 0; i < r.n; i++) { var b = a + (i - (r.n - 1) / 2) * 0.3; W.bad.push({ x: f.x, y: f.y - f.h * 0.45, vx: Math.cos(b) * r.v, vy: Math.sin(b) * r.v, t: 0, max: 3.4, r: r.r, c: rgb(f.foe.color), ill: r.ill, d: r.d || 6 }); }
  }
  // 부하의 움직임. true = 여기서 다 움직였음 (보통 걸음을 안 함)
  function step(f, dt) {
    var r = f.role, dx = W.x - f.x, dy = W.y - 12 - f.y, m = Math.hypot(dx, dy) || 1, fast = f.slow > W.t ? 0.45 : f.haste > W.t ? 1.4 : 1;
    if (Math.abs(dx) > 6) f.right = dx > 0; f.face = Math.abs(dy) > Math.abs(dx) * 1.2 ? (dy < 0 ? "back" : "front") : dx < 0 ? "left" : "right"; f.near = m < 60 + f.r;
    f.wait -= dt;
    if (r.t === "tank") return false;
    if (r.t === "clock") { if (!(f.tick > W.t)) { f.tick = W.t + 0.5; W.foes.forEach(function (o) { if (o !== f && !o.boss && Math.hypot(o.x - f.x, o.y - f.y) < 140) o.haste = W.t + 0.7; }); } return far(f, m, dx, dy, 120, dt, fast); }
    if (f.act) {
      f.actT -= dt;
      if (f.act === "dash") { f.x += Math.cos(f.ang) * 400 * dt; f.y += Math.sin(f.ang) * 400 * dt; if (f.actT <= 0) { f.act = ""; f.wait = 2.6; } }
      else if (f.actT <= 0) {
        if (r.t === "rush") { f.act = "dash"; f.actT = 0.38; } else { f.act = ""; f.wait = r.cd * (0.85 + Math.random() * 0.3);
          if (r.t === "shot") fire(f, dx, dy, m); else if (r.t === "flash") { W.fx.push({ k: "ring", x: f.x, y: f.y - 20, r: 150, c: rgb(f.foe.color), t: 0, max: 0.4 }); if (m < 150) ill("weak"); } }
      }
      return true;
    }
    if (f.wait <= 0 && f.born > 0.6) {
      if (r.t === "rush" && m < 185) { f.act = "ready"; f.actT = 0.6; f.ang = Math.atan2(dy, dx); return true; }
      if (r.t === "shot" && m < 290) { f.act = "ready"; f.actT = 0.45; return true; }
      if (r.t === "flash" && m < 170) { f.act = "ready"; f.actT = 0.8; return true; }
      if ((r.t === "root" || r.t === "mist") && m < 290) { f.act = "ready"; f.actT = 0.4; f.wait = r.cd; W.zones.push({ x: W.x, y: W.y, r: r.t === "root" ? 44 : 62, t: 0, arm: r.t === "root" ? 0.95 : 0.7, max: r.t === "root" ? 1.35 : 4.2, ill: r.t === "root" ? "root" : "slow", c: rgb(f.foe.color) }); return true; }
    }
    return r.t === "rush" ? false : far(f, m, dx, dy, r.t === "flash" ? 95 : 165, dt, fast);
  }
  function far(f, m, dx, dy, keep, dt, fast) { // 거리를 두고 맴돎
    if (m > 900) { f.x = W.x - dx * 0.5; f.y = W.y - dy * 0.5; return true; }
    var s = m > keep + 30 ? 1 : m < keep - 30 ? -0.8 : 0, v = f.sp * 1.15 * fast * dt, o = Math.sin(f.ph) > 0 ? 0.55 : -0.55;
    f.x += (dx / m * s - dy / m * o) * v; f.y += (dy / m * s + dx / m * o) * v; return true;
  }
  function zones(dt) {
    W.zones = W.zones.filter(function (z) { z.t += dt; if (z.slam) { H.boss.slam(z); return z.t < z.max; } if (z.t > z.arm && !(z.ill === "root" && z.hit) && Math.hypot(z.x - W.x, (z.y - W.y) * 1.25) < z.r) { z.hit = true; ill(z.ill); if (z.ill === "root") H.world.ouch(4, true); } return z.t < z.max; });
  }
  // ---------- 그림 ----------
  function under(g) {
    W.zones.forEach(function (z) {
      var on = z.t > z.arm, u = Math.min(1, z.t / z.arm), a = Math.min(1, (z.max - z.t) * 3), i;
      g.save(); g.translate(z.x, z.y); g.scale(1, 0.8);
      g.fillStyle = "rgba(" + z.c + "," + (on ? 0.32 : 0.12) * a + ")"; g.beginPath(); g.arc(0, 0, z.r, 0, TAU); g.fill(); g.strokeStyle = "rgba(" + z.c + "," + 0.8 * a + ")"; g.lineWidth = 2.5; g.stroke();
      if (!on) { g.beginPath(); g.arc(0, 0, z.r * u, 0, TAU); g.stroke(); }
      else if (z.ill === "root") { g.lineWidth = 6; for (i = 0; i < 9; i++) { var t = i / 9 * TAU, h = 34 * Math.min(1, (z.t - z.arm) * 9) * a; g.beginPath(); g.moveTo(Math.cos(t) * z.r * 0.75, Math.sin(t) * z.r * 0.75); g.quadraticCurveTo(Math.cos(t) * z.r * 0.8, Math.sin(t) * z.r * 0.75 - h, Math.cos(t) * z.r * 0.35, Math.sin(t) * z.r * 0.4 - h); g.stroke(); } }
      g.restore();
    });
    W.foes.forEach(function (f) {
      if (!f.mini || f.dead) return; var c = rgb(f.foe.color);
      if (f.role.t === "rush" && f.act === "ready") { g.save(); g.translate(f.x, f.y - 8); g.rotate(f.ang); g.fillStyle = "rgba(255,70,60,0.28)"; g.fillRect(0, -f.r, 160, f.r * 2); g.fillStyle = "rgba(255,90,70,0.35)"; g.fillRect(0, -f.r, 160 * (1 - f.actT / 0.6), f.r * 2); g.restore(); }
      if (f.role.t === "flash" && f.act) { g.strokeStyle = "rgba(" + c + ",0.8)"; g.lineWidth = 2.5; g.beginPath(); g.arc(f.x, f.y - 20, 150, 0, TAU); g.stroke(); g.fillStyle = "rgba(" + c + "," + 0.2 * (1 - f.actT / 0.8) + ")"; g.fill(); }
      if (f.role.t === "clock") { g.strokeStyle = "rgba(" + c + "," + (0.25 + W.pulse * 0.3) + ")"; g.lineWidth = 2; g.setLineDash([9, 8]); g.beginPath(); g.ellipse(f.x, f.y - 4, 140, 112, W.t * 0.5, 0, TAU); g.stroke(); g.setLineDash([]); }
    });
  }
  H.minion = {
    team: function (foe) {
      var a = TEAM[foe.id] || ["agwi", "dokkaebul", "geomi"].map(function (id, i) { return id === foe.id ? ["heukgwi", "kkamagwi", "hwajang"][i] : id; });
      return a.map(function (id) { return H.level.low(id); });
    },
    reset: function (w) { W = w; W.ill = {}; W.met = {}; W.zones = []; W.flow = 0; W.free = 0; },
    pick: pick, make: make, step: step, zones: zones, ill: ill, has: has, under: under, ILL: ILL
  };
})();
