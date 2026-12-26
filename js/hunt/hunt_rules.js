/**
 * 명상수련 규칙 (hunt_rules) — 숫자와 조합표만 모아 둔 곳. 세기를 고치려면 여기와 hunt_level.js
 */
(function () {
  var H = window.GangsiHunt;
  H.rules = {
    // 판정: 가장 가까운 박에서 몇 초 어긋났나 (리듬판 disc_game.js 와 같은 값)
    GRADES: [
      { name: "PERFECT", win: 0.07, mul: 1.5, c: "255,225,120" },
      { name: "GREAT", win: 0.13, mul: 1.15, c: "120,220,255" },
      { name: "GOOD", win: 0.2, mul: 0.8, c: "140,235,150" }
    ],
    // 혼구슬: 파랑 = 관통부 · 초록 = 삼재부 · 보라 = 추혼부 / 빨강(불) · 금색(번개) = 누르는 동안 적 사이를 튕겨 다님
    ORBS: {
      blue: { c: "80,175,255", w: 40 }, green: { c: "90,235,130", w: 32 }, purple: { c: "190,110,255", w: 28 },
      red: { c: "255,75,60", hold: 4, dmg: 1.5, el: "fire" }, gold: { c: "255,205,70", hold: 8, dmg: 2.2, el: "bolt" } // hold = 몇 박까지 누를 수 있나
    },
    // 특수 구슬: 콤보가 높을수록 자주. 운이 나빠도 PITY 번 안에는 꼭 나옴 (5콤보부터)
    chance: function (c) { return c >= 50 ? 0.16 : c >= 20 ? 0.1 : c >= 10 ? 0.06 : c >= 5 ? 0.03 : 0; },
    // 무아지경: PERFECT 를 이어 가면 FLOW 번에 걸쳐 공격 +40% · 받는 피해 -25% 까지. GREAT 는 반으로, 그 밖에는 0 으로
    FLOW: 20, FLOW_ATK: 0.4, FLOW_DEF: 0.25,
    PITY: 14, GOLD: 0.3,
    HP: 100, SPEED: 118, SHOT: 3.1, // SHOT × 동료 공격력(3~5) × 레벨 = 한 발 피해
    SAFE: 0.55,                    // 맞은 뒤 안 맞는 시간(초)
    // 적 = 그 원귀의 사념체. 구별은 크기로: 작은 것(1페이즈) < 큰 것(2페이즈) < 본체(3페이즈). h = 그려지는 키
    FOES: {
      small: { h: 46, r: 14, hp: 11, sp: 44, hurt: 5, xp: 1 },
      big: { h: 84, r: 24, hp: 46, sp: 34, hurt: 9, xp: 3 },
      mini: { h: 62, r: 17, hp: 15, sp: 42, hurt: 6, xp: 2 }, // 부하 하급 원귀 (hunt_minion.js 의 ROLE 이 곱해짐)
      boss: { h: 150, r: 38, sp: 46, hurt: 12, xp: 0 }
    },
    // 사념체 전용 그림이 있는 원귀 (없으면 그 원귀 그림을 반투명하게 씀). 값 = 둘레 빛 색
    //   assets/chars/sn_<id>_{float,move,attack,rage,fade}.webp — 모두 왼쪽을 보고, 같은 크기 한 칸(207×286)에 발 자리도 같게
    THOUGHT: { gaksital: "85,235,205" },
    POSES: ["float", "move", "attack", "rage", "fade"],
    need: function (lv) { return Math.round(6 + lv * 2.2); }, // 다음 단계까지 혼 조각

    // 술법: 파랑 · 초록 · 보라는 처음부터 있음. 나머지 넷은 박자를 맞힐 때마다(every 번에 한 번) 저절로 같이 나감. 3단계가 끝
    ARTS: {
      blue: { name: "관통부", ic: "관", orb: 1, desc: ["", "부적 2장", "부적 3장 · 피해 +30%"] },
      green: { name: "삼재부", ic: "삼", orb: 1, desc: ["", "네 갈래", "다섯 갈래 · 피해 +30%"] },
      purple: { name: "추혼부", ic: "추", orb: 1, desc: ["", "쫓는 부적 3장", "쫓는 부적 4장 · 피해 +30%"] },
      fire: { name: "화염진", ic: "화", el: "fire", every: 4, c: "255,110,50", desc: ["4박마다 둘레에 불길 (불)", "불길이 넓고 세짐", "불길이 더 넓고 세짐"] },
      ice: { name: "얼음꽃", ic: "빙", el: "ice", every: 3, c: "130,225,255", desc: ["3박마다 가까운 적 4명을 얼려 느리게 (얼음)", "6명을 얼림", "8명을 얼림"] },
      bolt: { name: "낙뢰", ic: "뢰", el: "bolt", every: 2, c: "255,235,120", desc: ["2박마다 벼락 2번 (번개)", "벼락 3번", "벼락 4번"] },
      bead: { name: "염주", ic: "염", c: "255,190,110", desc: ["염주 3알이 둘레를 돎", "염주 4알", "염주 5알"] }
    },
    EXTRA: 3, // 뒤의 넷 가운데 한 판에 가질 수 있는 수
    // 수행: 3단계까지, 한 판에 4가지
    WAYS: {
      power: { name: "진한 먹", ic: "먹", desc: "모든 피해 +20%" },
      burst: { name: "터지는 부적", ic: "폭", desc: "부적이 맞은 자리 둘레에도 피해" },
      magnet: { name: "혼 끌어당기기", ic: "흡", desc: "혼 조각을 더 멀리서 모음" },
      speed: { name: "가벼운 발", ic: "발", desc: "걷는 빠르기 +12%" },
      chain: { name: "오래 튕기기", ic: "튕", desc: "빨강 · 금색을 누를 수 있는 시간 +2박" },
      sense: { name: "박자 감각", ic: "감", desc: "PERFECT 의 피해 +20%" },
      guard: { name: "단단한 마음", ic: "심", desc: "받는 피해 -15%" }
    },
    WAY_SLOTS: 4,
    // 조합(진화): 술법 3단계 + 짝 수행을 하나라도 → 카드에 금색으로 나옴
    EVO: {
      blue: { way: "power", name: "천장부", desc: "화면 끝까지 꿰뚫는 커다란 부적" },
      green: { way: "burst", name: "팔괘부", desc: "여덟 방향으로 날아가 터지는 부적" },
      purple: { way: "magnet", name: "백귀행", desc: "혼 일곱이 끝까지 쫓아가 여러 번 맞힘" },
      fire: { way: "speed", name: "업화륜", desc: "훨씬 넓은 불길이 2박마다" },
      ice: { way: "chain", name: "설화만개", desc: "4박마다 둘레의 적을 모두 얼림" },
      bolt: { way: "sense", name: "천뢰", desc: "박자마다 벼락 4번 · PERFECT 면 7번" },
      bead: { way: "guard", name: "백팔염주", desc: "염주 9알 · 12번 맞힐 때마다 체력 +1" }
    },
    // 속성 반응: 불 · 얼음 · 번개 가운데 다른 둘이 한 적에게 겹치면
    REACT: {
      "fire+ice": { name: "증기 폭발", desc: "둘레까지 크게 터짐", c: "235,240,255" },
      "bolt+ice": { name: "산산조각", desc: "그 적에게 3배 피해", c: "150,235,255" },
      "bolt+fire": { name: "연쇄 폭발", desc: "가까운 적 4명에게 번짐", c: "255,170,70" }
    },
    // 동료 시너지: 데려간 동료의 술법들로. all = 모든 피해 · react = 속성 반응 피해
    syn: function (arts) {
      var n = {}, o = { all: 1, react: 1, pair: "", trio: false }; arts.forEach(function (a) { n[a] = (n[a] || 0) + 1; if (n[a] > 1) o.pair = a; });
      if (o.pair) o.all += 0.15; if (n.fire && n.ice && n.bolt) { o.trio = true; o.all += 0.15; o.react = 1.5; }
      return o;
    },
    // 동료마다 타고난 술법: 맨 앞(선봉) 동료의 술법을 가지고 시작 · 같은 술법 동료가 둘 이상이면 그 술법 피해 +40%
    PET_ART: { mimi: "bead", yuna: "bolt", nabi: "ice", riri: "fire", sora: "bolt",
      lw_heukgwi: "bead", lw_garodeung: "bolt", lw_deombul: "bead", lw_geomi: "ice", lw_sigye: "bolt", lw_japangi: "fire", lw_agwi: "fire", lw_kkamagwi: "bolt", lw_jihasil: "ice", lw_hwajang: "ice", lw_dokkaebul: "fire", lw_mongdal: "fire",
      gaksital: "bead", dalgyal: "ice", mukkae: "fire", yageun: "ice", mulgwi: "ice", geuseun: "bead", jangsan: "bolt", gumiho: "fire", heukmu: "bead", dueoksini: "fire", bulgasal: "bolt", heuksaja: "ice" }
  };
})();
