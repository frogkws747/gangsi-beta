/**
 * 명상수련 장비 (hunt_gear) — 드롭 · 합성 · 착용. 저장은 "gangsi_medit_v1" 의 bag = { "부위:등급:단계": 개수 }
 * - 부위 여섯 (무기 · 투구 · 가슴 · 신발 · 반지 · 목걸이). 반지만 둘을 낌 → 모두 일곱 칸
 * - 등급마다 1~5단계. 같은 부위 · 등급 · 단계는 똑같은 물건이라 개수만 셈. 가장 좋은 것을 저절로 낌
 * - 드롭: 단에 따라 한 등급만 나옴 (GRADES 의 at). 단계는 STEP 의 비율로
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
    weapon: { name: "무기", of: ["종이 환영부적", "은박 환영부적", "옥빛 환영부적", "금박 환영부적", "벼락 환영부적", "태극 환영부적"], stat: "atk", desc: "모든 피해", sign: "+", u: "%", val: function (r) { return Math.round(r * (2 + r * 0.1)); }, d: "M6 2h12v20H6zM8 4v16h8V4zM9.500 5.500h5v1.600h-5zM11.200 8h1.600v2h2.200v1.500h-2.200v1.300l2.300 2-1 1.200-1.300-1.200V18.500h-1.600v-3.700l-1.300 1.200-1-1.200 2.300-2v-1.300H9V10h2.200z" },
    helm: { name: "투구", of: ["삼베 두건", "은실 두건", "옥빛 갓", "금테 갓", "벼락 투구", "태극 보관"], stat: "hp", desc: "가장 많은 체력", sign: "+", u: "", val: function (r) { return Math.round(r * (2 + r * 0.05)); }, d: "M11 2h2v4a8 8 0 0 1 7 8v6h-5v-5H9v5H4v-6a8 8 0 0 1 7-8z" },
    chest: { name: "가슴", of: ["삼베 도포", "은실 도포", "옥빛 도포", "금실 도포", "벼락 갑옷", "태극 도포"], stat: "def", desc: "받는 피해", sign: "-", u: "%", val: function (r) { return r; }, d: "M7 3l3 2h4l3-2 5 4-3 4v10H5V11L2 7z" },
    shoes: { name: "신발", of: ["짚신", "은실 가죽신", "옥빛 꽃신", "금실 꽃신", "벼락 장화", "태극 운혜"], stat: "spd", desc: "걷는 빠르기", sign: "+", u: "%", val: function (r) { return r * 0.5; }, d: "M7 3h7v10l7 3v5H6z" },
    ring: { name: "반지", of: ["나무 반지", "은 반지", "옥 반지", "금 반지", "벼락 반지", "태극 반지"], stat: "crit", desc: "치명타 확률", sign: "+", u: "%", n: 2, val: function (r) { return r * 0.5; }, d: "M9 2h6l2 3-3 3a7 7 0 1 1-4 0L7 5zM12 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" },
    neck: { name: "목걸이", of: ["나무구슬 목걸이", "은방울 목걸이", "옥구슬 목걸이", "금방울 목걸이", "벼락 목걸이", "태극 목걸이"], stat: "cd", desc: "치명타 피해", sign: "+", u: "%", val: function (r) { return r * 3; }, d: "M3 3h3c0 6 2 9 6 9s6-3 6-9h3c0 7-2.500 11-6.500 12L16 18l-4 4-4-4 1.500-3C5.500 14 3 10 3 3z" }
  };
  var STEP = [40, 28, 17, 10, 5], NEED = 5, LUCK = [[3, 1], [2, 5], [1, 30]], RATE = { small: 0.025, big: 0.1 };
  var USUAL = [[1, 0], [5, 3.2], [10, 3.8], [20, 4.3], [30, 8.6], [60, 9.6], [100, 14.2], [150, 15], [250, 20], [400, 21], [600, 25.5], [1000, 26.5], [1400, 29]]; // [단, 보통 이만큼(r)] 한 단에 한 번씩 깨며 모이는 대로 조합했을 때를 재어 조금 낮춘 값
  function bag(s) { return s.bag || (s.bag = {}); }
  function rank(g, st) { return g * 5 + st; }
  function zone(n) { var i = GRADES.length - 1; while (GRADES[i].at > n) i--; return i; }
  // 한 부위의 물건들 [등급, 단계] — 좋은 것부터
  function all(s, k) { var b = bag(s), o = [], g, t, i; for (g = GRADES.length - 1; g >= 0; g--) for (t = 5; t > 0; t--) for (i = b[k + ":" + g + ":" + t] || 0; i > 0; i--) o.push([g, t]); return o; }
  function worn(s, k) { return all(s, k).slice(0, KINDS[k].n || 1); }
  function add(s, k, g, t, n) { var b = bag(s), id = k + ":" + g + ":" + t; b[id] = (b[id] || 0) + n; if (b[id] <= 0) delete b[id]; }
  function roll(n) {
    var ks = ["weapon", "helm", "chest", "shoes", "ring", "ring", "neck"], r = Math.random() * 100, t = 0; // 반지는 두 칸이라 두 배로
    while (t < 4 && (r -= STEP[t]) >= 0) t++;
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
  function sum(list) { var o = { atk: 0, hp: 0, def: 0, spd: 0, crit: 0, cd: 0 }; list.forEach(function (x) { o[KINDS[x[0]].stat] += KINDS[x[0]].val(x[1]); }); return o; }
  function title(it) { return AURA[it.s - 1] + " " + KINDS[it.k].of[it.g]; }
  function level(it) { return GRADES[it.g].name + " " + it.s + "단계"; }
  function name(it) { return title(it) + " (" + level(it) + ")"; }
  function tint(g, t) { return '<u style="color:rgb(' + GRADES[g].c + ')">' + t + "</u>"; }
  function power(k, r) { var v = KINDS[k].val(r); return KINDS[k].desc + " " + (v ? KINDS[k].sign : "") + v + KINDS[k].u; }

  H.gear = {
    GRADES: GRADES, KINDS: KINDS, NEED: NEED, zone: zone, roll: roll, worn: worn, all: all, plan: plan, fuse: fuse, name: name, title: title, add: add, rank: rank,
    chance: function (f) { return f.kind === "boss" ? 1 : RATE[f.kind]; },
    // 주움 → 바로 저장. 지금 낀 것보다 좋으면 true
    take: function (it) { var s = V.load(), w = worn(s, it.k), b = w.length < (KINDS[it.k].n || 1) || rank(it.g, it.s) > rank(w[w.length - 1][0], w[w.length - 1][1]); add(s, it.k, it.g, it.s, 1); V.save(s); return b; },
    bonus: function (s) { var l = []; for (var k in KINDS) worn(s, k).forEach(function (x) { l.push([k, rank(x[0], x[1])]); }); return sum(l); },
    // n단까지 온 사람이 보통 끼고 있을 장비 (원귀의 세기를 맞추는 데 씀)
    auto: function (n) { var r = H.gear.usual(n), l = []; for (var k in KINDS) for (var i = 0; i < (KINDS[k].n || 1); i++) l.push([k, r]); return sum(l); },
    usual: function (n) { for (var i = 1; i < USUAL.length && USUAL[i][0] < n; i++); var a = USUAL[i - 1], b = USUAL[Math.min(i, USUAL.length - 1)]; return b === a ? a[1] : a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0]); },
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
          (w.length ? w.map(function (x) { return tint(x[0], title({ k: k, g: x[0], s: x[1] })); }).join(" · ") : "없음") + "<small>" + (w.length ? w.map(function (x) { return level({ g: x[0], s: x[1] }); }).join(" · ") + " · " : "") + K.desc + " " + (v ? K.sign : "") + v + K.u + "</small>" + (left.length ? "<small>" + left.join(" · ") + (Object.keys(cnt).length > 4 ? " …" : "") + "</small>" : "") + "<em>정보 보기 ›</em></span></button>" +
          '<button type="button" data-fuse="' + k + '"' + (p ? "" : " disabled") + ">합성<small>" + (p ? item(k, p).s + "단 5개" : most + "/5개") + "</small></button></div>";
      }
      return '<p class="ht-pt">' + (note || "가장 좋은 것을 저절로 껴요") + "</p>" + '<button type="button" class="ht-auto" data-fuse="all"' + (any ? "" : " disabled") + '>⚡ 자동 합성<small>' + (any ? "5개 모인 것을 한 번에 모두 합성해요" : "똑같은 것이 5개 모이면 할 수 있어요") + "</small></button>" + h + '<p class="ht-tip">똑같은 것 5개로 합성 · 5단계 다음은 <b>다음 등급</b><br />성공 30% 1단 승격 · <b>대성공</b> 5% 2단 승격 · 1% 3단 승격<br />실패하면 재료 4개만 사라지고 본템 1개는 그대로 남아요<br />끼고 있는 것도 재료로 써요 (반지만 낀 둘은 빼고 5개)<br />' +
        GRADES.map(function (x, i) { return '<u style="color:rgb(' + x.c + ')">' + x.name + "</u> " + x.at + (GRADES[i + 1] ? "~" + (GRADES[i + 1].at - 1) : "~" + V.MAX) + "단"; }).join(" · ") + "</p>";
    },
    // 정보창: 지금 낀 것 + 그 부위의 1단계부터 끝까지
    info: function (k) {
      var s = V.load(), K = KINDS[k], w = worn(s, k), b = s.bag || {}, h = "", g, t, it, n, on;
      h = '<button type="button" class="ht-link" data-back="1">← 장비로</button>' + (w.length ? w.map(function (x) {
        it = { k: k, g: x[0], s: x[1] }; var r = rank(x[0], x[1]);
        return '<div class="ht-now"><span class="ht-ic">' + H.gear.icon(k, x[0]) + "</span><div><small>지금 낀 " + K.name + "</small><b>" + tint(x[0], title(it)) + "</b><small>" + level(it) + " · " + power(k, r) + "</small><small>" + (r < GRADES.length * 5 ? "한 단 오르면 " + title(item(k, r + 1)) + " · " + power(k, r + 1) : "가장 높은 단계예요") + "</small></div></div>";
      }).join("") : '<p class="ht-pt">아직 낀 ' + K.name + " 없음</p>");
      for (g = 0; g < GRADES.length; g++) {
        h += "<h4>" + tint(g, GRADES[g].name) + " · " + GRADES[g].at + "~" + (GRADES[g + 1] ? GRADES[g + 1].at - 1 : V.MAX) + "단에서 떨어짐</h4>";
        for (t = 1; t < 6; t++) {
          n = b[k + ":" + g + ":" + t] || 0; on = w.some(function (x) { return x[0] === g && x[1] === t; });
          h += '<div class="ht-item' + (on ? " on" : n ? "" : " no") + '">' + H.gear.icon(k, g) + "<div>" + t + "단계 " + tint(g, title({ k: k, g: g, s: t })) + "<small>" + power(k, rank(g, t)) + "</small></div><i>" + (on ? "착용 중" : "") + (n ? (on ? " · " : "") + n + "개" : "없음") + "</i></div>";
        }
      }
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
