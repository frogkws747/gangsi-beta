/**
 * 원귀 사냥 보상 (hunt_reward) — 지금 배틀(battle_main.js 의 끝 화면)과 똑같은 보상을 준다
 * 정화 → 동료 · 하급은 4% · 정수 · 이단 경험치 · 도감 · 오늘 밤 지도에서 사라짐
 * H.reward(원귀, 마을에서 왔나) → 칩 목록 [[모양, 글]] · freed/got = 새 동료가 됐나
 */
(function () {
  var H = window.GangsiHunt, G = window.GangsiSpirits, KEY = "gangsi_spirit_beaten";
  H.reward = function (sp, fromField) {
    var gifts = [], key = (sp.low ? "lw_" : "ev_") + sp.id, freed = !sp.low && !G.isWon(sp.id), got = false;
    if (fromField) try {
      var today = new Date().toISOString().slice(0, 10), bt = JSON.parse(window.localStorage.getItem(KEY) || "null");
      if (!bt || bt.d !== today) bt = { d: today, keys: [] };
      bt.keys.push(key); window.localStorage.setItem(KEY, JSON.stringify(bt));
    } catch (e) {}
    try { window.localStorage.setItem("gangsi_battle_won_v1", "1"); } catch (e) {}
    if (sp.low) {
      try { var dx = JSON.parse(window.localStorage.getItem("gangsi_low_dex") || "[]"); if (dx.indexOf(sp.id) < 0) { dx.push(sp.id); window.localStorage.setItem("gangsi_low_dex", JSON.stringify(dx)); } } catch (e) {}
      if (!G.isPet(key)) {
        if (Math.random() < G.PET_CHANCE) { got = true; G.purifyLow(sp.id); gifts.push(["gold", "새 동료! " + sp.name]); }
        else gifts.push(["dim", "동료 실패 (4%)"]);
      }
    } else G.purify(sp.id);
    if (freed) gifts.push(["gold", "정화! " + sp.name + " → 동료"]);
    var gl = sp.low ? 2 : 3, gb = sp.low ? 0 : 1;
    window.GangsiGrowth.give(gl, gb);
    gifts.push(["", "하급 +" + gl + (gb ? " · 대장 +" + gb : "")]);
    var HR = window.GangsiHero, xp = sp.low ? 50 : 150 + (freed ? 100 : 0), hg = HR.gain(xp);
    gifts.push([hg.up ? "gold" : "", "이단 " + (hg.up ? "레벨업! " : "") + "Lv." + hg.lv + " (+" + xp + ")"]);
    if (hg.paper) gifts.push(["gold", "새 부적 종이: " + HR.PAPERS[hg.paper].name + "!"]);
    return { gifts: gifts, fresh: freed || got };
  };
})();
