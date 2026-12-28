/**
 * 부적 대전 — 리듬 전투 규칙 (battle_power): 기세 · 필살 부적 · 박자 막기 · 속성 반응 · 파티 조합
 * - 기세: 콤보 10 / 20 / 40 이상이면 내 공격 +5 / +10 / +15%
 * - 필살 부적: 판정이 좋을수록 게이지가 참 → 다 차면 다음 GREAT 이상에 발동, 반 박마다 4연타. 종류는 그때의 느낌
 * - 박자 막기: 상대가 강공격을 예고하면 다음 3번의 판정이 방패. 3번 다 GREAT 이상이면 반격
 * - 속성 반응: 상대에게 묻은 속성 위에 정해진 다음 느낌으로 때리면 터짐  ❄️→🔥→💤→♨️→❄️ (한 바퀴로 이어짐)
 * - 파티 조합: 공격형 · 마법형 비율, 사무소 식구, 대장 원귀 수로 정해짐
 * 전부 "판정 결과 → 계산"뿐이라 battle_rules.js 처럼 같은 결과면 같은 전투. 그림은 battle_power_fx.js
 * battle_rules · battle_impact 뒤, battle_main 앞에 불러온다
 */
(function () {
  var B = window.GangsiLab.stage.battle;
  var FULL = 100, GAIN = { PERFECT: 14, GREAT: 10, GOOD: 4, MISS: -8 };

  var GUARD = (B.GUARD = 3); // 강공격을 막는 데 필요한 판정 수

  // 상대에게 묻은 속성(앞) → 지금 느낌(뒤)
  var REACT = {
    "ice>fire": { name: "융해 폭발", desc: "피해 +60%", dmg: 1.6 },
    "fire>sleep": { name: "탈진", desc: "상대가 1번 잠듦", dmg: 1, sleep: 1 },
    "sleep>burn": { name: "악몽", desc: "피해 +30% · 화상 3초 더", dmg: 1.3, burn: 3 },
    "burn>ice": { name: "온도 충격", desc: "피해 +20% · 최전선 크게 밀기", dmg: 1.2, push: 0.08 }
  };
  B.NEXT_FEEL = { ice: "fire", fire: "sleep", sleep: "burn", burn: "ice" };
  B.REACT = REACT;

  var ULT = {
    fire: { name: "화염 부적진", k: 5 },
    ice: { name: "빙결 부적진", k: 4, slow: 6 },
    burn: { name: "홍련 부적진", k: 4, burn: 6 },
    sleep: { name: "몽환 부적진", k: 3.4, sleep: 2 }
  };
  B.ULT = ULT;

  // ---------- 파티 조합 ----------
  var FAMILY = { mimi: 1, yuna: 1, riri: 1, sora: 1, nabi: 1, hwarang: 1, pangpang: 1 };
  B.teamCombo = function (ids) {
    var atk = 0, fam = 0, boss = 0, out = [];
    ids = ids.filter(function (id) { return B.UNITS[id] && !B.UNITS[id].solo; }); // 빈자리(이단의 부적)는 빼고
    ids.forEach(function (id) {
      if (B.role && B.role(id) === "atk") atk++;
      if (FAMILY[id]) fam++;
      if (B.UNITS[id] && B.UNITS[id].tag === "정화한 원귀") boss++;
    });
    if (atk >= 3) out.push({ id: "rush", name: "돌격대", desc: "공격 +12%" });
    else if (ids.length - atk >= 3) out.push({ id: "mage", name: "주술단", desc: "필살 게이지 +25%" });
    else if (atk >= 2 && ids.length - atk >= 2) out.push({ id: "yinyang", name: "음양 조화", desc: "강공격 피해 -30%" });
    if (fam >= 2) out.push({ id: "family", name: "사무소 식구", desc: "필살 쓰면 체력 +15" });
    if (boss >= 2) out.push({ id: "boss", name: "대장 연합", desc: "필살 피해 +20%" });
    return out;
  };

  var P = (B.pw = { gauge: 0, combo: 0, team: [], events: [], strikes: [], stats: {}, reactAt: -99 });
  function has(id) { return P.team.some(function (c) { return c.id === id; }); }
  function emit(type, o) { o = o || {}; o.type = type; P.events.push(o); }

  // opt = { beat, first, notes(획 시각들), heavy(강공격 피해) }
  P.reset = function (opt) {
    P.beat = opt.beat; P.first = opt.first; P.notes = opt.notes; P.heavyDmg = opt.heavy;
    P.team = B.teamCombo(B.me.pool);
    P.gauge = 20; P.ready = false; P.combo = 0;
    P.mark = null; P.reactAt = -99;
    P.guard = null; P.nextHeavy = opt.first + opt.beat * 16;
    P.strikes = []; P.events = [];
    P.stats = { ult: 0, react: 0, counter: 0, block: 0 };
  };

  // battle_rules 의 공격 계산이 부른다: 내 공격에 곱할 값 (상대는 1)
  B.modify = function (s, grade) {
    if (s !== B.me) return 1;
    var m = P.combo >= 40 ? 1.15 : P.combo >= 20 ? 1.1 : P.combo >= 10 ? 1.05 : 1;
    if (has("rush")) m *= 1.12;
    var key = P.mark && B.t < P.mark.until ? P.mark.el + ">" + s.feel : "", r = REACT[key];
    if (r && grade !== "GOOD" && B.t - P.reactAt > 6) {
      P.reactAt = B.t; P.stats.react++;
      m *= r.dmg;
      if (r.sleep && s.foe.sleep === 0) s.foe.sleep = r.sleep;
      if (r.burn) P.burnMore = r.burn;
      if (r.push) B.front += r.push;
      emit("react", { name: r.name, desc: r.desc, el: s.feel });
      P.mark = null; // 터지고 나면 다시 묻혀야 함
      return m;
    }
    if (!P.mark || P.mark.el !== s.feel || B.t >= P.mark.until) P.mark = { el: s.feel, until: 0 };
    P.mark.until = B.t + 8;
    return m;
  };

  function fire() {
    var u = ULT[B.me.feel], fans = Math.min(2, B.fans(B.me).length), el = B.ELEMENTS[B.me.feel];
    var cc = B.me.feel === "ice" || B.me.feel === "sleep";
    var total = B.power(B.me) * B.K_DMG * el.mult * (1 + (cc ? 0 : 0.2 * fans)) * u.k * (has("boss") ? 1.2 : 1);
    P.gauge = 0; P.ready = false; P.stats.ult++;
    // 컷인이 지나간 뒤 박자에 맞춰 반 박마다 4연타 (마지막이 가장 셈)
    var n = Math.ceil((B.t - P.first) / P.beat + 1.3), at = P.first + n * P.beat;
    [0.2, 0.2, 0.2, 0.4].forEach(function (k, i) {
      P.strikes.push({ at: at + i * P.beat / 2, dmg: Math.max(1, Math.round(total * k)), i: i, el: B.me.feel });
    });
    if (u.slow) B.ai.slowUntil = Math.max(B.ai.slowUntil, B.t + u.slow);
    if (u.burn) B.ai.burnUntil = Math.max(B.ai.burnUntil, B.t + u.burn);
    if (u.sleep) B.ai.sleep = Math.max(B.ai.sleep, u.sleep);
    if (has("family")) B.me.hp = Math.min(B.me.max, B.me.hp + 15);
    emit("ult", { name: u.name, el: B.me.feel, dur: Math.min(0.9, at - B.t + 0.06) });
  }

  // 내 판정이 하나 나올 때마다 (공격 계산 앞)
  P.before = function (g) { P.combo = g === "MISS" ? 0 : P.combo + 1; };
  // 공격 계산 뒤
  P.after = function (g) {
    if (B.result) return;
    if (P.burnMore) { B.ai.burnUntil = Math.max(B.ai.burnUntil, B.t) + P.burnMore; P.burnMore = 0; }
    if (P.guard) {
      P.guard.got.push(g);
      emit("guard", { ok: g === "PERFECT" || g === "GREAT", half: g === "GOOD" });
      if (P.guard.got.length >= GUARD) endGuard();
    }
    if (P.ready && (g === "PERFECT" || g === "GREAT")) { fire(); return; }
    var was = P.gauge, add = GAIN[g] * (g !== "MISS" && has("mage") ? 1.25 : 1);
    if (P.ready) return; // 꽉 찬 게이지는 놓쳐도 안 줄어듦
    P.gauge = Math.max(0, Math.min(FULL, was + add));
    if (P.gauge >= FULL) { P.ready = true; emit("ready"); }
  };

  function endGuard() {
    var g = P.guard, pt = 0;
    P.guard = null;
    if (!g) return;
    g.got.forEach(function (x) { pt += x === "MISS" ? 0 : x === "GOOD" ? 0.5 : 1; });
    P.nextHeavy = B.t + P.beat * 24;
    if (pt >= GUARD) {
      P.stats.counter++;
      emit("counter");
      B.hurt(B.ai, Math.max(3, Math.round(B.power(B.me) * B.K_DMG * 2.5)), B.me, "counter");
      B.front += 0.06;
      return;
    }
    if (pt >= 2) P.stats.block++;
    var d = Math.round(P.heavyDmg * (1 - pt * 0.27) * (has("yinyang") ? 0.7 : 1));
    emit("heavy", { pt: pt });
    B.hurt(B.me, Math.max(1, d), B.ai, "heavy");
  }

  // 매 프레임: 필살 연타 · 강공격 예고
  P.tick = function (t) {
    if (B.result) { P.guard = null; P.strikes.length = 0; return; }
    while (P.strikes.length && t >= P.strikes[0].at) {
      var s = P.strikes.shift();
      emit("strike", s);
      B.hurt(B.ai, s.dmg, B.me, "ult");
      if (B.result) return;
    }
    if (P.guard) {
      if (t > P.guard.until) { while (P.guard.got.length < GUARD) P.guard.got.push("MISS"); endGuard(); }
      return;
    }
    if (!P.heavyDmg || t < P.nextHeavy || P.strikes.length || B.ai.sleep > 0) return;
    // 앞으로 3번 칠 획이 가까이 있을 때만 예고 (쉬는 구간에는 안 나옴)
    var up = P.notes.filter(function (x) { return x > t + P.beat * 1.5; }).slice(0, GUARD);
    if (up.length < GUARD || up[GUARD - 1] - t > P.beat * 16) { P.nextHeavy = t + P.beat * 2; return; }
    P.guard = { from: t, until: up[GUARD - 1] + 0.6, start: up[0] - 0.3, got: [] };
    emit("warn");
  };
})();
