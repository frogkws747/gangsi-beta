/**
 * 펫 보너스 그림 (pet_bonus) — 마을에서 데리고 다니는 강시 펫마다 보너스 원반 그림이 다름
 * - 빨강 원반 · 금색 원반을 꾹 누르면 그 펫의 그림을 그림 (다 그리면 "유나의 달! +점수")
 * - 펫이 여러 마리면 보너스 원반이 나올 때마다 그중 아무나 (완전 무작위)
 * - 데리고 다니는 펫이 없거나 그림을 정하지 않은 펫이면 예전처럼 별 · 달 · 보름 · ∞ 중 아무거나
 * - 데리고 다니는 펫 = 마을 메뉴 🐾 펫에서 고른 것 (mimi_pet.js 와 같은 저장 gangsi_pet_follow_v1, 안 골랐으면 앞에서 3마리)
 * 그림 이름: star 별 · moon 달 · circle 보름 · inf 무한 · heart 하트 · sun 해 · bolt 번개 · cat 고양이 · fish 생선 · bell 방울 · mic 마이크 · wand 별 요술봉 · spray 락카 · riri 리리 글씨 · saturn 토성 · board 스케이트보드 · boombox 붐박스 · tape 카세트테이프 · smile 웃는 얼굴 · zap 튕기는 번개 (disc_bonus.js)
 * - 레벨 효과: 그 펫 그림 점수 ↑ · 따라오는 펫이 2업 할 때마다 그림 그리는 동안 뜨는 일반 구슬 +1개 (js/data/pet_growth.js)
 * - 구슬 얼굴 · 그림의 주인 = team(): 정화의 부적(퀘스트)이면 그 강시 + 데리고 다니는 강시, 평소엔 데리고 다니는 강시만
 *   미미 퀘스트는 5년 전 이야기라 다른 동료가 있어도 미미만 나옴
 * stage_disc.js 보다 먼저 불러온다.
 */
(function () {
  var PET_BONUS = {
    yuna: { name: "유나", red: "mic", gold: "wand" },
    mimi: { name: "미미", red: "saturn", gold: ["star", "moon"] }, // 목록이면 그중 아무거나
    nabi: { name: "나비", red: "bell", gold: "cat" },
    riri: { name: "리리", red: "spray", gold: "riri" },
    sora: { name: "소라", red: "board", gold: "zap" }, // 금색 = 판의 벽에 부딪히며 튕기는 번개
    hwarang: { name: "화랑", red: "sword", gold: "bear" }, // 목검 · 곰돌이 열쇠고리
    pangpang: { name: "팡팡", red: "boombox", gold: "tape" }, // 붐박스 · 카세트테이프
    ev_gaksital: { name: "각시탈", red: "smile", gold: "strings" } // 금색 = 그림 대신 인형 줄: 5박자 동안 탭할 때마다 나머지 구슬이 다 터짐 (disc_strings.js)
  };
  var REWARD = { mimi: "mimi", yuna: "yuna", nabi: "pet_nabi", riri: "pet_riri", sora: "pet_sora", hwarang: "pet_hwarang", pangpang: "pet_pangpang" };
  function ghosts() { // 동료가 된 원귀 (정화한 대장 + 얻은 하급)
    try { var s = JSON.parse(localStorage.getItem("gangsi_spirits_v1") || "null") || {}, o = (s.order || []).slice(); (s.won || []).forEach(function (id) { if (o.indexOf("ev_" + id) < 0) o.push("ev_" + id); }); return o; } catch (e) { return []; }
  }
  function owns(id) { // 동료로 얻었나
    var R = window.GangsiLab && window.GangsiLab.rewards;
    return REWARD[id] ? !!(R && R.has(REWARD[id])) : ghosts().indexOf(id) >= 0;
  }
  function following() {
    var v = null;
    try { v = JSON.parse(localStorage.getItem("gangsi_pet_follow_v1") || "null"); } catch (e) {}
    if (Array.isArray(v)) return v.filter(owns).slice(0, 3);
    // 안 골랐으면 마을과 같은 순서로 앞에서 3마리: 미미 → 퀘스트 펫(나비 · 리리 · 소라 · 화랑 · 팡팡) → 유나 → 원귀 펫
    return ["mimi", "nabi", "riri", "sora", "hwarang", "pangpang", "yuna"].filter(owns).concat(ghosts()).slice(0, 3);
  }
  // 이번 판에 구슬 · 그림으로 나올 강시
  function team() {
    var q = new URLSearchParams(window.location.search), pet = q.get("from") === "pet" ? q.get("pet") : "";
    if (pet === "mimi") return ["mimi"];
    if (PET_BONUS["ev_" + pet]) pet = "ev_" + pet; // 원귀의 기억 찾기 퀘스트 (각시탈)
    var f = following();
    return PET_BONUS[pet] && f.indexOf(pet) < 0 ? [pet].concat(f) : f;
  }
  window.GangsiPetBonus = {
    team: team,
    table: PET_BONUS,
    following: following,
    owns: owns,
    orbs: function () { return window.GangsiGrowth ? window.GangsiGrowth.orbs(team()) : 0; },
    // colId = "red" | "gold" → { shape, who } 또는 null
    pick: function (colId) {
      var list = team().filter(function (id) { return PET_BONUS[id] && PET_BONUS[id][colId]; });
      if (!list.length) return null;
      var id = list[Math.floor(Math.random() * list.length)], p = PET_BONUS[id], GR = window.GangsiGrowth; // 데리고 다니는 펫 중 아무나
      var sh = p[colId]; if (Array.isArray(sh)) sh = sh[Math.floor(Math.random() * sh.length)];
      return { shape: sh, who: p.name, mul: GR ? GR.drawAt(GR.lv(id)) : 1 };
    }
  };
})();
