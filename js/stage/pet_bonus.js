/**
 * 펫 보너스 그림 (pet_bonus) — 마을에서 데리고 다니는 강시 펫마다 보너스 원반 그림이 다름
 * - 빨강 원반 · 금색 원반을 꾹 누르면 그 펫의 그림을 그림 (다 그리면 "유나의 달! +점수")
 * - 펫이 여러 마리면 보너스 원반이 나올 때마다 그중 아무나 (완전 무작위)
 * - 데리고 다니는 펫이 없거나 그림을 정하지 않은 펫이면 예전처럼 별 · 달 · 보름 · ∞ 중 아무거나
 * - 데리고 다니는 펫 = 마을 메뉴 🐾 펫에서 고른 것 (mimi_pet.js 와 같은 저장 gangsi_pet_follow_v1, 안 골랐으면 앞에서 3마리)
 * 그림 이름: star 별 · moon 달 · circle 보름 · inf 무한 · heart 하트 · sun 해 · bolt 번개 · cat 고양이 · fish 생선 · bell 방울 · mic 마이크 · wand 별 요술봉 · spray 락카 · riri 리리 글씨 · saturn 토성 (disc_bonus.js)
 * stage_disc.js 보다 먼저 불러온다.
 */
(function () {
  var PET_BONUS = {
    yuna: { name: "유나", red: "mic", gold: "wand" },
    mimi: { name: "미미", red: "saturn", gold: ["star", "moon"] }, // 목록이면 그중 아무거나
    nabi: { name: "나비", red: "bell", gold: "cat" },
    riri: { name: "리리", red: "spray", gold: "riri" }
  };
  function following() {
    var v = null;
    try { v = JSON.parse(localStorage.getItem("gangsi_pet_follow_v1") || "null"); } catch (e) {}
    if (Array.isArray(v)) return v.slice(0, 3);
    // 안 골랐으면 마을과 같은 순서로 앞에서 3마리: 미미 → 퀘스트 펫(나비 · 리리) → 유나
    var R = window.GangsiLab && window.GangsiLab.rewards, out = [];
    if (!R) return out;
    if (R.has("mimi")) out.push("mimi");
    if (R.has("pet_nabi")) out.push("nabi");
    if (R.has("pet_riri")) out.push("riri");
    if (R.has("yuna")) out.push("yuna");
    return out.slice(0, 3);
  }
  window.GangsiPetBonus = {
    table: PET_BONUS,
    following: following,
    // colId = "red" | "gold" → { shape, who } 또는 null
    pick: function (colId) {
      var list = following().filter(function (id) { return PET_BONUS[id] && PET_BONUS[id][colId]; });
      if (!list.length) return null;
      var p = PET_BONUS[list[Math.floor(Math.random() * list.length)]]; // 데리고 다니는 펫 중 아무나
      var sh = p[colId]; if (Array.isArray(sh)) sh = sh[Math.floor(Math.random() * sh.length)];
      return { shape: sh, who: p.name };
    }
  };
})();
