/**
 * 명상수련 단계 (hunt_level) — 1단~2000단. 정화한 원귀를 차례로 다스린다. 앨범 · 펫은 여기서 안 나옴 (마을에서만)
 * - 저장: localStorage "gangsi_medit_v1" = { best: 깬 가장 높은 단, songs: [첫 곡, 둘째 곡], party: [동료], pt: 남은 명성, nd: 남은 환영내단, more · more2: 1이 안 된 앨범 보너스(100 = 1), up: { 능력치: 올린 수 }, bag · seen · forge: 장비와 무기 강화(hunt_gear.js) }
 * - 재화 둘: 명성(명성 축적) = 무기 · 방어구 강화에만. 처음 깬 단 +5 (10단마다 +10 더) · 다시 깬 단 +3 · 1분 넘게 버티고 지면 +1
 *             환영내단 = 능력치(STATS)에만. 처음 깬 단 +2 (10단마다 +5 더) · 다시 깬 단 +1
 *   원귀의 세기는 "점수를 고루 쓴 사람"(auto)과 그 단에 필요한 장비(hunt_gear.js 의 NEEDS)에 맞춤 → 장비를 모으지 않으면 못 이김
 * - 진화: 정해진 단을 넘을 때마다 원귀의 이름 · 빛 · 버릇이 하나씩 더해짐 (앞의 버릇도 그대로)
 */
