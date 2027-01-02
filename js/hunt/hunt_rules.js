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
    // 꾹 누르기: 튕길 때마다 · 손 떼고 터질 때마다 "박자를 맞힌 한 번"으로 셈 → n번마다 나가는 스킬이 그 수만큼 다 나감 (art = 이때 나가는 스킬의 힘)
    HOLD: { all: 1, art: 0.5 },
    // 곡마다 누르는 간격이 다름(0.42~0.8초) → 한 방의 힘 = (간격 / PACE) 의 LIFT 제곱. 느린 곡은 세게, 빠른 곡은 가볍게 여러 번 (본체 하나와 싸울 때도 안 밀리게)
    // 곡 색깔 (hunt_song.js): 간격이 SLOW 초 이상 = 느린 곡 "범위", 그 밑 = 빠른 곡 "다단히트". 그 노래 주인 강시의 레벨(1~10)만큼 커짐
    //   wide = 스킬 · 부적 넓이 +(base + lv×레벨) · area = 넓게 치는 스킬의 피해 +lv×레벨
    //   multi = 부적이 맞은 자리에 더 터짐: 모두 합쳐 그 부적 피해의 (base + lv×레벨), 번 수 = 1 + 레벨 3마다 하나
    PACE: 0.47, LIFT: 1.3,
    TEMPO: { SLOW: 0.52, wide: { base: 0.12, lv: 0.02 }, area: 0.02, multi: { base: 0.02, lv: 0.03, gap: 0.075, cap: 40 } },
    PITY: 14, GOLD: 0.3,
    HP: 100, SPEED: 118, SHOT: 3.1, // SHOT × 동료 공격력(3~5) × 레벨 = 한 발 피해
    SAFE: 0.55,                    // 맞은 뒤 안 맞는 시간(초)
    // 적 = 그 원귀의 사념체. 구별은 크기로: 작은 것(1페이즈) < 큰 것(2페이즈) < 본체(3페이즈). h = 그려지는 키
    FOES: {
      small: { h: 46, r: 14, hp: 4, sp: 44, hurt: 3.2, xp: 0.42 }, // 약하지만 떼로 나옴 (HORDE)
      big: { h: 84, r: 24, hp: 46, sp: 34, hurt: 9, xp: 3 },
      mini: { h: 62, r: 17, hp: 15, sp: 42, hurt: 6, xp: 2 }, // 부하 하급 원귀 (hunt_minion.js 의 ROLE 이 곱해짐)
      boss: { h: 150, r: 38, sp: 46, hurt: 12, xp: 0 }
    },
    // 떼거리: HORDE = 작은 사념체를 몇 배로 많이 낼지 (잡을 수도 같이 늚. 큰 사념체 · 부하 · 혼 조각 · 장비는 한 판에 전과 비슷하게)
    //   THRU = 부적 한 장이 덤으로 꿰뚫는 작은 사념체 수
    //   LONGER = 본체 전까지 잡을 수를 몇 배로 (떼거지가 두 번은 올 만큼)
    HORDE: 2.5, THRU: 3, LONGER: 1.65,
    // 보스방: hp · hurt · speed = 본체만 싸우는 만큼 맞춘 체력 · 공격 · 걸음 배수 · twin = 본체가 둘일 때 공격에 더 곱함 · stun = 결계에 부딪혀 기절하는 초 · gap = 그동안 맞는 피해 배수 · grow = 차원문이 열린 뒤 1분마다 새 사념체가 세지는 몫
    // warn = 혼불 기둥이 솟기까지 예고 초 (보고 걸어 나올 시간)
    ROOM: { hp: 1.35, hurt: 1.4, speed: 1.5, twin: 0.4, stun: 2.4, gap: 1.5, grow: 0.25, warn: 1.3 },
    // gold = 금색은 두 배 오래 누르는 만큼 마무리도 더 길고 셈
    // 누르기 마무리: 손을 떼면 닿았던 적 모두에게 hit × (min~max 번) + last (튕긴 피해의 몇 배씩. 오래 튕길수록 여러 번)
    MULTI: { min: 3, max: 8, hit: 0.18, last: 0.9, gold: { max: 16, hit: 0.26, last: 1.8 } },
    // 떼거지: 본체 전까지 every 초마다 waves 물결. 한 번에 나오는 수는 hunt_level.js 의 rush · hp, sp = 보통 작은 사념체의 몇 배 · cap = 화면 안팎에 가장 많이
    RUSH: { every: 30, waves: 4, hp: 0.7, sp: 1.3, cap: 95 },
    // 사념체 전용 그림이 있는 원귀 (없으면 그 원귀 그림을 반투명하게 씀). 값 = 둘레 빛 색
    //   assets/chars/sn_<id>_{float,move,attack,rage,fade}.webp — 모두 왼쪽을 보고, 같은 크기 한 칸(207×286)에 발 자리도 같게
    THOUGHT: { gaksital: "85,235,205" },
    POSES: ["float", "move", "attack", "rage", "fade"],
    need: function (lv) { return Math.round(5 + lv * 1.45); }, // 다음 단계까지 혼 조각

    TOP: 10, SLOTS: 5, // 스킬마다 10단계 · 공격 5칸 · 패시브 5칸
    // 카드 등급: up = 오르는 단계 · w = 나올 무게 · luck = 밝은 눈 한 단계마다 더해지는 무게
    CARD: [
      { name: "노말", up: 1, w: 45, luck: -3, c: "205,210,220" }, { name: "레어", up: 2, w: 32, luck: 1, c: "95,170,255" },
      { name: "유니크", up: 3, w: 17, luck: 1.2, c: "255,190,70" }, { name: "전설", up: 4, w: 6, luck: 0.8, c: "255,95,80" }
    ],
    // 갈래: 등급마다의 크기 (노말 · 레어 · 유니크 · 전설). 0 = 그 등급에는 없음
    //   오르는 단계가 1 · 2 · 3 · 4 라서, 한 단계당 값이 등급이 높을수록 커지게 (힘: 17 · 18 · 19 · 20%). 좋은 카드가 단계만 더 먹고 손해 보지 않게
    MIX: {
      dmg: { name: "힘", v: [0.17, 0.36, 0.57, 0.8] },
      size: { name: "넓이", v: [0.1, 0.21, 0.33, 0.46] },
      both: { name: "고루", v: [[0.1, 0.07], [0.21, 0.15], [0.33, 0.23], [0.46, 0.32]] },
      num: { name: "개수", v: [0, 1, 1, 2], dmg: [0, 0, 0.2, 0.2] }, // 개수 1 = 2단계 값. 유니크 · 전설은 피해도 같이 오름
      spd: { name: "빠르기", v: [0, 0.2, 0.31, 0.45] }
    },
    // 공격 스킬 10가지: 파랑 · 초록 · 보라는 그 색 구슬을 누를 때, 나머지는 박자를 맞힐 때마다(every 번에 한 번) 저절로 같이 나감
    ARTS: {
      blue: { name: "관통부", ic: "관", orb: 1, mix: ["dmg", "size", "both", "num"], size: "부적 크기", num: "부적 +#장", desc: "" },
      green: { name: "삼재부", ic: "삼", orb: 1, mix: ["dmg", "size", "both", "num"], size: "부적 크기", num: "갈래 +#", desc: "" },
      purple: { name: "추혼부", ic: "추", orb: 1, mix: ["dmg", "size", "both", "num"], size: "부적 크기", num: "쫓는 부적 +#장", desc: "" },
      fire: { name: "화염진", ic: "화", el: "fire", every: 4, c: "255,110,50", mix: ["dmg", "size", "both", "spd"], size: "불길 넓이", desc: "4박마다 둘레에 불길 (불)" },
      ice: { name: "얼음꽃", ic: "빙", el: "ice", every: 3, c: "130,225,255", mix: ["dmg", "size", "both", "num"], size: "닿는 거리", num: "얼리는 적 +#", desc: "3박마다 가까운 적 4명을 얼려 느리게 (얼음)" },
      bolt: { name: "낙뢰", ic: "뢰", el: "bolt", every: 2, c: "255,235,120", mix: ["dmg", "size", "both", "num", "spd"], size: "벼락이 퍼지는 넓이", num: "벼락 +#번", desc: "2박마다 벼락 2번 (번개)" },
      bead: { name: "염주", ic: "염", c: "255,190,110", mix: ["dmg", "size", "both", "num"], size: "도는 넓이", num: "염주 +#알", desc: "염주 3알이 둘레를 돎" },
      wind: { name: "회오리", ic: "풍", every: 4, c: "170,255,215", mix: ["dmg", "size", "both", "num"], size: "회오리 크기", num: "회오리 +#개", desc: "4박마다 회오리가 나아가며 적을 끌어당김" },
      bell: { name: "범종", ic: "종", every: 8, c: "255,215,120", mix: ["dmg", "size", "both", "spd"], size: "울림 넓이", desc: "8박마다 종소리가 둘레의 적을 멀리 밀어냄" },
      seal: { name: "결계", ic: "결", every: 8, c: "205,150,255", mix: ["dmg", "size", "both", "spd"], size: "결계 넓이", desc: "8박마다 가까운 적 발밑에 결계. 안의 적은 느려지고 계속 아픔" }
    },
    // 패시브 10가지. 효과는 단계마다 per 씩 (세상 코드에서는 10단계 = 3 으로 셈: hunt_world 의 lvOf)
    WAYS: {
      power: { name: "진한 먹", ic: "먹", per: 6, desc: "모든 피해 +#%" },
      burst: { name: "터지는 부적", ic: "폭", per: 4.2, desc: "부적이 맞은 자리 둘레에도 피해 · 넓이 +#" },
      magnet: { name: "혼 끌어당기기", ic: "흡", per: 16.5, desc: "혼 조각을 더 멀리서 모음 · 거리 +#" },
      speed: { name: "가벼운 발", ic: "발", per: 3.6, desc: "걷는 빠르기 +#%" },
      chain: { name: "오래 튕기기", ic: "튕", per: 0.6, desc: "빨강 · 금색을 누를 수 있는 시간 +#박" },
      sense: { name: "박자 감각", ic: "감", per: 6, desc: "PERFECT 의 피해 +#%" },
      guard: { name: "단단한 마음", ic: "심", per: 4.5, desc: "받는 피해 -#%" },
      wide: { name: "넓은 소매", ic: "넓", per: 3, desc: "모든 공격 스킬의 범위 +#%" },
      luck: { name: "밝은 눈", ic: "눈", per: 3, desc: "노말 대신 좋은 등급 카드가 나올 확률 +#%" },
      breath: { name: "깊은 숨", ic: "숨", per: 3, desc: "최대 체력 +#% (늘어난 만큼 회복)" }
    },
    // 진화: 공격 10단계 + 짝 패시브 → 카드에 금색으로 나옴. 키운 힘 · 넓이 · 개수 · 빠르기는 그대로 이어짐
    EVOLVE: 1.5, // 진화한 술법의 피해(배)
    SWEEP: 72, // 진화한 술법이 있으면 박자를 맞힐 때 이만큼 가까이 온 대장의 탄을 걷어 내고 돌진을 끊음
    HEAL: 0.3, // 진화하는 순간 채워지는 체력 (가득 = 1)
    EVO: {
      blue: { way: "power", name: "천장부", art: "scroll_big", desc: "금글씨 두루마리가 화면 끝까지 펼쳐지고, 다음 박자에 글자가 타오르며 그 줄의 적을 쓸어버림" },
      green: { way: "burst", name: "이기어검", ic: "검", art: "sword_big", desc: "벼락 맞은 나무 검 다섯 자루가 등 뒤에 떠서, 박자를 맞힐 때마다 날아가 벰 · 초록 구슬은 벼락까지" },
      purple: { way: "magnet", name: "백귀행", ic: "행", art: "parade_big", desc: "강시 일곱이 줄지어, 박자를 맞힐 때마다 콩 뛰어 적을 밟음 · 보라 구슬은 더 높이 · 동료가 된 강시는 제 색으로" },
      fire: { way: "speed", name: "업화륜", art: "wheel_big", desc: "불타는 태극 레코드판 셋이 둘레를 굴러다니며 태움. 4박마다 밖으로 크게 벌어지며 불기둥이 솟음" },
      ice: { way: "chain", name: "설화만개", art: "lotus_big", desc: "적이 몰린 곳에 큰 얼음 연꽃이 피어 적을 얼리고, 다음 박자에 와장창 깨짐" },
      bolt: { way: "sense", name: "천뢰", art: "dragon_big", desc: "먹으로 그린 차원문에서 용이 나와 둘레를 돌다가, 박자마다 적 떼를 훑으며 벼락을 내리침. 4박마다 포효해 벼락이 쏟아짐" },
      bead: { way: "guard", name: "백팔염주", art: "rosary_big", desc: "염주 108알이 둘레를 돌다가(12번 맞히면 체력 +1) 적 떼를 감아 조이고 터뜨림. 빨강 · 금색을 꾹 누르면 구슬이 한 알씩 사방으로 흩어져 4분의 1박마다 적 사이를 튕김" },
      wind: { way: "wide", name: "천풍", art: "storm_big", desc: "사라지지 않는 토네이도가 적을 한곳으로 모으고, 박자를 맞힐 때마다 때림 · 네 번째는 벼락" },
      bell: { way: "luck", name: "여래신장", art: "palm_big", desc: "박자마다 금빛 부처 손바닥이 곧게 뻗어 적을 뚫고 밀어냄. 빨강 · 금색을 꾹 누르면 하늘에서 큰 손바닥이 떨어져 내려찍고 탄을 지움" },
      seal: { way: "breath", name: "금강결계", art: "cage_big", desc: "부적 벽이 적을 묶고 탄을 막다가 터짐. 빨강 · 금색을 꾹 누르면 벽조목 단검 셋이 안에서 별을 그리며 벰" }
    },
    // 이기어검 (hunt_sword.js): k = 한 자루의 힘 · same = 같은 적을 또 벨 때 · line = 지나가는 길의 적 · big = 초록 구슬 · reach = 닿는 거리 · gather = 다 모일 때 밀어내는 넓이
    SWORD: { k: 0.68, same: 0.55, line: 0.4, big: 2, reach: 330, gather: 150 },
    // 백귀행 (hunt_parade.js): n = 강시 수 · k = 한 번 밟는 힘 · side = 둘레의 적 · same = 같은 박자에 또 밟힌 적 · big = 보라 구슬 · r = 밟는 넓이 · reach = 이단에게서 닿는 거리
    PARADE: { n: 7, k: 0.9, side: 0.45, same: 0.5, big: 2, r: 36, reach: 300 },
    // 천풍 (hunt_storm.js): k = 한 번 치는 힘 · big = 네 번째 박자 · boss = 본체에게 · r = 닿는 넓이 · small = 새끼 회오리의 넓이 · child = 새끼의 힘 · most = 새끼 수 · pull = 끌어들이는 넓이(배) · suck = 끌어들이는 빠르기 · cling = 이단에게 붙은 적이 끌려가는 만큼 · reach = 이단에게서 닿는 거리
    STORM: { k: 0.7, big: 2, boss: 1, r: 74, small: 40, child: 0.5, most: 4, pull: 3.2, suck: 120, cling: 0.45, reach: 300 },
    // 금강결계 (hunt_cage.js): r = 넓이 · hold = 묶어 두는 박 · rest = 터진 뒤 다시 깔릴 때까지 맞힐 박 · dot = 한 박마다의 피해 · blast = 터지는 힘 · more = 묶은 동안 맞힌 박마다 더 세짐 · storm = 묶인 적이 천풍에 맞는 피해(배)
    //   boss = 본체가 벽을 깨뜨릴 때까지 (hold 의 몇 배) · shard = 깨진 조각의 피해 (blast 의 몇 배) · hurt = 깨진 뒤 더 기다릴 박
    // 벽조목 단검 (hunt_blades.js): r = 별의 크기(결계의 몇 배) · k = 한 줄에 베일 때 · w = 줄의 굵기 · spin = 별이 도는 빠르기 · boss = 본체가 베일 때(배)
    BLADE: { r: 0.84, k: 0.6, w: 20, spin: 0.35, boss: 2 },
    CAGE: { r: 165, hold: 8, rest: 6, dot: 0.2, blast: 2, more: 0.06, storm: 1.5, boss: 0.5, shard: 0.5, hurt: 4 },
    // 여래신장 (hunt_palm.js): 내지름 push = 힘 · wide = 반 폭 · far = 뻗는 거리 · speed = 빠르기 / 내려찍음 r = 손바닥 넓이 · wave = 충격이 닿는 거리 · drop = 찍는 힘 · side = 둘레가 받는 몫 · k = 한 번 더 누르는 힘 · charge = 누르는 동안 맞힌 박자마다 더해지는 몫 (네 번까지)
    PALM: { push: 0.9, wide: 44, far: 380, speed: 620, r: 92, wave: 200, drop: 4, side: 0.35, k: 1.6, charge: 0.12 },
    // 설화만개 (hunt_lotus.js): every = 몇 번 맞힐 때마다 · r = 꽃의 넓이 · cold = 필 때의 힘 · k = 깨질 때의 힘
    LOTUS: { every: 3, r: 100, cold: 0.3, k: 1.7 },
    // 업화륜 (hunt_wheel.js): r = 도는 넓이 · k = 판에 닿은 적 · floor = 박자마다 안쪽 적 · every = 몇 번째마다 불기둥 · pillar = 불기둥의 힘
    WHEEL: { r: 116, k: 0.9, floor: 0.35, every: 4, pillar: 1.4 },
    // 백팔염주 (hunt_rosary.js): r = 둘레를 도는 넓이 · k = 닿은 적 · wait = 몇 번 맞히면 던질까 · wide = 퍼지는 넓이 · squeeze = 박자마다 조이는 힘 · snap = 마지막에 터지는 힘 · zip = 꾹 누르는 동안 한 알이 한 번 튕길 때 · beat = 정박에 튕길 때(배) · first = 처음에 흩어지는 알 · more = 4분의 1박마다 더 떨어져 나가는 알 · most = 가장 많이 흩어졌을 때 · pile = 한 적에게 한 번에 셈하는 알
    ROSARY: { r: 92, k: 1.25, wait: 4, wide: 125, squeeze: 0.8, snap: 3, zip: 0.16, beat: 1.6, first: 18, more: 5, most: 78, pile: 7 },
    // 천장부 (hunt_scroll.js): half = 두루마리 폭의 반 · k = 타오를 때의 힘 · every = 파란 구슬이 없어도 몇 번 맞히면 펼치나
    SCROLL: { half: 37, k: 2.6, every: 4, gap: 2 },
    // 천뢰 (hunt_dragon.js): aim = 한 박자에 꿰뚫는 적 · k = 꿰뚫는 힘 · r = 벼락이 퍼지는 넓이 · every = 몇 번째마다 포효 · roar = 포효의 힘 · many = 포효에 맞는 적
    DRAGON: { aim: 3, k: 1.08, r: 34, every: 4, roar: 0.72, many: 10 },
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
    PET_ART: { mimi: "bead", yuna: "bolt", nabi: "ice", riri: "fire", sora: "bolt", hwarang: "fire", pangpang: "bolt",
      lw_heukgwi: "bead", lw_garodeung: "bolt", lw_deombul: "bead", lw_geomi: "ice", lw_sigye: "bolt", lw_japangi: "fire", lw_agwi: "fire", lw_kkamagwi: "bolt", lw_jihasil: "ice", lw_hwajang: "ice", lw_dokkaebul: "fire", lw_mongdal: "fire",
      gaksital: "bead", dalgyal: "ice", mukkae: "fire", yageun: "ice", mulgwi: "ice", geuseun: "bead", jangsan: "bolt", gumiho: "fire", heukmu: "bead", dueoksini: "fire", bulgasal: "bolt", heuksaja: "ice" }
  };
})();
