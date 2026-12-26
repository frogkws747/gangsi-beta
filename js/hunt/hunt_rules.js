/**
 * 원귀 사냥 규칙 (hunt_rules) — 숫자만 모아 둔 곳. 세기를 고치려면 여기만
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
    // 혼구슬: 파랑 = 꿰뚫는 한 발 · 초록 = 세 갈래 · 보라 = 쫓아가는 두 발 / 빨강 · 금색 = 누르는 동안 적 사이를 튕겨 다님
    ORBS: {
      blue: { c: "80,175,255", w: 40 }, green: { c: "90,235,130", w: 32 }, purple: { c: "190,110,255", w: 28 },
      red: { c: "255,75,60", hold: 4, dmg: 1.5 }, gold: { c: "255,205,70", hold: 8, dmg: 2.2 } // hold = 몇 박까지 누를 수 있나
    },
    // 특수 구슬: 콤보가 높을수록 자주. 운이 나빠도 PITY 번 안에는 꼭 나옴 (5콤보부터)
    chance: function (c) { return c >= 50 ? 0.16 : c >= 20 ? 0.1 : c >= 10 ? 0.06 : c >= 5 ? 0.03 : 0; },
    PITY: 14, GOLD: 0.3,
    HP: 100, SPEED: 118, SHOT: 3.1, // SHOT × 동료 공격력(3~5) × 레벨 = 한 발 피해
    SAFE: 0.55,                    // 맞은 뒤 안 맞는 시간(초)
    // 적 = 그 원귀의 사념체. 구별은 크기로: 작은 것(1페이즈) < 큰 것(2페이즈) < 본체(3페이즈). h = 그려지는 키
    FOES: {
      small: { h: 46, r: 14, hp: 11, sp: 44, hurt: 5, xp: 1 },
      big: { h: 84, r: 24, hp: 46, sp: 34, hurt: 9, xp: 3 },
      boss: { h: 150, r: 38, sp: 46, hurt: 12, xp: 0 }
    },
    // 사념체 전용 그림이 있는 원귀 (없으면 그 원귀 그림을 반투명하게 씀)
    //   assets/chars/sn_<id>_{float,move,attack,rage,fade}.webp — 모두 왼쪽을 보고, 같은 크기 한 칸(207×286)에 발 자리도 같게
    THOUGHT: { gaksital: "85,235,205" }, // 값 = 둘레 빛 색
    POSES: ["float", "move", "attack", "rage", "fade"],
    // kill = 1 · 2페이즈에서 잡아야 하는 수 · boss = 본체 체력 · rate = 나오는 빠르기 · max = 한꺼번에 있는 수. first = 아직 한 번도 못 이겼으면 쉽게
    stage: function (kind, first, expert) {
      if (first) return { kill: [24, 14], boss: 420, rate: 1.7, hurt: 0.5, max: 22 };
      if (kind === "low") return { kill: [40, 22], boss: 900, rate: 2.3, hurt: 0.8, max: 34 };
      return expert ? { kill: [90, 60], boss: 4200, rate: 4.2, hurt: 1.4, max: 60 } : { kill: [60, 34], boss: 1900, rate: 3, hurt: 1, max: 46 };
    },
    need: function (lv) { return 5 + lv * 5; }, // 다음 단계까지 혼 조각
    // 단계가 오르면 셋 중 하나
    CARDS: [
      { id: "shot", name: "부적 한 장 더", desc: "한 번에 나가는 부적 +1", max: 3 },
      { id: "power", name: "진한 먹", desc: "모든 피해 +25%", max: 5 },
      { id: "chain", name: "오래 튕기기", desc: "빨강 · 금색을 누를 수 있는 시간 +2박", max: 3 },
      { id: "speed", name: "가벼운 발", desc: "걷는 빠르기 +12%", max: 3 },
      { id: "magnet", name: "혼 끌어당기기", desc: "혼 조각을 더 멀리서 모음", max: 2 },
      { id: "burst", name: "터지는 부적", desc: "맞은 자리 둘레에도 피해", max: 3 },
      { id: "heal", name: "약과 한 입", desc: "체력 30 회복", max: 99 }
    ]
  };
})();
