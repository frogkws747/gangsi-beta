/**
 * 부적 대전 — 정수와 레벨업 (battle_growth)
 * - 배틀에서 이기면 정수를 얻는다: 하급 정수(부하 하급 원귀 수만큼) · 대장 정수(대장 원귀 1)
 * - 레벨 · 비용 · 저장은 js/data/pet_growth.js 한 벌을 같이 씀 (마을 메뉴의 펫 정보에서도 올릴 수 있음)
 * - 배틀 효과: 그 동료의 공격력 +12%/레벨 (내 쪽에서만. 상대로 나온 같은 원귀는 그대로)
 * battle_main.js 뒤에 불러온다 (battle.html)
 */
(function () {
  var B = window.GangsiLab.stage.battle, G = window.GangsiGrowth;
  B.growth = {
    get: G.get, lv: G.lv, cost: G.cost, give: G.give, up: G.up,
    // 내 쪽 동료 공격력 배율
    boost: function (ids) {
      var b = {};
      ids.forEach(function (id) { b[id] = G.atkAt(G.lv(id)); });
      return b;
    }
  };
  // 시작 화면(파티 카드)은 battle_main.js 가 그림 — 여기 정의가 끝났으니 다시 그리기
  if (B.lobbyRender) B.lobbyRender();
})();
