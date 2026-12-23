/**
 * 부적 대전 — 정수와 레벨업 (battle_growth)
 * - 배틀에서 이기면 정수를 얻는다: 하급 정수(부하 하급 원귀 수만큼) · 대장 정수(대장 원귀 1)
 * - 정수 = 강시·원귀 동료의 레벨업 재료. 시작 화면 "⬆️ 레벨업" 줄에서 파티 동료를 키운다
 *   Lv → Lv+1 비용: 하급 정수 Lv×2, Lv3 부터는 대장 정수 Lv-2 개도 필요. 최대 Lv10
 * - 효과: 그 동료의 공격력 +12%/레벨 (내 쪽에서만. 상대로 나온 같은 원귀는 그대로)
 * - 저장: localStorage "gangsi_growth_v1" = { low, boss, lv: { 동료id: 레벨 } }
 * battle_main.js 뒤에 불러온다 (battle.html)
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var B = S.battle;
  var KEY = "gangsi_growth_v1", MAX = 10, PER = 0.12;

  function load() {
    try {
      var g = JSON.parse(window.localStorage.getItem(KEY) || "null");
      if (g && g.lv) return g;
    } catch (e) {}
    return { low: 0, boss: 0, lv: {} };
  }
  function save(g) { try { window.localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) {} }
  function lv(id) { return load().lv[id] || 1; }
  function cost(l) { return { low: l * 2, boss: l >= 3 ? l - 2 : 0 }; }

  B.growth = {
    get: load,
    lv: lv,
    cost: cost,
    // 내 쪽 동료 공격력 배율
    boost: function (ids) {
      var b = {};
      ids.forEach(function (id) { b[id] = 1 + PER * (lv(id) - 1); });
      return b;
    },
    give: function (low, boss) {
      var g = load();
      g.low += low;
      g.boss += boss;
      save(g);
    },
    up: function (id) {
      var g = load(), l = g.lv[id] || 1, c = cost(l);
      if (l >= MAX || g.low < c.low || g.boss < c.boss) return false;
      g.low -= c.low;
      g.boss -= c.boss;
      g.lv[id] = l + 1;
      save(g);
      return true;
    }
  };

  // 시작 화면(파티 카드의 ⬆ 버튼)은 battle_main.js 가 그림 — 여기 정의가 끝났으니 다시 그리기
  if (B.lobbyRender) B.lobbyRender();
})();
