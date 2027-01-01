/**
 * 새 명상수련 (hunt_trial) — 한 판 10분: 8분 동안 키우고 → 차원문 → 보스방. 원귀 24명 × 이지 · 노멀 · 하드 · 익스트림 가운데 지금은 이지 1~3판만. 테스트 서버에서만 보임
 * - 잡은 수가 아니라 시간으로 흐름: 1분 큰 사념체 · 2 · 4 · 7분 떼거지(둘러싸기 · 한쪽 벽 · 양쪽 집게) · 3분 중간 대장 하나 · 6분 둘 · 8분 차원문
 * - 시험판이라 장비 · 능력치 · 동료 레벨을 쓰지 않고 그 판에 맞는 힘(H.level.ready)으로 싸움 → 누가 해도 같은 조건
 * - 이어 하기: 1분마다 저장 ("gangsi_trial_run"). 창이 닫혀도 그때부터. 지거나 이기거나 새로 시작하면 사라짐
 * - 기록: "gangsi_medit_v1" 의 trial = { best: 깬 가장 높은 판, n: 고른 판, on: 새 수련을 보는 중인가, kills: { 원귀: 다스린 수 }, clear: { 원귀: 깬 수 } }
 */
(function () {
  var H = window.GangsiHunt, V = H.level, G = window.GangsiSpirits, KEY = "gangsi_trial_run", W = null, DOOR = 480, BOSS = 120;
  // [원귀, 하급인가, 보스방 이름, 세기를 빌려 올 옛 단, 적 체력 배, 적 공격 배, 보스 체력 배, 보스 공격 배]
  var LIST = [
    ["heukgwi", true, "공사장 구덩이", 1, 4.5, 0.86, 8.5, 1],
    ["gaksital", false, "분장실", 2, 2.4, 0.52, 4.5, 1],
    ["garodeung", true, "밤거리 가로등", 3, 2.4, 0.52, 4.3, 1.05]
  ];
  // 분마다 [1분에 나오는 수, 화면에 가장 많이, 큰 사념체가 나올 몫, 체력 배, 공격 배]. 사이는 고르게 이어짐. 체력은 스킬이 세지는 것보다 천천히 (갈수록 더 많이 쓸어버리게), 8분 뒤로는 그대로
  var MIN = [[130, 30, 0, 1, 0.7], [190, 38, 0.06, 1.25, 0.74], [250, 46, 0.1, 1.55, 0.78], [310, 52, 0.13, 1.9, 0.82], [370, 58, 0.16, 2.3, 0.88], [430, 62, 0.19, 2.7, 0.96], [480, 66, 0.22, 3, 1.06], [520, 68, 0.24, 3.2, 1.18], [520, 68, 0.24, 3.2, 1.24]];
  var RUSH = [[120, 0], [240, 1], [420, 2]], MID = [[180, 1, 1.5], [360, 2, 2.2]]; // 떼거지 [초, 모양] · 중간 대장 [초, 몇, 봉인 대장보다 몇 배 질긴가]
  var mid = 0, saved = 0;
  function row(t) { var m = Math.min(MIN.length - 1, t / 60), i = Math.min(MIN.length - 2, Math.floor(m)), u = m - i; return MIN[i].map(function (v, k) { return v + (MIN[i + 1][k] - v) * u; }); }
  function data(s) { return s.trial || (s.trial = { best: 0, n: 1, on: 1, kills: {}, clear: {} }); }
  function base(n) { return [28 + n, 120 + 4 * n]; } // 다시 깬 판의 [명성, 환영내단]. 처음 깨면 2배

  function pay(s, pt, nd) { // 앨범 보너스까지 더해서 줌. 돌려주는 값 = [명성, 내단]
    var al = 1 + V.album().sum / 100, a, b; s.more = (s.more || 0) + pt * al * 100; a = Math.floor(s.more / 100 + 1e-6); s.more -= a * 100; s.more2 = (s.more2 || 0) + nd * al * 100; b = Math.floor(s.more2 / 100 + 1e-6); s.more2 -= b * 100; s.pt += a; s.nd += b; return [a, b];
  }
  function hero(xp, out) { var h = window.GangsiHero.gain(xp); out.push([h.up ? "gold" : "", "이단 " + (h.up ? "레벨업! " : "") + "Lv." + h.lv + " (+" + xp + ")"]); if (h.paper) out.push(["gold", "새 부적 종이: " + window.GangsiHero.PAPERS[h.paper].name + "!"]); }

  function snap() { // 지금까지 키운 것만 (적 · 부적은 안 남김)
    if (H.test2.on) return;
    var o = { n: W.st.trial, party: W.cfg.party.map(function (p) { return p.id; }), w: {} };
    ["t", "hp", "max", "full", "lv", "xp", "due", "kills", "best", "n", "dmg", "up", "art", "mod", "evo", "evos", "reacts", "shrines", "rushes"].forEach(function (k) { o.w[k] = W[k]; }); o.mid = mid;
    try { window.localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }
  function left() { var o = null; try { o = JSON.parse(window.localStorage.getItem(KEY) || "null"); } catch (e) {} return o && o.w && o.w.t >= 60 && LIST[o.n - 1] ? o : null; }

  function step() {
    var t = W.t, i; if (W.phase === 1 && t >= 60 || W.phase === 2 && t >= DOOR) { H.world.next(); if (W.phase === 3) { saved = 8; snap(); } }
    if (W.phase < 3 && Math.floor(t / 60) > saved) { saved = Math.floor(t / 60); snap(); } // 중간 대장보다 먼저 저장 → 이어 하면 그 대장부터
    if (W.phase < 3 && mid < MID.length && t >= MID[mid][0]) {
      for (i = 0; i < MID[mid][1]; i++) H.seal.call(MID[mid][2]); mid++;
      if (H.banner) H.banner(MID[mid - 1][1] > 1 ? "중간 대장 둘이 나타났다!" : "중간 대장이 나타났다!", "#ff6a5a");
    }
  }

  H.trial = {
    ON: !!window.GANGSI_TEST, MAX: LIST.length, DOOR: DOOR, LIST: LIST, MIN: MIN, RUSH: RUSH, MID: MID, now: row, step: step, left: left, data: data, base: base,
    name: function (n) { return "이지 " + n + "판"; }, done: function (n) { return !!data(V.load()).clear[LIST[n - 1][0]]; }, room: function (n) { return LIST[n - 1][2]; },
    foe: function (n) { var l = LIST[n - 1]; return l[1] ? V.low(l[0]) : V.mk(l[0]); },
    me: function (n) { return V.ready(LIST[n - 1][3]); },
    stage: function (n) {
      var l = LIST[n - 1], s = V.stage(l[3]);
      return Object.assign(s, { trial: n, name: "이지 " + n + "판", kill: [Infinity, Infinity], hp: s.hp * l[4], hurt: s.hurt * l[5], boss: s.boss * l[6], sting: l[7], max: 68, drop: { small: 0.0065, big: 0.045 }, need: function (lv) { return lv < 5 ? 2 + lv * 6 : Math.round(24 + lv * 1.5); } });
    },
    reset: function (w) { W = w; mid = saved = 0; if (w.st.trial) { w.rushAt = RUSH[0][0]; } },
    // 이어 하기: 저장해 둔 것을 새 판에 덮어씀
    resume: function (o) { for (var k in o.w) W[k] = o.w[k]; mid = o.mid || 0; saved = Math.floor(W.t / 60); W.rushes = RUSH.filter(function (q) { return q[0] < W.t - 1; }).length; W.rushAt = H.trial.rush(W.rushes); W.phase = W.t >= 60 ? 2 : 1; W.safe = 2; },
    drop: function () { try { window.localStorage.removeItem(KEY); } catch (e) {} },
    rush: function (n) { return RUSH[n] ? RUSH[n][0] : Math.max(W.t, DOOR) + 60; }, // n번째 떼거지가 오는 때. 차원문이 열린 뒤에도 안 들어가면 1분마다
    kind: function (n) { return RUSH[n] ? RUSH[n][1] : n % 3; },
    // 얼마나 갔나 (0~95%): 8분이 60%, 보스 체력이 40%
    progress: function (w) { var b = 0; if (w.room && w.bosses.length) { w.bosses.forEach(function (o) { b += 1 - Math.max(0, o.dead ? 0 : o.hp) / o.max; }); b /= w.bosses.length; } return Math.max(0, Math.min(95, Math.round(60 * Math.min(1, w.t / DOOR) + 40 * b))); },
    clear: function (n, w) {
      var s = V.load(), d = data(s), id = LIST[n - 1][0], fresh = !H.trial.done(n), k = fresh ? 2 : 1, b = base(n), got = pay(s, b[0] * k, b[1] * k), out = [["gold", "명성 +" + V.num(got[0])], ["gold", "환영내단 +" + V.num(got[1])]];
      if (fresh) { d.best = Math.max(d.best, n); window.GangsiGrowth.give(1, 0); out.push(["gold", "이지 " + n + "판 처음 통과!"], ["", "하급 정수 +1"]); } d.clear[id] = (d.clear[id] || 0) + 1; d.kills[id] = (d.kills[id] || 0) + w.kills; V.save(s); hero(fresh ? 60 : 30, out); return out;
    },
    lose: function (n, p, w) { var s = V.load(), d = data(s), id = LIST[n - 1][0], b = base(n), got = pay(s, b[0] * p / 100, b[1] * p / 100), out = [["gold", "진행 " + p + "% → 보상 " + p + "%"], ["", "명성 +" + V.num(got[0])], ["", "환영내단 +" + V.num(got[1])]]; d.kills[id] = (d.kills[id] || 0) + w.kills; V.save(s); if (p >= 10) hero(Math.round(p * 0.3), out); return out; }
  };
})();
