/**
 * 레벨과 정수 (pet_growth) — 마을 · 리듬게임 · 배틀이 같이 쓰는 한 벌
 * - 정수: 배틀에서 이기면 얻음 (하급 정수 · 대장 정수). Lv → Lv+1 비용: 하급 Lv×2, Lv3 부터 대장 Lv-2 개도. 최대 Lv10
 * - 배틀 효과: 공격력 +12%/레벨 (battle_growth.js)
 * - 리듬 효과 (마을에서 따라오는 펫만, 최대 3마리 합침):
 *     그림을 그리는 동안 박자마다 일반 구슬이 더 뜸: 2업(Lv3 · 5 · 7 · 9)마다 1개씩, 한 박자 최대 8개 (disc_game.js spawnExtra)
 *     그 펫의 그림을 그리면 그림 점수 +10%/레벨
 * - 저장: localStorage "gangsi_growth_v1" = { low, boss, lv: { id: 레벨 } } · id 는 배틀 이름 그대로 (대장 원귀 펫 "ev_x" → "x")
 */
(function () {
  var KEY = "gangsi_growth_v1", MAX = 10, ATK = 0.12, DRAW = 0.1;
  function load() {
    try { var g = JSON.parse(window.localStorage.getItem(KEY) || "null"); if (g && g.lv) return g; } catch (e) {}
    return { low: 0, boss: 0, lv: {} };
  }
  function save(g) { try { window.localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) {} }
  function norm(id) { return String(id).replace(/^ev_/, ""); }
  function lv(id) { return load().lv[norm(id)] || 1; }
  function cost(l) { return { low: l * 2, boss: l >= 3 ? l - 2 : 0 }; }
  window.GangsiGrowth = {
    MAX: MAX,
    get: load, lv: lv, cost: cost,
    can: function (id) { var g = load(), l = lv(id), c = cost(l); return l < MAX && g.low >= c.low && g.boss >= c.boss; },
    give: function (low, boss) { var g = load(); g.low += low; g.boss += boss; save(g); },
    up: function (id) {
      id = norm(id);
      var g = load(), l = g.lv[id] || 1, c = cost(l);
      if (l >= MAX || g.low < c.low || g.boss < c.boss) return false;
      g.low -= c.low; g.boss -= c.boss; g.lv[id] = l + 1;
      save(g);
      return true;
    },
    // 레벨 l 의 효과 배율
    atkAt: function (l) { return 1 + ATK * (l - 1); },
    orbAt: function (l) { return Math.floor((l - 1) / 2); }, // 2업마다 구슬 +1
    drawAt: function (l) { return 1 + DRAW * (l - 1); },
    // 따라오는 펫들 → 그림 그리는 동안 박자마다 더 뜨는 일반 구슬 수 (판이 9칸이라 최대 8)
    orbs: function (ids) { return Math.min(8, ids.reduce(function (n, id) { return n + Math.floor((lv(id) - 1) / 2); }, 0)); }
  };
})();
