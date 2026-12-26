/**
 * 원귀·악귀 도감 (배틀 상대 → 이기면 정화 → 동료(배틀 파티) + 펫(마을에서 따라다님))
 * - 배틀마다 아직 정화 못 한 원귀가 순서대로 1마리씩 나온다 (battle_spirits.js)
 * - song: 그 원귀의 음원이 나오면 곡 id 를 적는다 → 그 곡으로 싸우면 익스퍼트 난이도
 *   (곡이 없을 때는 쉬운 난이도: 처음 배우는 사람도 이길 수 있게)
 * - 그림: assets/chars/ev_<id>_{full,portrait,front,back,left,right,action,action2}.webp
 *   action = 기술 1, action2 = 기술 2
 * - 진행: localStorage "gangsi_spirits_v1" = { won: [정화한 순서대로 id] }
 * 마을(index.html)과 배틀(battle.html) 둘 다 불러 쓴다. window.GangsiSpirits
 */
(function () {
  var LIST = [
    { id: "gaksital", name: "각시탈 인형귀", color: "#ff5a5a", feel: "burn", skills: ["실 묶기", "인형 저주"], song: "gaksital_smile" },
    { id: "dalgyal", name: "달걀귀신", color: "#b48cff", feel: "sleep", skills: ["거울 저주", "공허 파동"] },
    { id: "mukkae", name: "배달 먹깨비", color: "#ff8a2a", feel: "fire", skills: ["몽둥이 내리치기", "불꽃 한입"] },
    { id: "yageun", name: "야근 처녀귀신", color: "#6fe6ff", feel: "ice", skills: ["원혼의 비명", "머리채 휘두르기"] },
    { id: "mulgwi", name: "장마 물귀신", color: "#4fd2ff", feel: "ice", skills: ["물보라", "우산 찌르기"] },
    { id: "geuseun", name: "골목 그슨대", color: "#7dff4a", feel: "burn", skills: ["그림자 할퀴기", "어둠 솟구침"] },
    { id: "jangsan", name: "장산범", color: "#ff7a8a", feel: "sleep", skills: ["야수 할퀴기", "흉내 포효"] },
    { id: "gumiho", name: "네온 구미호", color: "#ff6ad5", feel: "fire", skills: ["여우불", "꼬리 치기"] },
    { id: "heukmu", name: "흑무당", color: "#c05aff", feel: "burn", skills: ["저주 굿", "부정 파동"] },
    { id: "dueoksini", name: "폭주 두억시니", color: "#ff3a6a", feel: "fire", skills: ["해골 부수기", "광란의 포효"] },
    { id: "bulgasal", name: "불가살이", color: "#ffa23a", feel: "fire", skills: ["쇠 부수기", "쇳물 포효"] },
    { id: "heuksaja", name: "흑사자", color: "#e0303a", feel: "ice", skills: ["쇠사슬 결박", "그림자 베기"] }
  ];
  // 하급 원귀: 대장 원귀의 부하로 3명씩 나온다. 이기면 그중 1명이 정화돼서 동료 (그림 lw_<id>_*)
  var LOWER = [
    { id: "heukgwi", name: "흙귀", color: "#b48a5a", skills: ["삽 내리치기", "땅 울리기"] },
    { id: "garodeung", name: "가로등 원귀", color: "#ffd84a", skills: ["가로등 번쩍", "빛 휘두르기"] },
    { id: "deombul", name: "덤불귀", color: "#7fdc5a", skills: ["가시 채찍", "뿌리 묶기"] },
    { id: "geomi", name: "거미 원귀", color: "#b37aff", skills: ["거미줄", "독 베기"] },
    { id: "sigye", name: "낡은 시계 원귀", color: "#e0b45a", skills: ["시간 베기", "톱니 파동"] },
    { id: "japangi", name: "자판기 원귀", color: "#ff5a4a", skills: ["캔 발사", "동전 폭발"] },
    { id: "agwi", name: "배고픈 아귀", color: "#9aff6a", skills: ["냄비 휘두르기", "허기 돌진"] },
    { id: "kkamagwi", name: "까마귀 원귀", color: "#9a7aff", skills: ["깃털 표창", "그림자 급강하"] },
    { id: "jihasil", name: "지하실 원귀", color: "#c9b8ff", skills: ["쇠사슬 채찍", "녹슨 안개"] },
    { id: "hwajang", name: "화장실 원귀", color: "#ff6a8a", skills: ["빨간 종이 파란 종이", "타일 냉기"] },
    { id: "dokkaebul", name: "도깨비불 원귀", color: "#5aa8ff", skills: ["도깨비불 던지기", "불꽃 방망이"] },
    { id: "mongdal", name: "몽달귀신", color: "#ff4a5a", skills: ["방망이 휘두르기", "원한 불꽃"] }
  ];
  var KEY = "gangsi_spirits_v1";
  var V = "?v=1";

  function load() {
    try {
      var s = JSON.parse(window.localStorage.getItem(KEY) || "null");
      if (s && s.won && s.won.length != null) { s.low = s.low || []; s.order = s.order || [];
        s.won.forEach(function (id) { if (s.order.indexOf("ev_" + id) < 0) s.order.push("ev_" + id); }); // 정화한 대장 원귀 = 모두 동료
        return s;
      }
    } catch (e) {}
    return { won: [], low: [], order: [] };
  }
  function save(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function lowById(id) {
    for (var i = 0; i < LOWER.length; i++) if (LOWER[i].id === id) return LOWER[i];
    return null;
  }
  function byId(id) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i];
    return null;
  }

  window.GangsiSpirits = {
    LIST: LIST,
    byId: byId,
    img: function (id, pose) { return "./assets/chars/ev_" + id + "_" + pose + ".webp" + V; },
    won: function () { return load().won.filter(byId); },
    isWon: function (id) { return load().won.indexOf(id) >= 0; },
    // 정화(이김) = 바로 동료 (마을에서 따라오고 배틀에도 나감)
    purify: function (id) {
      if (!byId(id)) return;
      var s = load();
      if (s.won.indexOf(id) < 0) s.won.push(id);
      if (s.order.indexOf("ev_" + id) < 0) s.order.push("ev_" + id);
      save(s);
    },
    // 하급 원귀가 동료가 될 확률 (이긴 판마다 한 번 굴림). 5% 미만
    PET_CHANCE: 0.04,
    isPet: function (key) { return load().order.indexOf(key) >= 0; },
    LOWER: LOWER,
    lowById: lowById,
    lowImg: function (id, pose) { return "./assets/chars/lw_" + id + "_" + pose + ".webp" + V; },
    // 동료가 된 하급 원귀 (동료가 되면 밤 출몰에서 빠짐)
    lowWon: function () { return load().low.filter(lowById); },
    purifyLow: function (id) { // = 하급 원귀를 동료로
      if (!lowById(id)) return;
      var s = load();
      if (s.low.indexOf(id) < 0) { s.low.push(id); s.order.push("lw_" + id); }
      save(s);
    },
    // 이번 판 부하 3명 (아직 동료가 아닌 하급 원귀를 먼저)
    minions: function () {
      var w = load().low, a = LOWER.filter(function (l) { return w.indexOf(l.id) < 0; }), b = LOWER.filter(function (l) { return w.indexOf(l.id) >= 0; });
      function mix(x) { return x.map(function (v) { return [Math.random(), v]; }).sort(function (p, q) { return p[0] - q[0]; }).map(function (p) { return p[1]; }); }
      return mix(a).concat(mix(b)).slice(0, 3);
    },
    // 마을에서 따라다닐 수 있는 원귀 펫 전부 (얻은 순서 · 누가 따라올지는 메뉴에서 3마리까지) { key: "ev_x" | "lw_y", name }
    pets: function () {
      return load().order.map(function (k) {
        var low = k.indexOf("lw_") === 0, d = low ? lowById(k.slice(3)) : byId(k.slice(3));
        return d ? { key: k, name: d.name } : null;
      }).filter(Boolean);
    },
    // 다음 상대: 아직 정화 못 한 원귀를 순서대로. 다 정화했으면 돌아가며 다시
    next: function () {
      var w = load().won;
      for (var i = 0; i < LIST.length; i++) if (w.indexOf(LIST[i].id) < 0) return LIST[i];
      return LIST[Math.floor(Math.random() * LIST.length)];
    },
    expert: function (sp) { return !!(sp && sp.song); }
  };
})();
