/**
 * 부적 대전 — 규칙 (battle v3, 줄다리기)
 * - 이단(대장) 앞에 내 강시·원귀 부대, 반대편엔 원귀 대장과 원귀 부대. 가운데 최전선을 서로 밀어붙인다
 * - 획 하나 = 공격 1번: 슬롯 릴 3칸이 판정에 따라 멈추고 → 나온 동료가 부대에 합류/강화 → 부대 전체가 공격
 * - 메인 음악은 배틀 내내 그대로, LP판을 돌려 "느낌"만 바꾼다: 강렬(불)·차갑게(얼음)·애절(화상)·느긋(수면)
 *   느낌 = 지금 공격에 붙는 속성. 배틀 중 언제든 바꿀 수 있고(다음 박에 적용), 페이즈마다 많이 쓴 색이 기록된다
 * - 메인곡 시너지: 파티에 그 메인 음악이 자기 곡인 동료가 있으면 → 공격 속성은 공격력 +%, 군중제어는 확률·지속 ↑
 * - 끝: 대장 체력 0 → 즉시 승부, 3페이즈가 끝나면 남은 체력으로 판정
 * - 온라인 대비: 판정은 각자 폰에서, 전투는 "결과(등급·릴) → 계산"만. 같은 결과면 누가 계산해도 같은 전투
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;

  // ---------- 데이터 ----------
  // 느낌(= 속성). feel = LP판에 적힌 이름
  var ELEMENTS = {
    fire: { feel: "강렬하게", name: "강한 불", icon: "🔥", color: "#ff7a2a", mult: 1.35, desc: "피해 크게" },
    ice: { feel: "차갑게", name: "강한 얼음", icon: "❄️", color: "#7fe0ff", mult: 1.1, desc: "적 느려짐 (힘 -30%)" },
    burn: { feel: "애절하게", name: "불 + 화상", icon: "♨️", color: "#ff4f6a", mult: 1.0, desc: "3초 동안 화상 피해" },
    sleep: { feel: "느긋하게", name: "수면 (군중제어)", icon: "💤", color: "#c9a7ff", mult: 0.75, desc: "적 공격을 잠재움" }
  };
  var FEELS = ["fire", "ice", "burn", "sleep"];
  // 메인 음악(LP 소장): 동료마다 자기 곡이 있다. locked = 아직 못 구한 곡
  var TRACKS = [
    { id: "ga", title: "Gravity Anchor", genre: "락", song: "gravity_anchor" },
    { id: "nabi_sunday", title: "Sunday Morning Light", genre: "잔잔한 곡 · 나비", song: "nabi_sunday" },
    { id: "hwarang_siren", title: "도심의 사이렌", genre: "액션 힙합 · 화랑", song: "hwarang_siren", locked: true, needReward: "pet_hwarang" },
    { id: "hwarang_path", title: "좁은 길 끝에", genre: "감성 힙합 · 그날의 화랑", song: "hwarang_path", locked: true, needReward: "pet_hwarang" },
    { id: "riri_picture", title: "가질 수 없는 그림", genre: "그래피티 록 · 리리", song: "riri_picture", locked: true, needReward: "pet_riri" },
    { id: "yuna_top", title: "꼭대기까지", genre: "아이돌 · 유나", song: "yuna_top", locked: true, needReward: "yuna" }, // 유나를 얻으면 열림 (battle_main.js)
    { id: "sora_rail", title: "레일 위 올라타", genre: "스케이트 힙합 · 소라", song: "sora_rail", locked: true, needReward: "pet_sora" },
    { id: "pangpang_floor", title: "바닥을 깨워", genre: "브레이크 힙합 · 팡팡", song: "pangpang_floor", locked: true, needReward: "pet_pangpang" },
    { id: "gaksital_smile", title: "웃지 않아도 돼", genre: "다크 왈츠 · 각시탈 하나", song: "gaksital_smile", locked: true, needReward: "pet_gaksital" }, // 각시탈 기억 찾기를 끝내면 열림
    { id: "mimi_song", title: "엄마의 노래", genre: "자장가 · 5년 전 미미", song: "mimi_mom", locked: true, needReward: "mimi" }, // 첫 퀘스트를 끝내면 열림
    { id: "wisp_song", title: "도깨비불 메탈", genre: "헤비메탈", locked: true },
    { id: "water_song", title: "물귀신의 노래", genre: "락발라드", locked: true }
  ];
  // 동료(릴 그림). atk = 1단계 공격력, theme = 그 동료의 메인곡
  var UNITS = {
    mimi: { name: "미미", atk: 3, theme: "mimi_song", kind: "sprite", spr: "mimi", icon: "./assets/chars/mimi_portrait.webp?v=1", heal: 2 },
    go: { name: "고달배", atk: 5, theme: "ga", kind: "sprite", spr: "go_dalbae", icon: "./assets/chars/go_dalbae_portrait.webp?v=1" },
    wisp: { name: "도깨비불", atk: 4, theme: "wisp_song", kind: "ghost", color: "#5fb8ff" },
    water: { name: "물귀신", atk: 4, theme: "water_song", kind: "ghost", color: "#5fe0b0" },
    // 강시 크루 12명 (그림 = assets/chars/<id>_left/right/portrait.webp)
    momo: { name: "모모", tag: "게이머", atk: 4, theme: "ga", kind: "sprite", spr: "momo", icon: "./assets/chars/momo_portrait.webp?v=1" },
    nabi: { name: "나비", tag: "고양이 집사", atk: 3, theme: "nabi_sunday", kind: "sprite", spr: "nabi", icon: "./assets/chars/nabi_portrait.webp?v=1", heal: 1 },
    chacha: { name: "차차", tag: "꼬마 다도인", atk: 3, theme: "water_song", kind: "sprite", spr: "chacha", icon: "./assets/chars/chacha_portrait.webp?v=1", heal: 1 },
    yuna: { name: "유나", tag: "아이돌 강시", atk: 4, theme: "yuna_top", kind: "sprite", spr: "yuna", icon: "./assets/chars/yuna_portrait.webp?v=1" }, // 「꼭대기까지」 클리어 보상
    hwarang: { name: "화랑", tag: "목검 강시", atk: 5, theme: "hwarang_siren", kind: "sprite", spr: "hwarang", ver: 2, icon: "./assets/chars/hwarang_portrait.webp?v=2" }, // 화랑 퀘스트 보상 (새 그림)
    dal: { name: "달", tag: "달토끼", atk: 3, theme: "nabi_sunday", kind: "sprite", spr: "dal", icon: "./assets/chars/dal_portrait.webp?v=1", heal: 1 },
    gong: { name: "공", tag: "징 치는 아이", atk: 4, theme: "wisp_song", kind: "sprite", spr: "gong", icon: "./assets/chars/gong_portrait.webp?v=1" },
    riri: { name: "리리", tag: "그래피티", atk: 4, theme: "riri_picture", kind: "sprite", spr: "riri", icon: "./assets/chars/riri_portrait.webp?v=2" }, // 리리 퀘스트 보상
    bong: { name: "봉", tag: "비트박서", atk: 4, theme: "ga", kind: "sprite", spr: "bong", icon: "./assets/chars/bong_portrait.webp?v=1" },
    sora: { name: "소라", tag: "스케이터", atk: 4, theme: "sora_rail", kind: "sprite", spr: "sora", ver: 2, icon: "./assets/chars/sora_portrait.webp?v=2" }, // 소라 퀘스트 보상 (새 그림)
    pangpang: { name: "팡팡", tag: "비보이 강시", atk: 4, theme: "pangpang_floor", kind: "sprite", spr: "pangpang", ver: 2, icon: "./assets/chars/pangpang_portrait.webp?v=2" }, // 팡팡 퀘스트 보상 (새 그림)
    dudu: { name: "두두", tag: "졸린 먹보", atk: 3, theme: "nabi_sunday", kind: "sprite", spr: "dudu", icon: "./assets/chars/dudu_portrait.webp?v=1", heal: 1 },
    kiki: { name: "키키", tag: "DJ", atk: 4, theme: "ga", kind: "sprite", spr: "kiki", icon: "./assets/chars/kiki_portrait.webp?v=1" },
    idan_paper: { name: "이단의 부적", atk: 0, theme: "", kind: "solo", icon: "./assets/ui/tal_b.webp", solo: true }, // 파티 빈자리: 동료 대신 이단이 직접 (공격력은 PAPER)
    baek_solo: { name: "백도사", atk: 0, theme: "ga", kind: "solo", icon: "./assets/chars/baek_portrait.webp?v=1", solo: true }, // 마을 1대1: 부하 없음
    e_wander: { name: "떠돌이 원귀", atk: 5, theme: "ga", kind: "ghost", color: "#e6dcff" },
    e_red: { name: "붉은 원귀", atk: 5, theme: "wisp_song", kind: "ghost", color: "#ff6a6a" },
    e_shadow: { name: "그림자 원귀", atk: 5, theme: "mimi_song", kind: "ghost", color: "#9a7ac8" }
  };
  var GRADE = { PERFECT: 1.3, GREAT: 1.0, GOOD: 0.7, MISS: 0 };
  var PAPER = [0, 14, 30, 42, 32]; // 파티 빈자리 수(0~4)마다 이단이 대신 내는 힘 — 동료가 적은 초반에도 이길 수 있게, 그래도 동료를 얻을수록 빨리 이기게
  var MAX_UNITS = 6, MAX_LVL = 5, HP = 300, K_DMG = 0.036;
  var AI_ODDS_NORMAL = [["PERFECT", 0.3], ["GREAT", 0.4], ["GOOD", 0.18], ["MISS", 0.12]];
  var AI_ODDS = [["PERFECT", 0.3], ["GREAT", 0.4], ["GOOD", 0.18], ["MISS", 0.12]];

  // 같은 씨앗이면 같은 결과 (온라인에서 양쪽 계산을 맞추기 위함)
  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var B = (S.battle = { ELEMENTS: ELEMENTS, FEELS: FEELS, TRACKS: TRACKS, UNITS: UNITS, HP: HP });

  // 지금 느낌(속성) · 메인 음악이 자기 곡인 동료
  B.phaseEl = function (s) { return ELEMENTS[s.feel]; };
  B.fans = function (s) {
    return s.pool.filter(function (u) { return UNITS[u].theme === s.main; });
  };
  // 느낌 바꾸기 (온라인이면 이 이벤트만 서로 보내면 된다)
  B.setFeel = function (s, el) {
    if (!ELEMENTS[el] || s.feel === el) return;
    s.feel = el;
    s.switches++;
    B.events.push({ type: "feel", side: s, el: el });
  };
  // 페이즈별로 가장 오래 쓴 느낌 (상대가 어떤 페이즈에 뭘 썼는지 색으로 보여주기용)
  B.mainFeel = function (s, ph) {
    var u = s.usage[ph], best = null, bt = -1;
    if (!u) return null;
    for (var k in u) if (u[k] > bt) { bt = u[k]; best = k; }
    return best;
  };

  B.track = function (id) {
    for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) return TRACKS[i];
    return TRACKS[0];
  };

  function side(name, pool, main, feel, commander, hp) {
    hp = hp || HP;
    return {
      name: name, commander: commander, hp: hp, max: hp, pool: pool, main: main, feel: feel, usage: {}, switches: 0,
      units: [], reels: [pool[0], pool[1 % pool.length], pool[2 % pool.length]],
      slowUntil: 0, burnUntil: 0, sleep: 0, spin: 0, act: 0, hurt: 0, stats: { dmg: 0, hits: 0, triples: 0, cc: 0 }
    };
  }

  B.setup = function (opt) {
    B.me = side("나", opt.myPool, opt.myMain, opt.myFeel || "fire", "김이단", opt.myHp);
    B.ai = side("상대", opt.aiPool, opt.aiMain, opt.aiFeel || "ice", opt.aiName || "원귀 대장", opt.aiHp);
    if (opt.aiOdds) AI_ODDS = opt.aiOdds;
    B.me.foe = B.ai;
    B.ai.foe = B.me;
    B.front = 0.5; // 0 = 내 진영, 1 = 상대 진영
    B.rand = rng(opt.seed || 7);
    if (!opt.aiOdds) AI_ODDS = AI_ODDS_NORMAL;
    B.events = []; // 화면 연출용 (그리기 쪽이 꺼내 씀)
    B.result = null;
    B.endT = 0;
    B.t = 0;
    B.phase = 1;
    B.byHp = false;
  };

  // 릴 멈추기: 판정이 좋을수록 같은 그림이 잘 맞는다
  function rollReels(s, grade) {
    var r = B.rand, p = s.pool;
    function any() { return p[Math.floor(r() * p.length)]; }
    if (grade === "MISS") return null;
    var a = any();
    if (grade === "PERFECT") return r() < 0.25 ? [a, a, a] : [a, a, any()];
    if (grade === "GREAT") return r() < 0.08 ? [a, a, a] : r() < 0.6 ? [a, a, any()] : [a, any(), any()];
    return [a, any(), any()];
  }

  function addUnit(s, id, lv) {
    for (var i = 0; i < s.units.length; i++) {
      if (s.units[i].id === id) {
        s.units[i].lvl = Math.min(MAX_LVL, s.units[i].lvl + lv);
        s.units[i].pop = 0.4;
        return;
      }
    }
    if (s.units.length < MAX_UNITS) s.units.push({ id: id, lvl: Math.min(MAX_LVL, lv), pop: 0.4 });
    else s.units[s.units.length - 1].lvl = Math.min(MAX_LVL, s.units[s.units.length - 1].lvl + 1); // 칸이 꽉 차면 맨 뒤 동료 강화
  }

  function power(s) {
    var p = 6 + (PAPER[s.pool.filter(function (u) { return u === "idan_paper"; }).length] || 0);
    // boost = 정수로 키운 동료 레벨 배율 (battle_growth.js, 내 쪽만)
    s.units.forEach(function (u) { p += UNITS[u.id].atk * u.lvl * ((s.boost && s.boost[u.id]) || 1); });
    return p;
  }

  function knock(s, lv) {
    if (!s.units.length) return;
    var u = s.units[0]; // 맨 앞 동료가 맞음
    u.lvl -= lv;
    u.hurt = 0.35;
    if (u.lvl <= 0) s.units.shift();
  }

  function hitCommander(s, d, by, kind) {
    if (B.result || d <= 0) return;
    s.hp = Math.max(0, s.hp - d);
    s.hurt = 0.35;
    by.stats.dmg += d;
    B.events.push({ type: "dmg", side: s, amount: d, kind: kind });
    if (s.hp <= 0) B.result = s === B.me ? "lose" : "win";
  }

  /**
   * 공격 1번 (획 1개). s = 공격하는 쪽, grade = 판정
   * 온라인이면 서버가 이 함수를 그대로 돌리면 된다
   */
  B.attack = function (s, grade) {
    if (B.result) return;
    var foe = s.foe;
    var el = B.phaseEl(s);
    var fans = Math.min(2, B.fans(s).length); // 메인곡 시너지 (최대 2명까지만 쌓임)
    var reels = rollReels(s, grade);
    s.spin = 0.35;
    if (!reels) {
      // MISS: 릴이 헛돌고, 맨 앞 동료가 밀려남
      s.reels = [null, null, null];
      knock(s, 1);
      B.front += s === B.me ? -0.03 : 0.03;
      B.events.push({ type: "miss", side: s });
      return;
    }
    s.reels = reels;
    var triple = reels[0] === reels[1] && reels[1] === reels[2];
    // 나온 동료마다 +1 (같은 그림이 여러 칸이어도 1번), 3개 다 맞으면 +2
    reels.filter(function (id, i) { return reels.indexOf(id) === i && !UNITS[id].solo; }).forEach(function (id) { addUnit(s, id, triple ? 2 : 1); });
    if (triple) s.stats.triples++;
    if (s.sleep > 0) {
      // 잠든 부대: 이번 공격은 쿨쿨
      s.sleep--;
      B.events.push({ type: "slept", side: s });
      return;
    }
    var slowK = B.t < s.slowUntil ? 0.7 : 1;
    var cc = el === ELEMENTS.ice || el === ELEMENTS.sleep;
    var synergy = 1 + (cc ? 0 : 0.2 * fans); // 공격 속성 + 메인곡 = 공격력 +20%/명
    var dmg = Math.round(power(s) * GRADE[grade] * el.mult * synergy * slowK * (triple ? 1.3 : 1) * (B.modify ? B.modify(s, grade) : 1) * K_DMG); // modify = 기세 · 조합 · 속성 반응 (battle_power.js)
    // 최전선이 상대 진영 깊숙하면 공성 보너스
    if (dmg < 2 && UNITS[s.pool[0]].solo && s !== B.me) dmg = 2; // 1대1 백도사: 부하가 없어도 조금은 아프게
    var depth = s === B.me ? B.front : 1 - B.front;
    if (depth > 0.75) dmg = Math.round(dmg * 1.3);
    s.act = 0.3;
    s.stats.hits++;
    hitCommander(foe, dmg, s, "hit");
    if (grade !== "GOOD") knock(foe, triple ? 2 : 1);
    B.front += (s === B.me ? 1 : -1) * Math.min(0.05, power(s) * 0.0012 * GRADE[grade]);
    // 속성 효과
    // 군중제어 + 메인곡 = 얼음 지속 +1.5초/명, 잠재우기 확률 +12%/명
    if (el === ELEMENTS.ice) { foe.slowUntil = B.t + 3 + 1.5 * fans; s.stats.cc++; }
    if (el === ELEMENTS.burn) foe.burnUntil = B.t + 3 + fans; // 메인곡이면 화상이 더 오래
    if (el === ELEMENTS.sleep && foe.sleep === 0 && B.rand() < 0.22 + 0.12 * fans) { foe.sleep = 1; s.stats.cc++; B.events.push({ type: "sleep", side: foe }); }
    // 미미: 3개 맞으면 대장 회복
    if (triple && UNITS[reels[0]].heal) s.hp = Math.min(s.max || HP, s.hp + UNITS[reels[0]].heal * 5);
    B.events.push({ type: "attack", side: s, el: s.feel, triple: triple, dmg: dmg, fans: fans });
  };

  // 매 프레임: 화상 · 최전선 흐름 · 끝까지 밀면 대장에게 큰 피해
  B.tick = function (t, dt) {
    B.t = t;
    [B.me, B.ai].forEach(function (s) {
      var u = s.usage[B.phase] || (s.usage[B.phase] = {});
      u[s.feel] = (u[s.feel] || 0) + dt;
      ["spin", "act", "hurt"].forEach(function (k) { s[k] = Math.max(0, s[k] - dt); });
      s.units.forEach(function (u) { u.pop = Math.max(0, (u.pop || 0) - dt); u.hurt = Math.max(0, (u.hurt || 0) - dt); });
      if (t < s.burnUntil && !B.result) {
        s.burnAcc = (s.burnAcc || 0) + 0.9 * dt;
        if (s.burnAcc >= 1) { var d = Math.floor(s.burnAcc); s.burnAcc -= d; hitCommander(s, d, s.foe, "burn"); }
      }
    });
    if (B.result) { B.endT += dt; return; }
    var pm = power(B.me) * (t < B.me.slowUntil ? 0.5 : 1);
    var pa = power(B.ai) * (t < B.ai.slowUntil ? 0.5 : 1);
    B.front += (pm - pa) * 0.0001 * dt;
    if (B.front >= 1) { B.front = 0.5; hitCommander(B.ai, 15, B.me, "siege"); B.events.push({ type: "breach", side: B.me }); }
    if (B.front <= 0) { B.front = 0.5; hitCommander(B.me, 15, B.ai, "siege"); B.events.push({ type: "breach", side: B.ai }); }
  };

  // 상대(AI): 내 채보와 같은 박자에 정해진 확률로 판정을 낸다
  B.aiGrade = function () {
    var x = B.rand(), acc = 0;
    for (var i = 0; i < AI_ODDS.length; i++) { acc += AI_ODDS[i][1]; if (x < acc) return AI_ODDS[i][0]; }
    return "GOOD";
  };

  // 3페이즈가 끝났을 때: 남은 체력 → 같으면 최전선
  B.judgeEnd = function () {
    if (B.result) return B.result;
    if (B.me.hp !== B.ai.hp) B.result = B.me.hp > B.ai.hp ? "win" : "lose";
    else B.result = B.front > 0.5 ? "win" : B.front < 0.5 ? "lose" : "draw";
    B.byHp = true;
    return B.result;
  };

  B.power = power;
  B.K_DMG = K_DMG;
  B.hurt = hitCommander; // 필살 · 반격 · 강공격이 대장을 직접 때릴 때 (battle_power.js)
})();
