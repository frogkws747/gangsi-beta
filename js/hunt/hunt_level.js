/**
 * 명상수련 단계 (hunt_level) — 1단~2000단. 정화한 원귀를 차례로 다스린다. 앨범 · 펫은 여기서 안 나옴 (마을에서만)
 * - 저장: localStorage "gangsi_medit_v1" = { best: 깬 가장 높은 단, songs: [첫 곡, 둘째 곡], party: [동료] }
 * - 내공: 깬 단마다 공격 +0.8% (원귀도 단마다 단단해짐)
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
  function load() { try { var s = JSON.parse(window.localStorage.getItem(KEY) || "null"); if (s && s.best >= 0) return s; } catch (e) {} return { best: 0 }; }
  function save(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function tier(n) { var i = TIERS.length - 1; while (TIERS[i].at > n) i--; return i; }

  H.level = {
    MAX: MAX, TIERS: TIERS, load: load, save: save, tier: tier,
    // 다스릴 상대 = 정화한 원귀들이 차례로 (하급으로 동료가 된 원귀도)
    pool: function () {
      function mk(id, lo) { var d = lo ? G.lowById(id) : G.byId(id); return d && { id: d.id, low: lo, name: d.name, color: d.color, skills: d.skills, song: d.song, img: function (p) { return lo ? G.lowImg(id, p) : G.img(id, p); } }; }
      return G.won().map(function (id) { return mk(id, false); }).concat(G.lowWon().map(function (id) { return mk(id, true); })).filter(Boolean);
    },
    mk: function (id) { var d = G.byId(id); return { id: id, name: d.name, color: d.color, skills: d.skills, song: d.song, img: function (p) { return G.img(id, p); } }; },
    power: function (best) { return 1 + best * 0.008; },
    stage: function (n) {
      // d = 0→1 로 차츰 (250단쯤 63%) · e = 처음 60단 동안 동료가 자라는 만큼 · hp = 내공을 따라감
      var g = n - 1, d = 1 - Math.exp(-g / 250), e = Math.min(1, g / 60), hp = (1 + g * 0.008) * (1 + 0.8 * e), tr = {}, i;
      for (i = tier(n); i > 0; i--) if (TIERS[i].key) tr[TIERS[i].key] = true;
      return {
        n: n, tier: tier(n), tr: tr, c: TIERS[tier(n)].c,
        kill: [Math.round(76 + 64 * d), Math.round(42 + 44 * d)], // 1 · 2페이즈에서 잡아야 하는 수
        hp: hp * (1 + 1.3 * d), boss: 3300 * hp * (1 + 1.2 * d),
        rate: 2.8 + 2 * d, max: Math.round(34 + 24 * d), hurt: 0.6 + 0.75 * d, fast: (1 + 0.35 * d) * (tr.haste ? 1.15 : 1), shots: Math.round(8 + 10 * d), cd: 2.8 - 1.2 * d
      };
    },
    // 깼을 때: 처음 깬 단이면 정수 + 경험치 + 내공, 다시 깬 단이면 경험치만 조금
    clear: function (n) {
      var s = load(), fresh = n > s.best, out = [], xp = fresh ? 30 : 10, HR = window.GangsiHero, hg;
      if (fresh) {
        s.best = n; save(s); var boss = n % 10 === 0 ? 1 : 0;
        window.GangsiGrowth.give(1, boss);
        out.push(["gold", n + "단 통과!"], ["", "하급 정수 +1" + (boss ? " · 대장 정수 +1" : "")], ["", "내공: 공격 +" + (n * 0.8).toFixed(1) + "%"]);
        if (n < MAX && tier(n + 1) > tier(n)) out.push(["gold", "원귀 진화: " + TIERS[tier(n + 1)].name]);
      }
      hg = HR.gain(xp); out.push([hg.up ? "gold" : "", "이단 " + (hg.up ? "레벨업! " : "") + "Lv." + hg.lv + " (+" + xp + ")"]);
      if (hg.paper) out.push(["gold", "새 부적 종이: " + HR.PAPERS[hg.paper].name + "!"]);
      return out;
    }
  };
})();
