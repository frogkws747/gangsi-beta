/**
 * 주인공 이단 레벨 (원귀를 잡으면 경험치) — 레벨에 따라 부적 종이 등급이 열림
 * - 저장: localStorage "gangsi_hero_v1" = { lv, exp }
 * - 최대 Lv.60. 부적 종이: Lv.20 = 1 고문서 한지 · Lv.40 = 2 태극 금황 · Lv.60 = 3 금박 용 (Lv.1~19 는 먹판 그대로)
 * - 경험치: 하급 원귀 50 · 대장 원귀 150 (첫 정화면 +100)
 * 어디서나 window.GangsiHero 로 씀 (battle.html · play.html)
 */
(function () {
  var KEY = "gangsi_hero_v1", MAX = 60;
  var PAPERS = [null, { lv: 20, name: "고문서 한지" }, { lv: 40, name: "태극 금황" }, { lv: 60, name: "금박 용" }];
  function load() {
    try {
      var h = JSON.parse(window.localStorage.getItem(KEY) || "null");
      if (h && h.lv >= 1) return h;
    } catch (e) {}
    return { lv: 1, exp: 0 };
  }
  function save(h) { try { window.localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) {} }
  function need(lv) { return 30 + lv * 4; } // 다음 레벨까지 필요한 경험치
  function paperOf(lv) { return lv >= 60 ? 3 : lv >= 40 ? 2 : lv >= 20 ? 1 : 0; }

  window.GangsiHero = {
    MAX: MAX,
    PAPERS: PAPERS,
    get: load,
    need: need,
    paper: function () { return paperOf(load().lv); },
    paperOf: paperOf,
    // 경험치 얻기 → { lv, exp, up: 오른 레벨 수, paper: 새로 열린 종이 번호(없으면 0) }
    gain: function (n) {
      var h = load(), lv0 = h.lv;
      h.exp += n;
      while (h.lv < MAX && h.exp >= need(h.lv)) { h.exp -= need(h.lv); h.lv++; }
      if (h.lv >= MAX) h.exp = 0;
      save(h);
      var p0 = paperOf(lv0), p1 = paperOf(h.lv);
      return { lv: h.lv, exp: h.exp, up: h.lv - lv0, paper: p1 > p0 ? p1 : 0 };
    }
  };
})();