(function () {
  var H = window.GangsiHunt, G = window.GangsiSpirits, KEY = "gangsi_medit_v1", MAX = 2000;
  var TIERS = [
    { at: 1, name: "잔념", c: "130,175,255", desc: "흐릿하게 남은 생각" },
    { at: 10, name: "집념", c: "90,235,205", key: "fast", desc: "재빠른 사념체가 섞여 나와요" },
    { at: 30, name: "원념", c: "255,125,190", key: "shoot", desc: "큰 사념체가 원혼탄을 던져요" },
    { at: 60, name: "악몽", c: "190,110,255", key: "split", desc: "큰 사념체를 잡으면 작은 사념체 둘로 갈라져요" },
    { at: 100, name: "업화", c: "255,120,60", key: "twice", desc: "본체가 기술을 이어서 써요" },
    { at: 200, name: "쌍혼", c: "255,205,80", key: "twin", desc: "본체가 둘이 나와요" },
    { at: 400, name: "나찰", c: "130,255,120", key: "call", desc: "본체가 반쯤 지치면 사념체 떼를 불러요" },
    { at: 700, name: "수라", c: "255,70,70", key: "cut", desc: "이단이 맞으면 콤보가 끊겨요" },
    { at: 1000, name: "염라", c: "235,235,255", key: "revive", desc: "본체가 한 번 되살아나요" },
    { at: 1500, name: "무간", c: "165,90,255", key: "haste", desc: "모든 원귀가 더 빨라져요" },
    { at: 2000, name: "해탈", c: "255,240,180", desc: "마지막 수련" }
  ];
  // 능력치: 1점에 per 만큼, max 번까지 (0 = 끝없이). u = 보여 줄 때 붙이는 말
  var STATS = {
    atk: { name: "공격", desc: "모든 피해", per: 1, max: 0, sign: "+", u: "%" },
    hp: { name: "체력", desc: "가장 많은 체력", per: 1, max: 100, sign: "+", u: "" },
    def: { name: "방어", desc: "받는 피해", per: 0.4, max: 100, sign: "-", u: "%" },
    beat: { name: "박자", desc: "PERFECT 의 피해", per: 0.5, max: 100, sign: "+", u: "%" },
    spd: { name: "걸음", desc: "걷는 빠르기", per: 0.5, max: 60, sign: "+", u: "%" },
    crit: { name: "치명타 확률", desc: "", per: 0.5, max: 200, sign: "+", u: "%" },
    cd: { name: "치명타 피해", desc: "", per: 1, max: 200, sign: "+", u: "%" }
  }, CAP = 760, CD = 50, AGAIN = 3; // AGAIN = 다시 깬 단의 명성 · CAP = 공격 말고 나머지를 다 올리는 데 드는 점수 · CD = 치명타의 기본 추가 피해(%)
  function hard(n) { return n < 2 ? 1.7 : n <= 20 ? 3.1 + (n - 2) * 0.06 : n < 400 ? Math.max(2, 3.3 - (n - 20) * 0.015) : Math.max(1.5, 2 - (n - 400) * 0.0008); } // 난이도: 원귀의 체력과 공격에 곱함. 2단부터 바로 어렵고 20단 커트라인에서 가장 조여짐 · 400단부터는 원귀의 버릇이 많아져서 조금씩 낮춤
  // 원귀 체력만 더 올리는 배수 [단, 배]: 커트라인만큼 강화한 사람이 겨우 이기도록 모의로 맞춘 값. 사이는 고르게 이어짐
  var TOUGH = [[1, 1], [2, 1.2], [10, 1.15], [20, 1.25], [60, 1.1], [150, 1.05], [400, 1.6], [1000, 1.7], [2000, 1.5]];
  function tough(n) { for (var i = 1; i < TOUGH.length - 1 && TOUGH[i][0] < n; i++); var a = TOUGH[i - 1], b = TOUGH[i]; return a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0]); }
  function total(n) { return n * 5 + Math.floor(n / 10) * 10; } // n단까지 처음 깨며 받는 점수
  function half(p) { return Math.min(p * 0.5, CAP); }          // 고루 쓴 사람이 공격 말고 나머지에 쓴 점수
  // 필요한 장비를 모으느라 다시 깬 판 수 (모의로 잰 값) [단, 판]
  // 장비와 명성을 모으느라 그렇게 됨
  var FARM = [[1, 0], [2, 4], [10, 14], [20, 41], [60, 85], [150, 205], [400, 260], [1000, 400], [2000, 600]];
  function farm(n) { for (var i = 1; i < FARM.length - 1 && FARM[i][0] < n; i++); var a = FARM[i - 1], b = FARM[i]; return (a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0])); }
  function dan(n) { return n * 2 + Math.floor(n / 10) * 5; } // n단까지 처음 깨며 받는 환영내단
  // 앨범 보너스: 앨범에서 노래를 끝까지 깬 최고 등급마다 명성과 환영내단 +% (곡마다 더함). 1이 안 되는 몫은 more · more2 에 모아 둠
  var SONG = { S: 5, A: 3, B: 2, C: 1 };
  function album() {
    var L = window.GangsiLab, r = {}, o = { sum: 0, list: [] }; if (!L || !L.records) return o;
    L.records.list().forEach(function (x) { r[x.id] = x.bestRank; });
    (L.stage.SONG_ORDER || Object.keys(L.stage.SONGS)).forEach(function (id) { var v = SONG[r[id]] || 0; o.sum += v; o.list.push({ title: L.stage.SONGS[id].title, rank: r[id] || "", add: v, open: !L.rewards || L.rewards.songOpen(id) }); });
    return o;
  }
  function load() {
    var s = null; try { s = JSON.parse(window.localStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!s || !(s.best >= 0)) s = { best: 0 };
    if (!s.up) { s.up = {}; s.pt = total(s.best); } // 점수가 생기기 전에 깬 단의 몫
    else if (!(s.v >= 2)) s.pt = (s.pt || 0) + total(s.best) - (s.best * 2 + Math.floor(s.best / 10) * 5); // 점수가 늘기 전에 깬 단의 모자란 몫 (한 번만)
    if (!(s.v >= 2)) { ["forge", "seen"].forEach(function (k) { var o = {}, i; for (i in s[k] || {}) o[i.split(":").length < 3 ? "weapon:" + i : i] = s[k][i]; s[k] = o; }); s.v = 2; save(s); } // 무기만 강화하던 때의 저장
    if (s.v < 3) { // 재화가 하나(명상점수)이던 때의 저장: 능력치에 쓴 점수는 명성으로 돌려주고, 환영내단은 깬 단과 다시 깬 판만큼 새로 줌
      var us = 0, fo = 0, k; for (k in s.up) us += s.up[k]; for (k in s.forge) fo += s.forge[k];
      s.nd = dan(s.best) + Math.floor(Math.max(0, s.pt + us + fo - total(s.best)) / 3); s.pt += us;
      if (us <= s.nd) s.nd -= us; else s.up = {}; // 올려 둔 능력치는 그대로. 내단으로 다 못 갚으면 처음부터 다시 올리게
      s.v = 3; save(s);
    }
    return s;
  }
  function save(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function tier(n) { var i = TIERS.length - 1; while (TIERS[i].at > n) i--; return i; }

  H.level = {
    MAX: MAX, TIERS: TIERS, load: load, save: save, tier: tier,
    // 다스릴 상대 = 정화한 원귀들이 차례로 (하급으로 동료가 된 원귀도)
    pool: function () {
      function mk(id, lo) { var d = lo ? G.lowById(id) : G.byId(id); return d && { id: d.id, low: lo, name: d.name, color: d.color, skills: d.skills, song: d.song, img: function (p) { return lo ? G.lowImg(id, p) : G.img(id, p); } }; }
      return G.won().map(function (id) { return mk(id, false); }).concat(G.lowWon().map(function (id) { return mk(id, true); })).filter(Boolean);
    },
    low: function (id) { var d = G.lowById(id); return { id: d.id, low: true, name: d.name, color: d.color, skills: d.skills, img: function (p) { return G.lowImg(id, p); } }; },
    mk: function (id) { var d = G.byId(id); return { id: id, name: d.name, color: d.color, skills: d.skills, song: d.song, img: function (p) { return G.img(id, p); } }; },
    STATS: STATS, SONG: SONG, album: album,
    // 능력치 올리기: 남은 점수와 끝까지 남은 만큼만. 돌려주는 값 = 올린 수
    raise: function (id, n) { var s = load(), t = STATS[id], v = s.up[id] || 0; n = Math.min(n, s.nd, t.max ? t.max - v : n); if (n > 0) { s.up[id] = v + n; s.nd -= n; save(s); } return Math.max(0, n); },
    // 올린 수 → 싸움에서 쓰는 값
    //   gear = H.gear.bonus(). 공격 · 방어는 능력치 · 강화(forge) · 장비가 서로 곱해지고 나머지는 더해짐. 치명타 확률은 다 합쳐 100% 까지
    body: function (up, gear) {
      function v(k) { return (up[k] || 0) * STATS[k].per; }
      return { atk: (1 + v("atk") / 100) * (1 + gear.forge.atk / 100) * (1 + gear.atk / 100), hp: v("hp") + gear.hp + gear.forge.hp, hurt: (1 - v("def") / 100) * (1 - gear.def / 100) / (1 + gear.forge.def / 100), beat: 1 + v("beat") / 100, spd: 1 + (v("spd") + gear.spd) / 100,
        crit: Math.min(1, (v("crit") + gear.crit) / 100), cd: (CD + v("cd") + gear.cd) / 100 };
    },
    // 커트라인에 선 사람: 필요한 장비를 다 모으고, 커트라인만큼 강화하고, 환영내단을 능력치에 고루 다 씀 (m = 강화와 능력치를 그 몇 배만 한 사람)
    ready: function (n, m) { var a = H.level.auto(n, m), e = H.gear.auto(n); e.forge = a.forge; return H.level.body(a, e); },
    auto: function (n, m) {
      if (m === undefined) m = 1; var f = H.gear.forgeAuto(n, m), p = (dan(n - 1) + farm(n)) * m, o = half(p), a = { atk: p - o, forge: f.forge }, k;
      for (k in STATS) if (STATS[k].max) a[k] = o * STATS[k].max / CAP; return a;
    },
    stage: function (n) {
      // d = 0→1 로 차츰 (250단쯤 63%) · e = 처음 60단 동안 동료가 자라는 만큼 · syn = 동료 시너지를 갖춘 만큼 · m = 그 단의 장비를 다 모은 사람 → hp 는 그 사람의 공격과 치명타를, hurt 는 체력과 방어를 따라감
      var g = n - 1, d = 1 - Math.exp(-g / 250), e = Math.min(1, g / 60), m = H.level.ready(n), hd = hard(n), syn = 1 + 0.3 * Math.min(1, g / 30), hp = hd * tough(n) * syn * m.atk * (1 + m.crit * m.cd) * (1 + 0.8 * e), tr = {}, i;
      for (i = tier(n); i > 0; i--) if (TIERS[i].key) tr[TIERS[i].key] = true;
      return {
        n: n, tier: tier(n), tr: tr, c: TIERS[tier(n)].c,
        kill: [Math.round(76 + 64 * d), Math.round(42 + 44 * d)], // 1 · 2페이즈에서 잡아야 하는 수
        hp: hp * (1 + 1.3 * d), boss: 3300 * hp * (1 + 1.2 * d),
        rate: 2.8 + 2 * d, max: Math.round(34 + 24 * d), hurt: hd * (0.6 + 0.75 * d) * Math.pow((1 + m.hp / 100) / m.hurt, 0.98), fast: (1 + 0.35 * d) * (tr.haste ? 1.15 : 1), shots: Math.round(8 + 10 * d), cd: 2.8 - 1.2 * d
      };
    },
    // 깼을 때: 처음 깬 단이면 명성 + 환영내단 + 정수 + 경험치, 다시 깬 단이면 명성 3 + 환영내단 1 + 경험치 조금
    clear: function (n) {
      var s = load(), fresh = n > s.best, out = [], xp = fresh ? 30 : 10, HR = window.GangsiHero, hg, pt = fresh ? total(n) - total(s.best) : AGAIN, nd = fresh ? dan(n) - dan(s.best) : 1, al = album().sum, ex, en;
      s.more = (s.more || 0) + pt * al; ex = Math.floor(s.more / 100); s.more -= ex * 100;
      s.more2 = (s.more2 || 0) + nd * al; en = Math.floor(s.more2 / 100); s.more2 -= en * 100;
      s.pt += pt + ex; s.nd += nd + en; if (fresh) s.best = n; save(s);
      out.push(["gold", "명성 +" + pt], ["gold", "환영내단 +" + nd]); if (ex || en) out.push(["gold", "앨범 보너스" + (ex ? " 명성 +" + ex : "") + (en ? " 환영내단 +" + en : "")]);
      if (fresh) {
        var boss = n % 10 === 0 ? 1 : 0;
        window.GangsiGrowth.give(1, boss);
        out.push(["gold", n + "단 통과!"], ["", "하급 정수 +1" + (boss ? " · 대장 정수 +1" : "")]);
        if (n < MAX && tier(n + 1) > tier(n)) out.push(["gold", "원귀 진화: " + TIERS[tier(n + 1)].name]);
      }
      hg = HR.gain(xp); out.push([hg.up ? "gold" : "", "이단 " + (hg.up ? "레벨업! " : "") + "Lv." + hg.lv + " (+" + xp + ")"]);
      if (hg.paper) out.push(["gold", "새 부적 종이: " + HR.PAPERS[hg.paper].name + "!"]);
      return out;
    },
    // 졌을 때: 1분 이상 버텼으면 명성 1 (일부러 바로 지는 것이 이득이 되지 않게)
    lose: function (sec) { if (sec < 60) return []; var s = load(); s.pt++; save(s); return [["gold", "명성 +1"], ["", "져도 1분 넘게 버티면 +1"]]; },
    // 쓴 재화 { nd: 능력치에 쓴 환영내단, pt: 강화에 쓴 명성 } · 모두 돌려받기 (what = "nd" 능력치 | "pt" 강화)
    spent: function (s) { var o = { nd: 0, pt: 0 }, k; for (k in s.up) o.nd += s.up[k]; for (k in s.forge || {}) o.pt += s.forge[k] * H.gear.price(+k.split(":")[1]); return o; },
    reset: function (what) { var s = load(), n = H.level.spent(s)[what], k; if (what === "nd") s.up = {}; else { s.seen = s.seen || {}; for (k in s.forge || {}) s.seen[k] = 1; s.forge = {}; } s[what] += n; save(s); return n; },
    // 그 단에 필요한 동료 [마리, 평균 레벨]
    pets: function (n) { return n < 2 ? [0, 1] : n < 5 ? [2, 1] : n < 20 ? [3, 1] : n < 60 ? [4, 3] : n < 200 ? [4, 6] : [4, 10]; }
  };
})();
