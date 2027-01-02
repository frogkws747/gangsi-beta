/**
 * 명상수련 스킬 카드 (hunt_cards) — 공격 스킬 5칸 · 패시브 5칸, 저마다 10단계. 숫자와 이름은 hunt_rules.js
 * - 카드 = 스킬 + 갈래(MIX: 힘 · 넓이 · 고루 · 개수 · 빠르기) + 등급(CARD: 노말 · 레어 · 유니크 · 전설). 등급이 높으면 효과도 크고 단계도 더 오름
 * - 공격 5칸이 차면 그 5개만, 패시브 5칸이 차면 그 5개만 나옴
 * - 관통부 · 삼재부 · 추혼부는 처음부터 1단계. 카드로 키우기 전에는 칸을 안 씀
 * - 진화: 공격 10단계 + 짝 패시브를 가지고 있으면 금색 카드로 나옴
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, W = null;
  function lv(id) { return W.art[id] || 0; }
  function way(id) { return W.up[id] || 0; }
  function mine(id) { return lv(id) > (X.ARTS[id].orb ? 1 : 0); } // 칸을 쓰고 있나
  function used() { return Object.keys(X.ARTS).filter(mine).length; }
  function ways() { return Object.keys(X.WAYS).filter(way).length; }
  function mod(id) { return W.mod[id] || (W.mod[id] = { dmg: 0, size: 0, num: 0, spd: 0 }); }
  // 지금 세기: L 단계 · evo 진화했나 · dmg · size · spd 는 곱하는 값 · num 은 더하는 수
  function stat(id) { var m = mod(id); var T = W.tempo, A = H.rules.ARTS[id], orb = !A || A.orb; return { L: lv(id), evo: !!W.evo[id], dmg: (1 + m.dmg) * (orb ? 1 : T.area) * (W.evo[id] ? X.EVOLVE : 1), size: (1 + m.size) * T.wide * (1 + 0.03 * way("wide")), num: m.num, spd: 1 + m.spd }; }

  function weigh(list) { var s = 0, r, i; list.forEach(function (c) { s += c[0]; }); r = Math.random() * s; for (i = 0; i < list.length - 1; i++) { r -= list[i][0]; if (r < 0) break; } return i; }
  function grade() { var k = way("luck"); return weigh(X.CARD.map(function (c) { return [c.w + c.luck * k]; })); }
  function pct(v) { return Math.round(v * 100) + "%"; }

  // ---------- 카드 만들기 ----------
  function pairOf(id) { for (var k in X.EVO) if (X.EVO[k].way === id) return k; }
  function evoCard(id) { var a = X.ARTS[id], e = X.EVO[id]; return { kind: "evo", id: id, name: e.name, ic: e.ic || a.ic, art: e.art, desc: e.desc, tag: "진화!", hint: "체력 +" + Math.round(X.HEAL * 100) + "% · 박자마다 가까운 탄을 걷어 내고 대장을 밀어냄" }; }
  function artCard(id, not) {
    var a = X.ARTS[id], e = X.EVO[id], hint = "진화: 10단계 + " + X.WAYS[e.way].name + (way(e.way) ? " ✓" : "") + " → " + e.name;
    if (!lv(id)) return { kind: "art", id: id, name: a.name, ic: a.ic, g: 0, fresh: true, up: 1, add: {}, desc: a.desc, tag: "새 공격 스킬", hint: hint };
    var g = grade(), B = a.mix.filter(function (m) { return X.MIX[m].v[g] && (!not || not.indexOf(id + m) < 0); }); if (!B.length) return null;
    var m = B[Math.floor(Math.random() * B.length)], v = X.MIX[m].v[g], up = Math.min(X.CARD[g].up, X.TOP - lv(id)), add = {}, d;
    if (m === "both") { add.dmg = v[0]; add.size = v[1]; d = "피해 +" + pct(v[0]) + " · " + a.size + " +" + pct(v[1]); }
    else if (m === "num") { add.num = v; d = a.num.replace("#", v); if (X.MIX.num.dmg[g]) { add.dmg = X.MIX.num.dmg[g]; d += " · 피해 +" + pct(add.dmg); } }
    else { add[m] = v; d = (m === "dmg" ? "피해" : m === "size" ? a.size : "나가는 빠르기") + " +" + pct(v); }
    return { kind: "art", id: id, name: a.name + " · " + X.MIX[m].name, ic: a.ic, g: g, mix: m, up: up, add: add, desc: d, tag: X.CARD[g].name + " · " + lv(id) + " → " + (lv(id) + up) + "단계", hint: hint };
  }
  function wayCard(id) {
    var w = X.WAYS[id], g = grade(), n = way(id), up = Math.min(X.CARD[g].up, X.TOP - n), k = pairOf(id), e = X.EVO[k];
    return { kind: "way", id: id, name: w.name, ic: w.ic, g: g, up: up, fresh: !n, desc: w.desc.replace("#", Math.round(w.per * up * 10) / 10), tag: X.CARD[g].name + " 패시브 · " + n + " → " + (n + up) + "단계", hint: "진화: " + X.ARTS[k].name + " " + (lv(k) >= X.TOP ? "10단계 ✓" : lv(k) + "/10") + " → " + e.name };
  }
  // 나올 수 있는 것 [무게, 종류, 이름]
  function pool() {
    var C = [], id, k, full = used() >= X.SLOTS, wfull = ways() >= X.SLOTS;
    for (id in X.ARTS) {
      if (W.evo[id] || lv(id) >= X.TOP || (full && !mine(id))) continue;
      C.push([(mine(id) ? 1.6 + lv(id) * 0.2 : 0.55) * (way(X.EVO[id].way) ? 1.4 : 1), "art", id]);
    }
    for (id in X.WAYS) {
      if (way(id) >= X.TOP || (wfull && !way(id))) continue; k = pairOf(id);
      C.push([way(id) ? 0.7 : 0.5 + (mine(k) && !W.evo[k] ? lv(k) * 0.2 : 0), "way", id]); // 키우는 스킬의 짝은 자주 나옴
    }
    if (W.hp < W.max * 0.7) C.push([1, "heal", "heal"]);
    return C;
  }
  function heal() { return { kind: "heal", id: "heal", name: "약과 한 입", ic: "약", desc: "체력 30% 회복", tag: "" }; }
  function make(c, not) { return c[1] === "art" ? artCard(c[2], not) : c[1] === "way" ? wayCard(c[2]) : heal(); }
  function draw() {
    var out = [], C = pool(), id, c, not = [], n = 0;
    for (id in X.EVO) if (!W.evo[id] && lv(id) >= X.TOP && way(X.EVO[id].way)) out.push(evoCard(id));
    out = out.slice(0, 2);
    while (out.length < 3 && C.length) { c = make(C.splice(weigh(C), 1)[0]); if (c) out.push(c); }
    // 고를 스킬이 셋보다 적으면 같은 스킬의 다른 갈래로 채움
    while (out.length < 3 && n++ < 12) { C = pool().filter(function (q) { return q[1] === "art" && lv(q[2]); }); if (!C.length) break; out.forEach(function (o) { if (o.mix) not.push(o.id + o.mix); }); c = make(C[weigh(C)], not); if (c) out.push(c); }
    if (!out.length) out.push(heal());
    return out;
  }

  // ---------- 고름 ----------
  function pick(c) {
    W.safe = Math.max(W.safe, 1); var m, k;
    if (c.kind === "heal") W.hp = Math.min(W.max, W.hp + W.max * 0.3);
    else if (c.kind === "evo") { W.evo[c.id] = 1; W.evos++; W.hp = Math.min(W.max, W.hp + W.max * X.HEAL); H.fx.frame("heavy", "255,215,110"); H.fx.shake(12); H.fx.punch(0.1); H.fx.burst(W.x, W.y - 30, "255,215,110", 3); if (H.banner) H.banner(c.name + " 진화!", "#ffd457"); H.sfx.phase(); }
    else if (c.kind === "art") { W.art[c.id] = Math.min(X.TOP, lv(c.id) + c.up); m = mod(c.id); for (k in c.add) m[k] += c.add[k]; }
    else { W.up[c.id] = Math.min(X.TOP, way(c.id) + c.up); if (c.id === "breath") { k = W.max; W.max = W.full * (1 + 0.03 * way("breath")); W.hp += W.max - k; } }
  }
  // 칸을 쓰는 것 [글자, 단계, 진화?, 이름, 공격이면 1, 키운 내용]
  function list() {
    var o = [], id, m, t;
    for (id in X.ARTS) if (mine(id)) { m = mod(id); t = []; if (m.dmg) t.push("피해 +" + pct(m.dmg)); if (m.size) t.push("범위 +" + pct(m.size)); if (m.num) t.push("개수 +" + m.num); if (m.spd) t.push("빠르기 +" + pct(m.spd)); o.push([W.evo[id] && X.EVO[id].ic || X.ARTS[id].ic, lv(id), !!W.evo[id], W.evo[id] ? X.EVO[id].name : X.ARTS[id].name, 1, t.join(" · ")]); }
    for (id in X.WAYS) if (way(id)) o.push([X.WAYS[id].ic, way(id), false, X.WAYS[id].name, 0, X.WAYS[id].desc.replace("#", Math.round(X.WAYS[id].per * way(id) * 10) / 10)]);
    return o;
  }
  H.cards = { reset: function (w) { W = w; W.mod = {}; W.evo = {}; W.full = W.max; }, stat: stat, draw: draw, pick: pick, list: list, slots: function () { return [used(), ways()]; } };
})();
