/**
 * 다음 목표 한 줄 — 진행 중인 퀘스트가 없을 때 마을 화면 위 안내 줄(pet_quest.js 의 tracker)에 보여 준다
 * - 처음 하는 사람이 "지금 뭘 하지?" 에서 길을 잃지 않게, 아직 안 한 것 중 가장 앞의 것 하나만
 * - 순서: 미미(당산나무 첫 퀘스트) → 이긴 원귀의 기억 찾기(각시탈) → 유나(꼭대기까지) → 나비 → 리리 → 소라 → 화랑 → 팡팡 → 대장 원귀 정화 → 다음 부적 종이
 * 부르기: window.Moshan.engine.nextGoal() → 글자 (없으면 "")
 */
(function () {
  var M = window.Moshan;
  if (!M || !M.engine) return;
  M.engine.nextGoal = function () {
    var L = window.GangsiLab, R = L && L.rewards, S = L && L.stage, PQ = M.engine.petQuest, G = window.GangsiSpirits, H = window.GangsiHero;
    function title(id) { return S && S.SONGS && S.SONGS[id] ? S.SONGS[id].title : id; }
    if (R && !R.has("mimi") && !(PQ && PQ.stepOf("mimi") > 0)) return "마을 왼쪽 위 당산나무 아래에서 누군가 울고 있어요 · 금색 화살표를 따라가 말을 걸어 보세요";
    var story = PQ && PQ.storyGoal ? PQ.storyGoal() : ""; // 이긴 원귀의 기억 찾기가 열렸으면 그것부터 (화살표도 같은 곳)
    if (story) return story;
    if (R && !R.has("yuna") && !(PQ && PQ.stepOf("yuna") > 0)) return "마을 오른쪽 → 모산읍 시내 위쪽 옥탑방 골목에 가 보세요 · 누군가 혼자 서성이고 있어요 (금색 화살표를 따라가요)";
    if (PQ) {
      var own = PQ.owned().map(function (p) { return p.id; });
      if (own.indexOf("nabi") < 0) return "밤에 산 정상에 올라가 보세요 · 고양이를 안은 강시가 기다려요 (오른쪽 위 시간 버튼으로 밤으로)";
      if (own.indexOf("riri") < 0) return "밤에 마을 오른쪽 → 모산읍 시내 기찻길 아래 굴다리 앞에 가 보세요 (오른쪽 위 시간 버튼으로 밤으로)";
      if (own.indexOf("sora") < 0) return "모산읍 시내 오른쪽 → 중앙역 도심 한옥 공원 팔각정 놀이터에 가 보세요";
      if (own.indexOf("hwarang") < 0) return "모산읍 시내 맨 위쪽 길 → 도심 외곽 상업지구 분수 광장에 가 보세요";
      if (own.indexOf("pangpang") < 0) return "중앙역 도심 아래 → 달빛동 재개발구역 왼쪽 → 공장지대 물류 창고 앞마당에 가 보세요";
    }
    if (G && G.won().length < G.LIST.length) return "대장 원귀 정화 " + G.won().length + "/" + G.LIST.length + " · 밤에 돌아다니면 원귀가 나와요 (오른쪽 위 시간 버튼)";
    if (H) {
      var h = H.get();
      for (var i = 1; i < H.PAPERS.length; i++) if (h.lv < H.PAPERS[i].lv) return "Lv." + h.lv + " → Lv." + H.PAPERS[i].lv + " 「" + H.PAPERS[i].name + "」 부적 종이까지 · 원귀를 잡으면 경험치";
    }
    return "";
  };
})();
