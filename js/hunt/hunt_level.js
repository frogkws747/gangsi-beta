/**
 * 명상수련 단계 (hunt_level) — 1단~2000단. 정화한 원귀를 차례로 다스린다. 앨범 · 펫은 여기서 안 나옴 (마을에서만)
 * - 저장: localStorage "gangsi_medit_v1" = { best: 깬 가장 높은 단, songs: [첫 곡, 둘째 곡], party: [동료], pt: 남은 명성, nd: 남은 환영내단, more · more2: 1이 안 된 몫(100 = 1), hold: 그 판에 주워 아직 정산 안 한 장비, up: { 능력치: 올린 수 }, bag · seen · forge: 장비와 무기 강화(hunt_gear.js) }
 * - 재화 둘: 명성(명성 축적) = 무기 · 방어구 강화에만 · 환영내단 = 능력치(STATS)에만 (능력치 하나 = 내단 100)
 *   다시 깬 판: 명성 19 + 단, 환영내단 99 + 단 → 단마다 하나씩 오름. 처음 깨면 그 2배, 10단마다 5배. 지면 다시 깬 판의 몇 % (progress)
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
    { at: 400, name: "나찰", c: "130,255,120", key: "rage", desc: "본체가 반쯤 지치면 분노해서 기술이 빨라져요" },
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
  }, CAP = 760, CD = 50, DAN = 100, LONG = 120; // DAN = 능력치 하나에 드는 환영내단 · CAP = 공격 말고 나머지를 다 올리는 데 드는 점수 · CD = 치명타의 기본 추가 피해(%)
  function hard(n) { return n < 2 ? 1.7 : n <= 20 ? 3.1 + (n - 2) * 0.06 : n < 400 ? Math.max(2, 3.3 - (n - 20) * 0.015) : Math.max(1.5, 2 - (n - 400) * 0.0008); } // 난이도: 원귀의 체력과 공격에 곱함. 2단부터 바로 어렵고 20단 커트라인에서 가장 조여짐 · 21단부터는 아래 WALL 이 덧붙음
  // 원귀 체력만 더 올리는 배수 [단, 배]: 커트라인만큼 강화한 사람이 겨우 이기도록 모의로 맞춘 값. 사이는 고르게 이어짐
  var TOUGH = [[1, 1], [2, 1.12], [10, 1.03], [20, 1.02], [60, 1.1], [150, 1.05], [400, 1.4], [1000, 1.5], [2000, 1.5]];
  function tough(n) { for (var i = 1; i < TOUGH.length - 1 && TOUGH[i][0] < n; i++); var a = TOUGH[i - 1], b = TOUGH[i]; return a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0]); }
  // 21단부터 덧붙이는 난이도 [단, 체력 배, 공격 배] (20단까지는 1배). 처음부터 키운 사람으로 돌려 맞춘 값: 60 · 150 · 400단이 벽, 그 사이는 가끔 파밍이 필요할 만큼. 앞 단보다 약해지는 단이 없어야 함
  var WALL = [[20, 1, 1], [21, 1.12, 1.25], [30, 1.12, 1.3], [45, 1.12, 1.32], [59, 1.15, 1.35], [60, 1.3, 1.5], [61, 1.15, 1.46], [80, 1.25, 1.55], [110, 1.3, 1.6], [149, 1.35, 1.6], [150, 1.6, 1.8], [151, 1.4, 1.75], [165, 1.4, 1.65], [300, 1.4, 1.6], [399, 1.25, 1.45], [400, 1.3, 1.45], [401, 1.18, 1.42], [418, 1.18, 1.42], [560, 1.18, 1.36], [1000, 1.2, 1.35], [2000, 1.2, 1.35]];
  function held(n) { return n < 2 ? 1.1 : 1.2 + 0.1 * Math.max(0, Math.min(1, (n - 150) / 250)); } // 꾹 누르기와 주인 강시 레벨만큼 세진 만큼 원귀 체력을 더함 (전과 같은 난이도가 되게 모의로 맞춘 값)
  function wall(n, c) { for (var i = 1; i < WALL.length - 1 && WALL[i][0] < n; i++); var a = WALL[i - 1], b = WALL[i]; return a[c] + (b[c] - a[c]) * Math.max(0, n - a[0]) / (b[0] - a[0]); }
  function base(n) { return [19 + n, 99 + n]; }                                 // 다시 깬 판의 [명성, 환영내단]
  function first(n) { var m = n % 10 ? 2 : 5, b = base(n); return [b[0] * m, b[1] * m]; } // 처음 깬 판
  function sum(n, a) { var m = Math.floor(n / 10); return 2 * (a * n + n * (n + 1) / 2) + 3 * (a * m + 5 * m * (m + 1)); } // n단까지 처음 깨며 받는 것 (a = 19 명성 · 99 내단)
  function t5(n) { return n * 5 + Math.floor(n / 10) * 10; } // 예전 저장을 옮길 때만 씀 (단위가 작던 때의 명성 · 내단)
  function d2(n) { return n * 2 + Math.floor(n / 10) * 5; }
  function half(p) { return Math.min(p * 0.5, CAP); }          // 고루 쓴 사람이 공격 말고 나머지에 쓴 점수
  // 필요한 장비를 모으느라 다시 깬 판 수 (모의로 잰 값) [단, 판]
  // 장비와 명성을 모으느라 그렇게 됨
  var FARM = [[1, 0], [2, 4], [10, 14], [20, 41], [60, 85], [150, 205], [400, 260], [1000, 400], [2000, 600]];
  function farm(n) { // 그 판들에서 받은 환영내단
    var o = 0; for (var i = 1; i < FARM.length && FARM[i - 1][0] < n; i++) { var a = FARM[i - 1], b = FARM[i], e = Math.min(n, b[0]); o += (b[1] - a[1]) * (e - a[0]) / (b[0] - a[0]) * base((a[0] + e) / 2)[1]; }
    return o;
  }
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
    if (!s.up) { s.up = {}; s.pt = t5(s.best); } // 점수가 생기기 전에 깬 단의 몫
    else if (!(s.v >= 2)) s.pt = (s.pt || 0) + t5(s.best) - (s.best * 2 + Math.floor(s.best / 10) * 5); // 점수가 늘기 전에 깬 단의 모자란 몫 (한 번만)
    if (!(s.v >= 2)) { ["forge", "seen"].forEach(function (k) { var o = {}, i; for (i in s[k] || {}) o[i.split(":").length < 3 ? "weapon:" + i : i] = s[k][i]; s[k] = o; }); s.v = 2; save(s); } // 무기만 강화하던 때의 저장
    if (s.v < 3) { // 재화가 하나(명상점수)이던 때의 저장: 능력치에 쓴 점수는 명성으로 돌려주고, 환영내단은 깬 단과 다시 깬 판만큼 새로 줌
      var us = 0, fo = 0, k; for (k in s.up) us += s.up[k]; for (k in s.forge) fo += s.forge[k];
      s.nd = d2(s.best) + Math.floor(Math.max(0, s.pt + us + fo - t5(s.best)) / 3); s.pt += us;
      if (us <= s.nd) s.nd -= us; else s.up = {}; // 올려 둔 능력치는 그대로. 내단으로 다 못 갚으면 처음부터 다시 올리게
      s.v = 3; save(s);
    }
    if (s.v < 4) { // 단마다 보상이 오르기 전의 저장: 단위를 키우고 (명성 10배 · 내단 100배), 이미 깬 단의 모자란 몫을 채움
      s.pt = s.pt * 10 + Math.max(0, sum(s.best, 19) - t5(s.best) * 10); s.nd = s.nd * 100 + Math.max(0, sum(s.best, 99) - d2(s.best) * 100); s.more = s.more2 = 0; s.v = 4; save(s);
    }
    return s;
  }
  function num(n) { n = Math.floor(n + 1e-6); return n < 10000 ? String(n) : Math.floor(n / 1000) / 10 + "만"; } // 12345 → 1.2만
  function save(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function tier(n) { var i = TIERS.length - 1; while (TIERS[i].at > n) i--; return i; }

  H.level = {
    num: num, MAX: MAX, TIERS: TIERS, load: load, save: save, tier: tier,
    // 다스릴 상대 = 정화한 원귀들이 차례로 (하급으로 동료가 된 원귀도)
    pool: function () {
      function mk(id, lo) { var d = lo ? G.lowById(id) : G.byId(id); return d && { id: d.id, low: lo, name: d.name, color: d.color, skills: d.skills, song: d.song, img: function (p) { return lo ? G.lowImg(id, p) : G.img(id, p); } }; }
      return G.won().map(function (id) { return mk(id, false); }).concat(G.lowWon().map(function (id) { return mk(id, true); })).filter(Boolean);
    },
    low: function (id) { var d = G.lowById(id); return { id: d.id, low: true, name: d.name, color: d.color, skills: d.skills, img: function (p) { return G.lowImg(id, p); } }; },
    mk: function (id) { var d = G.byId(id); return { id: id, name: d.name, color: d.color, skills: d.skills, song: d.song, img: function (p) { return G.img(id, p); } }; },
    DAN: DAN, base: base, first: first, STATS: STATS, SONG: SONG, album: album,
    // 능력치 올리기: 남은 점수와 끝까지 남은 만큼만. 돌려주는 값 = 올린 수
    raise: function (id, n) { var s = load(), t = STATS[id], v = s.up[id] || 0; n = Math.min(n, Math.floor(s.nd / DAN), t.max ? t.max - v : n); if (n > 0) { s.up[id] = v + n; s.nd -= n * DAN; save(s); } return Math.max(0, n); },
    // 고루 올리기: 남은 환영내단을 다 씀. 공격에 절반, 나머지 능력치에 절반을 고루 (단마다의 난이도를 맞춘 "고루 쓴 사람"과 같은 비율). 돌려주는 값 = { 능력치: 올린 수 }
    even: function () {
      var s = load(), T = 0, k, b, bd, d, add = {}, left = Math.floor(s.nd / DAN), oth; for (k in STATS) T += s.up[k] || 0;
      while (left-- > 0) {
        T++; oth = half(T); b = "atk"; bd = -1e9;
        for (k in STATS) { if (STATS[k].max && (s.up[k] || 0) >= STATS[k].max) continue; d = (STATS[k].max ? oth * STATS[k].max / CAP : T - oth) - (s.up[k] || 0); if (d > bd) { bd = d; b = k; } }
        s.up[b] = (s.up[b] || 0) + 1; add[b] = (add[b] || 0) + 1; s.nd -= DAN;
      }
      save(s); return add;
    },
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
      if (m === undefined) m = 1; var f = H.gear.forgeAuto(n, m), p = (sum(n - 1, 99) + farm(n)) / DAN * m, o = half(p), a = { atk: p - o, forge: f.forge }, k;
      for (k in STATS) if (STATS[k].max) a[k] = o * STATS[k].max / CAP; return a;
    },
    stage: function (n) {
      // d = 0→1 로 차츰 (250단쯤 63%) · e = 처음 60단 동안 동료가 자라는 만큼 · syn = 동료 시너지를 갖춘 만큼 · m = 그 단의 장비를 다 모은 사람 → hp 는 그 사람의 공격과 치명타를, hurt 는 체력과 방어를 따라감
      var g = n - 1, d = 1 - Math.exp(-g / 250), e = Math.min(1, g / 60), m = H.level.ready(n), hd = hard(n), syn = 1 + 0.3 * Math.min(1, g / 30), HD = H.rules.HORDE, X2 = H.rules.LONGER, hp = hd * held(n) * tough(n) * wall(n, 1) * syn * m.atk * (1 + m.crit * m.cd) * (1 + 0.8 * e), tr = {}, i;
      for (i = tier(n); i > 0; i--) if (TIERS[i].key) tr[TIERS[i].key] = true;
      return {
        n: n, tier: tier(n), tr: tr, c: TIERS[tier(n)].c,
        kill: [Math.round((76 + 64 * d) * HD * X2), Math.round((42 + 44 * d) * HD * 0.9 * X2)], // 1 · 2페이즈에서 잡아야 하는 수
        hp: hp * (1 + 1.3 * d), boss: 3150 * hp * (1 + 1.2 * d),
        rush: Math.round(56 + 20 * d), rate: (2.8 + 2 * d) * HD, max: Math.round(68 + 24 * d), hurt: hd * wall(n, 2) * (0.6 + 0.75 * d) * Math.pow((1 + m.hp / 100) / m.hurt, 0.98), fast: (1 + 0.35 * d) * (tr.haste ? 1.15 : 1), shots: Math.round(8 + 10 * d), cd: 2.8 - 1.2 * d
      };
    },
    // 깼을 때: 처음 깬 단이면 명성 + 환영내단 + 정수 + 경험치, 다시 깬 단이면 명성 + 환영내단 + 경험치 조금
    clear: function (n) {
      var s = load(), fresh = n > s.best, out = [], xp = fresh ? 30 : 10, HR = window.GangsiHero, hg, w = fresh ? [sum(n, 19) - sum(s.best, 19), sum(n, 99) - sum(s.best, 99)] : base(n), pt = w[0], nd = w[1], al = album().sum, ex, en;
      s.more = (s.more || 0) + pt * al; ex = Math.floor(s.more / 100); s.more -= ex * 100;
      s.more2 = (s.more2 || 0) + nd * al; en = Math.floor(s.more2 / 100); s.more2 -= en * 100;
      s.pt += pt + ex; s.nd += nd + en; if (fresh) s.best = n; save(s);
      out.push(["gold", "명성 +" + num(pt)], ["gold", "환영내단 +" + num(nd)]); if (ex || en) out.push(["gold", "앨범 보너스" + (ex ? " 명성 +" + num(ex) : "") + (en ? " 환영내단 +" + num(en) : "")]);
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
    // 진 판이 어디까지 갔나 (0~95%): 절반은 잡은 수 (1 · 2페이즈에서 잡을 수 60% + 본체 체력 40%), 절반은 버틴 시간 (LONG 초가 가득)
    progress: function (W) {
      var k = W.st.kill, c = W.phase > 2 ? k[0] + k[1] : W.phase > 1 ? k[0] + k[1] - W.left : k[0] - W.left, b = 0;
      if (W.phase > 2 && W.bosses.length) { W.bosses.forEach(function (o) { b += 1 - Math.max(0, o.dead ? 0 : o.hp) / o.max; }); b /= W.bosses.length; }
      return Math.max(0, Math.min(95, Math.round(50 * (0.6 * c / (k[0] + k[1]) + 0.4 * b) + 50 * Math.min(1, W.t / LONG))));
    },
    // 졌을 때: "다시 깬 판" 보상의 p% (처음 깨는 보상을 기준으로 하면 일부러 지는 쪽이 이득). 소수는 more · more2 에 모아 둠
    lose: function (n, p) {
      var s = load(), al = 1 + album().sum / 100, w = base(n), a = w[0] * p * al, b = w[1] * p * al, xp = Math.round(p / 10), out = [["gold", "진행 " + p + "% → 보상 " + p + "%"]], hg, x;
      if (!p) return out;
      s.more = (s.more || 0) + a; x = Math.floor(s.more / 100); s.pt += x; s.more -= x * 100; s.more2 = (s.more2 || 0) + b; x = Math.floor(s.more2 / 100); s.nd += x; s.more2 -= x * 100; save(s);
      out.push(["", "명성 +" + num(a / 100)], ["", "환영내단 +" + num(b / 100)]);
      if (xp) { hg = window.GangsiHero.gain(xp); out.push([hg.up ? "gold" : "", "이단 " + (hg.up ? "레벨업! " : "") + "Lv." + hg.lv + " (+" + xp + ")"]); }
      return out;
    },
    // 쓴 재화 { nd: 능력치에 쓴 환영내단, pt: 강화에 쓴 명성 } · 모두 돌려받기 (what = "nd" 능력치 | "pt" 강화)
    spent: function (s) { var o = { nd: 0, pt: 0 }, k; for (k in s.up) o.nd += s.up[k] * DAN; for (k in s.forge || {}) o.pt += H.gear.paid(+k.split(":")[1], s.forge[k]); return o; },
    reset: function (what) { var s = load(), n = H.level.spent(s)[what], k; if (what === "nd") s.up = {}; else { s.seen = s.seen || {}; for (k in s.forge || {}) s.seen[k] = 1; s.forge = {}; } s[what] += n; save(s); return n; },
    // 그 단에 필요한 동료 [마리, 평균 레벨]
    pets: function (n) { return n < 2 ? [0, 1] : n < 5 ? [2, 1] : n < 20 ? [3, 1] : n < 60 ? [4, 3] : n < 200 ? [4, 6] : [4, 10]; }
  };
})();
