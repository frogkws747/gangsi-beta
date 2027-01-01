/**
 * 명상수련 장비 (hunt_gear) — 드롭 · 합성 · 착용. 저장은 "gangsi_medit_v1" 의 bag = { "부위:등급:단계": 개수 }
 * - 부위 여섯 (무기 · 투구 · 가슴 · 신발 · 반지 · 목걸이). 반지만 둘을 낌 → 모두 일곱 칸
 * - 등급마다 1~5단계. 같은 부위 · 등급 · 단계는 똑같은 물건이라 개수만 셈. 가장 좋은 것을 저절로 낌
 * - 드롭: 단에 따라 한 등급만 나옴 (GRADES 의 at). 단계는 단이 오를수록 높아짐 (CAPS · STEP)
 * - 합성: 똑같은 것(부위 · 등급 · 단계) 5개 = 본템 1 + 재료 4. LUCK 의 확률로 1~3단 승격 (5단계 다음은 다음 등급 1단계), 실패하면 재료만 사라지고 본템은 그대로
 *   끼고 있는 것도 재료로 셈. 반지만 빈 칸이 생기지 않게 낀 둘은 빼고 셈
 */
(function () {
  var H = window.GangsiHunt, V = H.level;
  var GRADES = [
    { name: "노말", at: 1, c: "205,210,220" },
    { name: "레어", at: 20, c: "95,170,255" },
    { name: "에픽", at: 60, c: "190,120,255" },
    { name: "유니크", at: 150, c: "255,190,70" },
    { name: "전설", at: 400, c: "255,95,80" },
    { name: "신화", at: 1000, c: "120,255,225" }
  ];
  // 이름 = 단계의 앞말(AURA) + 등급의 뒷말(of) → 부위 6 × 30 = 180가지가 모두 다름
  var AURA = ["잠든", "눈뜬", "기운 도는", "빛나는", "깨달은"];
  // 값: r = 등급 × 5 + 단계 (1~30)
  var KINDS = {
    weapon: { name: "무기", of: ["종이 환영부적", "은박 환영부적", "옥빛 환영부적", "금박 환영부적", "벼락 환영부적", "태극 환영부적"], stat: "atk", desc: "모든 피해", sign: "+", u: "%", val: function (r) { return r ? Math.round((3 * Math.pow(1.13, r) - 1) * 100) : 0; }, d: "M6 2h12v20H6zM8 4v16h8V4zM9.500 5.500h5v1.600h-5zM11.200 8h1.600v2h2.200v1.500h-2.200v1.300l2.300 2-1 1.200-1.300-1.200V18.500h-1.600v-3.700l-1.300 1.200-1-1.200 2.300-2v-1.300H9V10h2.200z" },
    helm: { name: "투구", of: ["삼베 두건", "은실 두건", "옥빛 갓", "금테 갓", "벼락 투구", "태극 보관"], stat: "hp", desc: "가장 많은 체력", sign: "+", u: "", val: function (r) { return r ? Math.round((1.8 * Math.pow(1.05, r) - 1) * 100) : 0; }, d: "M11 2h2v4a8 8 0 0 1 7 8v6h-5v-5H9v5H4v-6a8 8 0 0 1 7-8z" },
    chest: { name: "가슴", of: ["삼베 도포", "은실 도포", "옥빛 도포", "금실 도포", "벼락 갑옷", "태극 도포"], stat: "def", desc: "받는 피해", sign: "-", u: "%", val: function (r) { return r ? Math.round((24 + r) * 10) / 10 : 0; }, d: "M7 3l3 2h4l3-2 5 4-3 4v10H5V11L2 7z" },
    shoes: { name: "신발", of: ["짚신", "은실 가죽신", "옥빛 꽃신", "금실 꽃신", "벼락 장화", "태극 운혜"], stat: "spd", desc: "걷는 빠르기", sign: "+", u: "%", val: function (r) { return r * 0.5; }, d: "M7 3h7v10l7 3v5H6z" },
    ring: { name: "반지", of: ["나무 반지", "은 반지", "옥 반지", "금 반지", "벼락 반지", "태극 반지"], stat: "crit", desc: "치명타 확률", sign: "+", u: "%", n: 2, val: function (r) { return r * 0.5; }, d: "M9 2h6l2 3-3 3a7 7 0 1 1-4 0L7 5zM12 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" },
    neck: { name: "목걸이", of: ["나무구슬 목걸이", "은방울 목걸이", "옥구슬 목걸이", "금방울 목걸이", "벼락 목걸이", "태극 목걸이"], stat: "cd", desc: "치명타 피해", sign: "+", u: "%", val: function (r) { return r * 3; }, d: "M3 3h3c0 6 2 9 6 9s6-3 6-9h3c0 7-2.500 11-6.500 12L16 18l-4 4-4-4 1.500-3C5.500 14 3 10 3 3z" }
  };
  var STEP = [[100], [60, 40], [55, 30, 15], [45, 30, 17, 8], [30, 25, 20, 15, 10]], // 나오는 가장 높은 단계가 1~5 일 때의 비율(%)
    NEED = 5, LUCK = [[3, 1], [2, 5], [1, 30]], RATE = { small: 0.0075, big: 0.1 };
  // 드롭: 한 등급 안에서 단이 오를수록 높은 단계가 나오고 더 자주 떨어짐. t = 그 등급에서 얼마나 왔나 (0~1)
  //   노말이면 1단부터 1단계만 · 5단부터 2단계 · 10단부터 3단계 · 14단부터 4단계 · 18단부터 5단계까지. 다른 등급도 같은 비율
  var CAPS = [0.2, 0.47, 0.68, 0.89];
  function span(n) { var g = zone(n), a = GRADES[g].at, b = GRADES[g + 1] ? GRADES[g + 1].at : V.MAX; return Math.min(1, (n - a) / (b - a)); }
  function best(n) { var t = span(n), c = 1; CAPS.forEach(function (x) { if (t >= x) c++; }); return c; } // 그 단에서 나오는 가장 높은 단계
  function often(n) { return 0.4 + 0.6 * span(n); }
  // 그 단을 깨는 데 필요한 장비 r = 앞 단까지에서 모을 수 있는 만큼. 커트라인 = 등급이 바뀌는 단(20 · 60 · 150 · 400 · 1000): 앞 등급이 모두 5단계 [t, 단계]
  var SHAPE = [[0, 1], [0.2, 1.3], [0.27, 1.8], [0.47, 2.4], [0.53, 2.8], [0.68, 3.3], [0.74, 3.8], [0.89, 4.3], [1, 5]];
  function bag(s) { return s.bag || (s.bag = {}); }
  function rank(g, st) { return g * 5 + st; }
  function zone(n) { var i = GRADES.length - 1; while (GRADES[i].at > n) i--; return i; }
  // 한 부위의 물건들 [등급, 단계] — 좋은 것부터
  function all(s, k) { var b = bag(s), o = [], g, t, i; for (g = GRADES.length - 1; g >= 0; g--) for (t = 5; t > 0; t--) for (i = b[k + ":" + g + ":" + t] || 0; i > 0; i--) o.push([g, t]); return o; }
  function worn(s, k) { return all(s, k).slice(0, KINDS[k].n || 1); }
  function add(s, k, g, t, n) { var b = bag(s), id = k + ":" + g + ":" + t; b[id] = (b[id] || 0) + n; if (FORGE[k]) (s.seen || (s.seen = {}))[id] = 1; if (b[id] <= 0) delete b[id]; }
  function roll(n) {
    var ks = ["weapon", "helm", "chest", "shoes", "ring", "ring", "neck"], r = Math.random() * 100, t = 0, P = STEP[best(n) - 1]; // 반지는 두 칸이라 두 배로
    while (t < P.length - 1 && (r -= P[t]) >= 0) t++;
    return { k: ks[Math.floor(Math.random() * ks.length)], g: zone(n), s: t + 1 };
  }
  // 합성할 수 있는 것 가운데 가장 낮은 것의 값 r (1~29). 없으면 0
  function stock(s, k) { return KINDS[k].n ? all(s, k).slice(KINDS[k].n) : all(s, k); }
  function plan(s, k) {
    var n = {}, r; stock(s, k).forEach(function (x) { var i = rank(x[0], x[1]); n[i] = (n[i] || 0) + 1; });
    for (r = 1; r < GRADES.length * 5; r++) if (n[r] >= NEED) return r;
    return 0;
  }
  function item(k, r) { var g = Math.ceil(r / 5) - 1; return { k: k, g: g, s: r - g * 5 }; }
  function fuse(s, k) {
    var r = plan(s, k), a, b, d = Math.random() * 100, up = 0, i; if (!r) return null;
    for (i = 0; i < LUCK.length; i++) if ((d -= LUCK[i][1]) < 0) { up = LUCK[i][0]; break; }
    a = item(k, r); b = item(k, Math.min(GRADES.length * 5, r + up));
    add(s, k, a.g, a.s, -NEED); add(s, k, b.g, b.s, 1); b.up = up; b.grade = b.g > a.g; return b;
  }
  // 강화: 무기 · 투구 · 가슴 · 신발을 30가지씩 저마다 +20강까지 (신화는 끝없이). 얻어 본 것이면 끼지 않아도 힘이 됨 (합성으로 없어져도 그대로)
  //   강화 하나 = 명성 PRICE = +(등급 번호): 노말 1 · 레어 2 · 에픽 3 · 유니크 4 · 전설 5 · 신화 6. 무기 = 공격(%) · 투구와 신발 = 체력 · 가슴 = 방어력 (받는 피해 ÷ (1 + 방어력/100))
  //   커트라인: 등급이 끝나는 단에서 그 등급 1~5단계 네 부위(20가지)가 모두 CUT 강 (노말 · 레어 10 · 에픽 15 · 유니크부터 20)
  //   저장은 forge = { "부위:등급:단계": 강 }, seen = { "부위:등급:단계": 1 }
  var TOP = 20, CUT = [10, 10, 15, 20, 20, 20], FORGE = { weapon: "atk", helm: "hp", chest: "def", shoes: "hp" }, FN = { atk: ["공격", "%"], hp: ["체력", ""], def: ["방어력", ""] };
  // 신화만 끝없이: 21강부터는 확률이고 명성도 많이 듦. 실패하면 명성만 사라지고 강은 그대로
  //   21~30강 30% 명성 2만 · 31~40강 25% 3만 · 41~50강 20% 4만 … 71강부터 5%, 명성은 10강마다 1만씩 계속 비싸짐
  var MYTH = 5, PRICE = [10, 40, 120, 500, 3000, 10000];
  function top(g) { return g === MYTH ? Infinity : TOP; }
  function step10(v) { return Math.floor((v - TOP) / 10); }
  function odds(v, g) { return (g === undefined || g === MYTH) && v >= TOP ? Math.max(5, 30 - step10(v) * 5) : 100; }
  function price(g, v) { return g === MYTH && v >= TOP ? PRICE[g] * (2 + step10(v)) : PRICE[g]; } // 강화 한 번에 드는 명성
  function plus(s, k, g, t) { return (s.forge && s.forge[k + ":" + g + ":" + t]) || 0; }
  function seen(s, k, g, t) { var i = k + ":" + g + ":" + t; return !!((s.seen && s.seen[i]) || plus(s, k, g, t) || (s.bag && s.bag[i])); }
  function forged(s) { var o = { atk: 0, hp: 0, def: 0 }, i, p; for (i in s.forge || {}) { p = i.split(":"); o[FORGE[p[0]]] += s.forge[i] * (+p[1] + 1); } return o; }
  // n단에 필요한 강 (등급 g 의 20가지 평균)
  function cut(g, n) { var a = Math.max(1, GRADES[g].at), b = GRADES[g + 1] ? GRADES[g + 1].at : V.MAX; return CUT[g] * Math.pow(Math.max(0, Math.min(1, (n - a) / (b - a))), 1.3); }
  function forgeBtns(s, k, g, t) {
    var n = plus(s, k, g, t), c = price(g, n), off = !seen(s, k, g, t) || n >= top(g) || s.pt < c, to = n < CUT[g] ? CUT[g] : TOP, id = ' data-forge="' + k + ":" + g + ":" + t + '" data-n="', dis = off ? " disabled" : "";
    if (g === MYTH && n >= TOP) return '<button type="button"' + id + '1"' + dis + ">" + odds(n) + "%<small>명성 " + V.num(c) + '</small></button><button type="button"' + id + '10"' + dis + ">10번<small>연속</small></button>";
    return '<button type="button"' + id + '1"' + dis + '>강화<small>명성 ' + V.num(c) + '</small></button><button type="button"' + id + (to - n) + '"' + dis + ">" + (n >= TOP ? "끝" : to + "강") + "<small>" + (off ? "-" : "명성 " + V.num(Math.min(to - n, Math.floor(s.pt / c)) * c)) + "</small></button>";
  }
  function sum(list) { var o = { atk: 0, hp: 0, def: 0, spd: 0, crit: 0, cd: 0, forge: { atk: 0, hp: 0, def: 0 } }; list.forEach(function (x) { o[KINDS[x[0]].stat] += KINDS[x[0]].val(x[1]); }); return o; }
  function title(it) { return AURA[it.s - 1] + " " + KINDS[it.k].of[it.g]; }
  function level(it) { return GRADES[it.g].name + " " + it.s + "단계"; }
  function name(it) { return title(it) + " (" + level(it) + ")"; }
  function tint(g, t) { return '<u style="color:rgb(' + GRADES[g].c + ')">' + t + "</u>"; }
  function power(k, r) { var v = KINDS[k].val(r); return KINDS[k].desc + " " + (v ? KINDS[k].sign : "") + v + KINDS[k].u; }
  function power2(f) { return "공격 +" + f.atk + "% · 체력 +" + f.hp + " · 방어력 +" + f.def; }

  H.gear = {
    GRADES: GRADES, KINDS: KINDS, NEED: NEED, zone: zone, roll: roll, worn: worn, all: all, plan: plan, fuse: fuse, name: name, title: title, add: add, rank: rank,
    chance: function (f, n) { return H.test2.on ? 0 : f.kind === "boss" ? 1 : H.W && H.W.st.drop ? H.W.st.drop[f.kind] || 0 : RATE[f.kind] * often(n); },
    best: best, often: often,
    drops: function (n) { var c = best(n); return GRADES[zone(n)].name + " " + (c > 1 ? "1~" : "") + c + "단계 장비"; },
    // 주움 → 그 판이 끝날 때까지 맡아 둠 (저장의 hold. 도중에 나가거나 꺼져도 다음에 열 때 진 것으로 정산). 지금 낀 것보다 좋으면 true
    take: function (it) { var s = V.load(), w = worn(s, it.k), b = w.length < (KINDS[it.k].n || 1) || rank(it.g, it.s) > rank(w[w.length - 1][0], w[w.length - 1][1]); (s.hold || (s.hold = [])).push([it.k, it.g, it.s]); V.save(s); return b; },
    // 맡아 둔 것 정산: 이기면 모두, 지면 5개마다 3개 반납 (좋은 것부터 남김). 돌려주는 값 = { all: 주운 수, kept: 남은 것들 }
    settle: function (win, back) { // back = 지면 5개마다 몇 개를 반납하나 (보통 3)
      var s = V.load(), l = (s.hold || []).sort(function (a, b) { return rank(b[1], b[2]) - rank(a[1], a[2]); }), kept = win ? l : l.slice(0, l.length - Math.floor(l.length * (back === undefined ? 3 : back) / 5));
      if (!s.hold) return { all: 0, kept: [] }; kept.forEach(function (x) { add(s, x[0], x[1], x[2], 1); }); delete s.hold; V.save(s); return { all: l.length, kept: kept };
    },
    forged: forged,
    // n번 강화 (명성이 되는 만큼. 신화 21강부터는 확률). 돌려주는 값 = { up: 오른 강, fail: 실패, paid: 쓴 명성 }
    forge: function (id, n) {
      var s = V.load(), p = id.split(":"), g = +p[1], v = plus(s, p[0], g, p[2]), o = { up: 0, fail: 0, paid: 0 }, c; if (!seen(s, p[0], g, p[2])) return o;
      while (n-- > 0 && v < top(g) && s.pt >= (c = price(g, v))) { s.pt -= c; o.paid += c; if (Math.random() * 100 < odds(v, g)) { v++; o.up++; } else o.fail++; }
      if (o.paid) { if (v) (s.forge || (s.forge = {}))[id] = v; V.save(s); } return o;
    },
    // 고루 강화: 가진 명성으로 꼭 성공하는 강화만 (신화 21강부터는 안 함). 낮은 등급부터 커트라인까지 고루 → 남으면 낮은 등급부터 20강까지
    //   돌려주는 값 = { n: 강화 수, paid: 명성 }. dry = 셈만 하고 저장은 안 함
    even: function (dry) {
      var s = V.load(), o = { n: 0, paid: 0 }, f = s.forge || (s.forge = {});
      [CUT, null].forEach(function (lim) { for (var g = 0; g < GRADES.length; g++) {
        var c = price(g), L = [], k, t, m = lim ? lim[g] : TOP; for (k in FORGE) for (t = 1; t < 6; t++) if (seen(s, k, g, t)) L.push(k + ":" + g + ":" + t);
        for (var v = 0; v < m && s.pt >= c; v++) L.forEach(function (id) { if ((f[id] || 0) === v && s.pt >= c) { f[id] = v + 1; s.pt -= c; o.n++; o.paid += c; } });
      } });
      if (o.n && !dry) V.save(s); return o;
    },
    evenBtn: function () { var e = H.gear.even(true); return '<button type="button" class="ht-auto" data-even="gear"' + (e.n ? "" : " disabled") + ">⚡ 고루 강화<small>" + (e.n ? "명성 " + V.num(e.paid) + " → 강화 " + e.n + "번" : "지금 할 수 있는 강화 없음") + "</small></button>"; },
    // v강까지 올리는 데 든 명성 (실패한 몫은 빼고)
    paid: function (g, v) { var o = 0; for (var i = 0; i < v; i++) o += price(g, i); return o; },
    price: price,
    // 지금 명성으로 꼭 성공하는 강화(20강까지)를 할 것이 있나
    canForge: function (s) { for (var k in FORGE) for (var g = 0; g < GRADES.length && price(g) <= s.pt; g++) for (var t = 1; t < 6; t++) if (plus(s, k, g, t) < TOP && seen(s, k, g, t)) return true; return false; },
    // n단의 커트라인만큼 강화한 사람 (m = 그 몇 배) → { cost: 명성, forge: 힘 }
    forgeAuto: function (n, m) { var o = { cost: 0, forge: { atk: 0, hp: 0, def: 0 } }; for (var g = 0; g < GRADES.length; g++) for (var k in FORGE) { var c = 5 * cut(g, n) * (m === undefined ? 1 : m); o.cost += c * price(g); o.forge[FORGE[k]] += c * (g + 1); } return o; },
    // 시작 화면에 보여 줄 강화 커트라인: 모자란 첫 등급 (다 되었으면 마지막 등급) → { g, have, need }. 필요 없으면 null
    forgeCheck: function (n) {
      var s = V.load(), r = null; for (var g = 0; g < GRADES.length; g++) { var c = Math.round(cut(g, n) * 10) / 10, h = 0; if (c < 0.5) continue;
        for (var k in FORGE) for (var t = 1; t < 6; t++) h += Math.min(CUT[g], plus(s, k, g, t)) / 20; r = { g: g, have: Math.floor(h * 10 + 1e-6) / 10, need: c }; if (r.have < c) break; } return r;
    },
    bonus: function (s) { var l = []; for (var k in KINDS) worn(s, k).forEach(function (x) { l.push([k, rank(x[0], x[1])]); }); l = sum(l); l.forge = forged(s); return l; },
    // n단에 필요한 장비를 낀 사람 (원귀의 세기를 맞추는 데 씀)
    auto: function (n) { return H.gear.flat(H.gear.need(n)); },
    flat: function (r) { var l = []; for (var k in KINDS) for (var i = 0; i < (KINDS[k].n || 1); i++) l.push([k, r]); return sum(l); },
    need: function (n) {
      if (n <= 1) return 0; var g = zone(n - 1), a = GRADES[g].at, b = GRADES[g + 1] ? GRADES[g + 1].at : V.MAX, t = (n - a) / (b - a), i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < t) i++;
      var p = SHAPE[i - 1], q = SHAPE[i]; return g * 5 + p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0]);
    },
    // 일곱 칸의 평균 (빈 칸은 0)
    mean: function (s) { var t = 0, k; for (k in KINDS) worn(s, k).forEach(function (x) { t += rank(x[0], x[1]); }); return t / 7; },
    label: function (r) { r = Math.min(GRADES.length * 5, Math.max(0, Math.round(r))); var it = item("weapon", r); return r ? tint(it.g, level(it)) : "없음"; },
    icon: function (k, g) { return '<svg viewBox="0 0 24 24" style="color:rgb(' + (g < 0 ? "90,84,110" : GRADES[g].c) + ')"><path fill="currentColor" fill-rule="evenodd" d="' + KINDS[k].d + '"/></svg>'; },
    // 장비 화면 (note = 방금 합성한 결과)
    sheet: function (note) {
      var s = V.load(), h = "", k, any = false;
      for (k in KINDS) {
        var K = KINDS[k], w = worn(s, k), p = plan(s, k), cnt = {}, left = [], v = 0, most = 0;
        stock(s, k).forEach(function (x) { var i = rank(x[0], x[1]); cnt[i] = (cnt[i] || 0) + 1; if (rank(x[0], x[1]) < GRADES.length * 5) most = Math.max(most, cnt[i]); });
        Object.keys(cnt).map(Number).sort(function (a, b) { return b - a; }).slice(0, 4).forEach(function (i) { var g = Math.ceil(i / 5) - 1; left.push('<u style="color:rgb(' + GRADES[g].c + ')">' + GRADES[g].name + " " + (i - g * 5) + "단 " + cnt[i] + "개</u>"); }); // 좋은 것부터 네 가지까지만
        w.forEach(function (x) { v += K.val(rank(x[0], x[1])); }); if (p) any = true;
        h += '<div class="ht-gear"><button type="button" class="ht-open" data-info="' + k + '"><span class="ht-ic">' + (w.length ? w : [[-1]]).map(function (x) { return H.gear.icon(k, x[0]); }).join("") + "</span><span><b>" + K.name + "</b> " +
          (w.length ? w.map(function (x) { return tint(x[0], (plus(s, k, x[0], x[1]) ? "+" + plus(s, k, x[0], x[1]) + " " : "") + title({ k: k, g: x[0], s: x[1] })); }).join(" · ") : "없음") + "<small>" + (w.length ? w.map(function (x) { return level({ g: x[0], s: x[1] }); }).join(" · ") + " · " : "") + K.desc + " " + (v ? K.sign : "") + v + K.u + "</small>" + (left.length ? "<small>" + left.join(" · ") + (Object.keys(cnt).length > 4 ? " …" : "") + "</small>" : "") + "<em>정보 보기 ›</em></span></button>" +
          '<button type="button" data-fuse="' + k + '"' + (p ? "" : " disabled") + ">합성<small>" + (p ? item(k, p).s + "단 5개" : most + "/5개") + "</small></button></div>";
      }
      return '<p class="ht-pt">' + (note || "가장 좋은 것을 저절로 껴요") + "</p>" + '<div class="ht-duo"><button type="button" class="ht-auto" data-fuse="all"' + (any ? "" : " disabled") + '>⚡ 자동 합성<small>' + (any ? "5개 모인 것을 한 번에" : "똑같은 것 5개부터") + "</small></button>" + H.gear.evenBtn() + "</div>" + '<button type="button" class="ht-stat ht-fbtn' + (H.gear.canForge(s) ? " on" : "") + '" data-info="weapon">🔥 무기 · 방어구 강화 · 명성 ' + V.num(s.pt) + '<small>' + power2(forged(s)) + "</small></button>" + h + '<p class="ht-tip">똑같은 것 5개로 합성 · 5단계 다음은 <b>다음 등급</b><br />성공 30% 1단 승격 · <b>대성공</b> 5% 2단 승격 · 1% 3단 승격<br />실패하면 재료 4개만 사라지고 본템 1개는 그대로 남아요<br />끼고 있는 것도 재료로 써요 (반지만 낀 둘은 빼고 5개)<br />' +
        GRADES.map(function (x, i) { return '<u style="color:rgb(' + x.c + ')">' + x.name + "</u> " + x.at + (GRADES[i + 1] ? "~" + (GRADES[i + 1].at - 1) : "~" + V.MAX) + "단"; }).join(" · ") + "</p>";
    },
    // 정보창: 지금 낀 것 + 그 부위의 1단계부터 끝까지
    info: function (k, note) {
      var s = V.load(), K = KINDS[k], w = worn(s, k), b = s.bag || {}, W = FORGE[k], U = W && FN[W], fv, h = "", g, t, it, n, on;
      h = '<button type="button" class="ht-link" data-back="1">← 장비로</button>' + (note ? '<p class="ht-pt ht-note">' + note + "</p>" : "") + (W ? '<p class="ht-tabs">' + Object.keys(FORGE).map(function (x) { return '<button type="button" data-info="' + x + '"' + (x === k ? ' class="on"' : "") + ">" + KINDS[x].name + "</button>"; }).join("") + "</p>" : "") + (w.length ? w.map(function (x) {
        it = { k: k, g: x[0], s: x[1] }; var r = rank(x[0], x[1]);
        return '<div class="ht-now"><span class="ht-ic">' + H.gear.icon(k, x[0]) + "</span><div><small>지금 낀 " + K.name + "</small><b>" + tint(x[0], title(it)) + "</b><small>" + level(it) + " · " + power(k, r) + "</small><small>" + (r < GRADES.length * 5 ? "한 단 오르면 " + title(item(k, r + 1)) + " · " + power(k, r + 1) : "가장 높은 단계예요") + "</small></div></div>";
      }).join("") : '<p class="ht-pt">아직 낀 ' + K.name + " 없음</p>");
      if (W) h += '<p class="ht-tip">하나하나 +20강까지 · <b>신화는 끝없이</b><br />강화 1번에 드는 명성: ' + GRADES.map(function (x, i) { return x.name + " " + V.num(PRICE[i]); }).join(" · ") + '<br />신화 21강부터는 확률 (30%에서 점점 낮아져 5%) · 명성도 2만부터 점점 비싸져요. 실패하면 명성만 사라지고 강은 그대로예요<br />남은 명성 <b>' + V.num(s.pt) + "</b><br />한 번 얻은 것은 끼지 않아도, 합성으로 없어져도 강화한 힘이 그대로예요<br /><b>커트라인</b> 등급이 끝나는 단에서 그 등급 1~5단계 무기 · 투구 · 가슴 · 신발이 모두 노말 · 레어 10강, 에픽 15강, 유니크부터 20강<br />지금 강화로 <b>" + power2(forged(s)) + "</b></p>";
      for (g = 0; g < GRADES.length; g++) {
        h += "<h4>" + tint(g, GRADES[g].name) + " · " + GRADES[g].at + "~" + (GRADES[g + 1] ? GRADES[g + 1].at - 1 : V.MAX) + "단에서 떨어짐" + (W ? " · 강화마다 " + U[0] + " +" + (g + 1) + U[1] + " · 명성 " + V.num(price(g)) : "") + "</h4>";
        for (t = 1; t < 6; t++) {
          n = b[k + ":" + g + ":" + t] || 0; on = w.some(function (x) { return x[0] === g && x[1] === t; }); fv = plus(s, k, g, t);
          h += '<div class="ht-item' + (on ? " on" : n || (W && seen(s, k, g, t)) ? "" : " no") + '">' + H.gear.icon(k, g) + "<div>" + t + "단계 " + tint(g, (fv ? "+" + fv + " " : "") + title({ k: k, g: g, s: t })) + "<small>" + power(k, rank(g, t)) + (fv ? " · 강화로 " + U[0] + " +" + fv * (g + 1) + U[1] : "") + (W ? " · " + (on ? "착용 중 " : "") + n + "개" : "") + "</small></div>" + (W ? forgeBtns(s, k, g, t) : "<i>" + (on ? "착용 중" : "") + (n ? (on ? " · " : "") + n + "개" : "없음") + "</i>") + "</div>";
        }
      }
      var sp = W ? V.spent(s).pt : 0; if (sp) h += '<button type="button" class="ht-stat ht-reset" data-reset="pt" data-kind="' + k + '" data-sum="' + sp + '">↺ 강화에 쓴 명성 ' + V.num(sp) + " 모두 돌려받기</button>";
      return h;
    },
    // 합성: 한 부위 한 번, 또는 "all" = 자동 합성 (더 올릴 것이 없을 때까지, 5단계 5개의 다음 등급 도전도 함께). 돌려주는 값 = 알림 글
    press: function (k) {
      var s = V.load(), got = [], r, x, n = [0, 0, 0, 0], grade = 0;
      if (k !== "all") { r = fuse(s, k); if (r) got.push(r); } else for (x in KINDS) while ((r = fuse(s, x))) got.push(r);
      if (!got.length) return null; V.save(s); r = got[0];
      got.forEach(function (o) { n[o.up]++; if (o.grade) grade++; });
      var big = n[2] + n[3], it = '<b style="color:rgb(' + GRADES[r.g].c + ')">' + name(r) + "</b>";
      return { big: big, up: big + n[1], text: got.length > 1 ? "합성 " + got.length + "번 · 성공 " + n[1] + (big ? " · <b>대성공 " + big + "</b>" : "") + " · 실패 " + n[0] + (grade ? " · 등급 상승 " + grade : "") : r.up > 1 ? "✨ 대성공! " + r.up + "단 승격 " + it : r.up ? "성공! " + it : "실패… 본템은 그대로 " + it };
    }
  };
})();
