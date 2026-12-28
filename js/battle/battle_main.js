/**
 * 부적 대전 — 화면 연결 (battle v3)
 * - stage_main.js 의 리듬게임을 그대로 쓰고, S.arena 로 강시 춤 화면 대신 줄다리기 전장을 끼운다
 * - 시작 화면: 메인 음악(LP 소장) · 내 파티(자기 곡 표시) · 시작 느낌
 * - 배틀 중: LP판 줄로 느낌을 계속 바꿈 (battle_feel.js). 상대(AI)도 상황 따라 느낌을 바꿈
 * - 마을 라이벌전(?from=village): 백도사와 첫 대결 → 결과를 들고 마을로
 * stage_main.js 보다 먼저 불러온다
 */
(function () {
  var L = window.GangsiLab;
  var S = L.stage;
  var B = S.battle;
  function $(id) { return document.getElementById(id); }

  // 메인 음악이 실제 곡(나비 곡 등)이면 그 곡으로 싸운다 (stage_main.js 가 곡을 읽기 전에 바꿔 둠)
  (function () {
    try {
      var sv = JSON.parse(window.localStorage.getItem("gangsi_battle_setup_v2") || "null");
      var tr = sv && sv.main && B.track(sv.main);
      if (tr && tr.song && S.SONGS[tr.song] && !new URLSearchParams(window.location.search).get("song")) S.SONG = S.SONGS[tr.song];
    } catch (e) {}
  })();

  S.layout.fieldShare = 0.6; // 가로 화면: 전장 60% · 부적판 40%
  // 배틀에서는 네온 배경 영상 · 댄스 클립을 쓰지 않는다 (전장이 대신)
  S.SONG.backgrounds = [];
  S.neon.update = function () {};
  S.neon.draw = function () {};

  var params = new URLSearchParams(window.location.search);
  var fromVillage = params.get("from") === "village";
  var fromField = params.get("from") === "field"; // 밤에 마을·산에서 원귀를 만나 시작한 배틀
  // 고를 수 있는 동료 = 얻은 동료만 (마을에서 따라오는 동료와 똑같음). 파티는 4명까지, 빈자리는 이단의 부적이 채움
  //   (예전 동료 고달배·원귀 둘·강시 크루 12명은 나중에 다시 넣을 수 있게 UNITS 에 남겨 둠)
  var G = window.GangsiSpirits;
  if (L.rewards) try { L.rewards.check(); } catch (e) {}
  var ROSTER = [["mimi", "mimi"], ["yuna", "yuna"], ["nabi", "pet_nabi"], ["riri", "pet_riri"], ["sora", "pet_sora"], ["hwarang", "pet_hwarang"], ["pangpang", "pet_pangpang"]] // 퀘스트 동료 [이름, 보상]
    .filter(function (q) { return L.rewards && L.rewards.has(q[1]); }).map(function (q) { return q[0]; });
  if (G) ROSTER = ROSTER.concat(G.won(), G.lowWon().map(function (id) { return "lw_" + id; }));
  B.TRACKS.forEach(function (tr) {
    if (tr.needReward && L.rewards && L.rewards.has(tr.needReward)) tr.locked = false;
    if (tr.song && S.SONGS[tr.song] && L.rewards && L.rewards.allSongs && L.rewards.allSongs()) tr.locked = false; // 테스트 서버 전곡
  });
  ROSTER = ROSTER.filter(function (id) { return B.UNITS[id]; });
  var SP = B.spirit; // 이번 상대 원귀 (마을 라이벌전이면 없음)
  var PARTY_SIZE = 4;
  var MY_POOL = [];
  var AI_POOL = B.spiritMinions || ["e_wander", "e_red", "e_shadow"]; // 원귀전이면 하급 원귀 3명이 부하
  var AI_PLAN = { 1: "ice", 2: "burn", 3: "fire" }; // 상대가 페이즈 시작에 고르는 느낌
  if (B.spirit) AI_PLAN[1] = B.spirit.feel;
  var KEY = "gangsi_battle_setup_v2";
  var setup = { main: "ga", feel: "fire" };
  try {
    var saved = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (saved && saved.main) setup = saved;
  } catch (e) {}
  setup.main = B.track(setup.main).id; // 목록에서 빠진 곡이 저장돼 있으면 첫 곡으로
  // 저장된 파티에서 얻은 동료만 남기고, 자리가 비면 다른 동료로 채움
  function fillParty() { ROSTER.forEach(function (u) { if (MY_POOL.length < PARTY_SIZE && MY_POOL.indexOf(u) < 0 && u !== B.spiritLow) MY_POOL.push(u); }); }
  (Array.isArray(setup.party) ? setup.party : []).forEach(function (u) { if (ROSTER.indexOf(u) >= 0 && MY_POOL.indexOf(u) < 0 && MY_POOL.length < PARTY_SIZE) MY_POOL.push(u); });
  fillParty();
  function battlePool() { var p = MY_POOL.slice(); while (p.length < PARTY_SIZE) p.push("idan_paper"); return p; }
  setup.party = MY_POOL;
  // 만난 하급 원귀가 내 파티에 있으면 다른 동료로 바꿔 끼움 (상대 쪽에 서야 하니까)
  function freeLow() {
    if (!B.spiritLow || MY_POOL.indexOf(B.spiritLow) < 0) return;
    MY_POOL.splice(MY_POOL.indexOf(B.spiritLow), 1);
    fillParty();
  }
  freeLow();

  if (fromVillage) {
    $("battle-title").innerHTML = '<img src="./assets/chars/baek_portrait.webp" alt="" style="width:64px;height:64px;vertical-align:middle;' +
      'border-radius:50%;background:#1b1426;margin-right:8px">백도사와 첫 대결!'; // 배너의 빈 동그라미 틀에 백도사 얼굴
    $("battle-sub").textContent = "모산리 길목을 막은 라이벌 백도사 · 이기면 마을 길이 열려요";
  }

  // ---------- 시작 화면 ----------
  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(setup)); } catch (err) {} }

  // 시작 화면: 고른 4명만 크게 + 레벨업 버튼, 바꾸기는 아래에서 올라오는 창에서
  function card(u, big) {
    var info = B.UNITS[u], tr = B.track(info.theme), pick = MY_POOL.indexOf(u);
    var fan = pick >= 0 && tr.id === setup.main, G = B.growth, lv = G ? G.lv(u) : 1;
    var face = info.icon ? '<span class="face" style="background-image:url(' + info.icon + ')"></span>'
      : '<span class="face ghost" style="--c:' + info.color + '"></span>';
    var up = "";
    if (big && G) {
      var can = window.GangsiGrowth.can(u);
      up = '<span class="up' + (can ? " can" : "") + '" data-up="' + u + '">' + (can ? "레벨업 ▲" : "정보") + "</span>"; // 누르면 정보창 (pet_info.js)
    }
    return '<button class="party-card fc' + (pick >= 0 ? " on" : "") + (pick === 0 ? " lead" : "") + (fan ? " fan-on" : "") + '" data-id="' + u + '">' +
      (pick >= 0 ? "<i>" + (pick + 1) + "</i>" : "") + '<em class="lv">Lv.' + lv + "</em>" + face + '<b' + (info.name.length > 4 ? ' class="long"' : "") + ">" + (B.role ? B.ROLE_ICON[B.role(u)] : "") + info.name + "</b>" +
      (big ? up : "<small>♪ " + tr.title + "</small>") + "</button>";
  }
  function render() {
    var main = B.track(setup.main);
    $("party-list").innerHTML = MY_POOL.map(function (u) { return card(u, true); }).join("") +
      new Array(PARTY_SIZE - MY_POOL.length + 1).join('<div class="party-card fc empty"><span class="face"></span><b>빈자리</b><small>이단의 부적</small></div>') +
      '<button class="party-edit" id="btn-party-edit">교체</button>';
    $("party-all").innerHTML = MY_POOL.concat(ROSTER.filter(function (u) { return MY_POOL.indexOf(u) < 0 && u !== B.spiritLow; }))
      .map(function (u) { return card(u, false); }).join("") +
      '<p class="party-tip">' + (ROSTER.length ? "" : "아직 동료가 없어요. ") + "동료는 마을 퀘스트를 깨거나, 대장 원귀를 이기거나, 하급 원귀를 이길 때 4% 확률로 얻어요</p>";
    var g = B.growth ? B.growth.get() : null;
    var hr = window.GangsiHero ? window.GangsiHero.get() : null;
    $("ess-count").textContent = (hr ? "Lv." + hr.lv + "  " : "") + (g ? "하급 " + g.low + "  대장 " + g.boss : "");
    // 잠긴 곡 수: 곡 파일이 있는 동료 곡만 센다 (아직 없는 곡 자리는 안내하지 않음)
    var open = B.TRACKS.filter(function (tr) { return !tr.locked; }), locked = B.TRACKS.filter(function (tr) { return tr.locked && tr.song; }).length;
    $("main-pick").innerHTML = open.map(function (tr) {
      return '<button class="main-lp' + (tr.id === setup.main ? " on" : "") + '" data-id="' + tr.id + '"><span class="disc"></span><b>' +
        tr.title + "</b></button>";
    }).join("") + (locked ? '<span class="main-lock">' + locked + "곡 · 동료 곡을 구하면 열려요</span>" : "");
    $("feel-pick").innerHTML = B.FEELS.map(function (id) {
      var e = B.ELEMENTS[id];
      return '<button class="feel-chip' + (setup.feel === id ? " on" : "") + '" data-el="' + id + '" style="--c:' + e.color + '">' +
        e.icon + " " + e.feel + "</button>";
    }).join("");
    var fe = B.ELEMENTS[setup.feel];
    $("feel-desc").textContent = fe ? fe.name + " · " + fe.desc : "";
    var fans = MY_POOL.filter(function (u) { return B.UNITS[u].theme === main.id; });
    $("synergy-note").textContent = fans.length
      ? "음악 시너지 " + fans.length + "명 · 공격 +" + Math.min(2, fans.length) * 20 + "%"
      : "음악이 파티 동료의 마음에서 나온 곡이면 시너지가 생겨요";
    $("team-note").innerHTML = B.teamCombo(MY_POOL).map(function (c) { return "<b>" + c.name + "</b> " + c.desc; }).join(" · ") || "아직 없음 (전투 방법에서 볼 수 있어요)";
  }
  B.lobbyRender = render;
  $("main-pick").addEventListener("click", function (e) {
    var b = e.target.closest(".main-lp");
    if (!b || b.disabled) return;
    setup.main = b.dataset.id;
    save();
    var tr = B.track(setup.main);
    if (tr.song && tr.song !== S.SONG.id) return window.location.reload(); // 곡이 바뀌면 새로 불러옴
    render();
  });
  // 파티 카드: 정보 · 레벨업 ▲ = 정보창, 그 밖 = 바꾸기 창 열기
  $("party-list").addEventListener("click", function (e) {
    var up = e.target.closest("[data-up]");
    if (up) {
      if (window.GangsiPetInfo) window.GangsiPetInfo.open(up.dataset.up, render);
      return;
    }
    if (e.target.closest(".party-card, .party-edit")) $("party-sheet").classList.remove("hidden");
  });
  // 바꾸기 창: 안 고른 동료를 누르면 1번에 들어가고 맨 뒤 동료가 빠짐. 고른 동료를 누르면 1번으로
  $("party-all").addEventListener("click", function (e) {
    var b = e.target.closest(".party-card");
    if (!b) return;
    var id = b.dataset.id, at = MY_POOL.indexOf(id);
    if (at >= 0) MY_POOL.splice(at, 1);
    else if (MY_POOL.length >= PARTY_SIZE) MY_POOL.pop();
    MY_POOL.unshift(id);
    setup.party = MY_POOL;
    save();
    render();
    $("party-all").scrollTop = 0;
  });
  $("btn-party-done").addEventListener("click", function () { $("party-sheet").classList.add("hidden"); });
  $("party-sheet").addEventListener("click", function (e) { if (e.target === this) this.classList.add("hidden"); });
  $("btn-how").addEventListener("click", function () { $("how-sheet").classList.remove("hidden"); });
  $("btn-how-done").addEventListener("click", function () { $("how-sheet").classList.add("hidden"); });
  $("how-sheet").addEventListener("click", function (e) { if (e.target === this) this.classList.add("hidden"); });
  $("feel-pick").addEventListener("click", function (e) {
    var b = e.target.closest(".feel-chip");
    if (!b) return;
    setup.feel = b.dataset.el;
    save();
    render();
  });
  B.myParty = function () { return MY_POOL; };
  render();
  $("hud-song").textContent = "♪ " + S.SONG.title;

  // ---------- 리듬게임 ↔ 전투 연결 ----------
  var aiTimes = [], aiIdx = 0, lastPhase = 0, chartRef = null, aiThink = 0;

  function phaseOf(sec) {
    if (!sec) return lastPhase || 1;
    if (sec.type === "play") return sec.phase;
    var nx = chartRef.sections[sec.index + 1];
    return nx && nx.phase ? nx.phase : 3;
  }

  // 상대의 판단: 페이즈 시작엔 계획대로, 중간엔 내 느낌을 보고 맞받아침
  var COUNTER = { fire: "ice", ice: "burn", burn: "sleep", sleep: "fire" };
  function aiDecide(t) {
    if (t < aiThink) return;
    aiThink = t + 12;
    if (B.rand() < 0.45) B.setFeel(B.ai, COUNTER[B.me.feel]);
  }

  // 상대 부하: 내 파티와 겹치지 않는 하급 원귀 3명 (미리 뽑아 둔 부하를 먼저)
  function minions() {
    if (B.spiritSolo) return [B.spiritSolo]; // 하급 원귀 1대1
    if (!B.spiritMinions || !G) return AI_POOL;
    freeLow();
    var free = function (k) { return MY_POOL.indexOf(k) < 0; };
    var rest = G.LOWER.map(function (l) { return "lw_" + l.id; }).filter(function (k) { return free(k) && AI_POOL.indexOf(k) < 0; });
    rest.sort(function () { return Math.random() - 0.5; });
    var keep = AI_POOL.filter(function (k) { return free(k) || k === B.spiritLow; });
    return keep.concat(rest).slice(0, 3);
  }

  S.arena = {
    reset: function (chart) {
      chartRef = chart;
      // 첫 배틀(아직 한 번도 못 이김): 상대 체력 45 · 내 체력 250 → 누구나 통과. 한 번 이기면 원래대로 300 : 300
      var first = true;
      try { first = window.localStorage.getItem(WON_KEY) !== "1"; } catch (e) {}
      var rule = SP && B.spiritRule ? B.spiritRule(first) : { myHp: first ? 250 : 300, aiHp: first ? 45 : 300 };
      if (fromVillage) rule = { myHp: 250, aiHp: 45, heavy: 8 }; // 마을 백도사 = 1대1 튜토리얼: 늘 쉽게
      B.setup({
        myHp: rule.myHp, aiHp: rule.aiHp,
        myPool: battlePool(), myMain: setup.main, myFeel: setup.feel,
        aiPool: fromVillage ? ["baek_solo"] : minions(), aiMain: "ga", aiFeel: AI_PLAN[1],
        aiName: fromVillage ? "백도사" : SP ? SP.name : "원귀 대장",
        aiOdds: fromVillage ? [["PERFECT", 0.18], ["GREAT", 0.34], ["GOOD", 0.26], ["MISS", 0.22]] : rule.odds || null,
        seed: (Date.now() & 0xffff) + 1
      });
      if (B.growth) B.me.boost = B.growth.boost(MY_POOL); // 정수로 키운 레벨만큼 공격력 ↑
      B.pw.reset({ beat: 60 / S.SONG.bpm, first: S.SONG.firstBeatSec, notes: chart.notes.map(function (n) { return n.t1; }), heavy: rule.heavy || 14 }); // 리듬 전투 (battle_power.js)
      B.fxReset();
      if (B.banner && B.pw.team.length) B.banner("조합 · " + B.pw.team.map(function (c) { return c.name; }).join(" + "), "#9fe6ff");
      // 상대도 같은 채보 박자에 공격 (조금씩 어긋나게)
      aiTimes = chart.notes.map(function (n, i) { return n.t1 + 0.12 + ((i * 37) % 10) / 50; });
      aiIdx = 0;
      lastPhase = 0;
      aiThink = 20;
      S.feel.reset(setup.feel);
    },
    hit: function (g) { B.pw.before(g); B.attack(B.me, g); B.pw.after(g); },
    miss: function () { B.pw.before("MISS"); B.attack(B.me, "MISS"); B.pw.after("MISS"); },
    update: function (t, dt, sec) {
      var ph = phaseOf(sec);
      if (ph !== lastPhase) {
        lastPhase = ph;
        B.phase = ph;
        if (ph > 1) B.setFeel(B.ai, AI_PLAN[ph]);
        if (B.banner) B.banner(ph + "페이즈!", "#ffd457");
        aiThink = t + 8;
      }
      S.feel.update(t);
      aiDecide(t);
      while (aiIdx < aiTimes.length && t >= aiTimes[aiIdx]) {
        B.attack(B.ai, B.aiGrade());
        aiIdx++;
      }
      B.tick(t, dt);
      B.pw.tick(t);
    },
    over: function () { return !!B.result && B.endT > 1.4; },
    draw: function (ctx, t, r, bounce) {
      B.draw(ctx, t, r, bounce);
      S.feel.place(r);
    }
  };

  var lastWin = false, WON_KEY = "gangsi_battle_won_v1";
  S.onFinish = function () {
    var c = S.debug.getCounts();
    var played = c.PERFECT + c.GREAT + c.GOOD + c.MISS;
    var acc = played ? Math.round(((c.PERFECT + c.GREAT * 0.85 + c.GOOD * 0.65) / played) * 1000) / 10 : 0;
    var res = B.judgeEnd();
    var win = res === "win";
    lastWin = win;
    if (win) try { window.localStorage.setItem(WON_KEY, "1"); } catch (e) {}
    if (win && fromVillage) try { window.localStorage.setItem("gangsi_rival_cleared", "1"); } catch (e) {} // 백도사 다시 안 막음
    if (win && fromField && SP) try { // 오늘 밤 이 원귀는 지도에서 사라짐 (map_spirits.js)
      var today = new Date().toISOString().slice(0, 10), bt = JSON.parse(window.localStorage.getItem("gangsi_spirit_beaten") || "null");
      if (!bt || bt.d !== today) bt = { d: today, keys: [] };
      bt.keys.push((SP.low ? "lw_" : "ev_") + SP.id);
      window.localStorage.setItem("gangsi_spirit_beaten", JSON.stringify(bt));
    } catch (e) {}
    if (win && SP && SP.low) try { // 원귀 도감(마을 메뉴 · village_menu.js): 한 번이라도 이긴 하급 원귀
      var dx = JSON.parse(window.localStorage.getItem("gangsi_low_dex") || "[]");
      if (dx.indexOf(SP.id) < 0) { dx.push(SP.id); window.localStorage.setItem("gangsi_low_dex", JSON.stringify(dx)); }
    } catch (e) {}
    var GS = window.GangsiSpirits;
    var freed = win && SP && !SP.low && !GS.isWon(SP.id);
    if (win && SP && !SP.low) GS.purify(SP.id);
    // 하급 원귀: 이긴 판마다 낮은 확률(5% 미만)로 동료가 된다 (대장은 이기면 바로)
    var petKey = SP ? (SP.low ? "lw_" : "ev_") + SP.id : "", petGot = false;
    if (win && SP && SP.low && !GS.isPet(petKey) && Math.random() < GS.PET_CHANCE) {
      petGot = true;
      GS.purifyLow(SP.id);
    }
    $("result-title").textContent = win ? (fromVillage ? "라이벌 격파!" : "승리!") : res === "draw" ? "무승부" : "패배…";
    var how = B.byHp ? "3페이즈 종료 · 남은 체력 판정" : win ? B.ai.commander + " 격파!" : "이단이 쓰러짐";
    // 결과 화면: 위(제목·원귀·승패 한 줄) / 보상 칩 / 기록 타일 6칸 — 가로·세로 모두 한 화면에
    var gifts = [];
    if (freed) gifts.push(["gold", "정화! " + SP.name + " → 동료"]);
    if (win && SP && B.growth) {
      var gl = SP.low ? 2 : B.ai.pool.length, gb = SP.low ? 0 : 1;  // 대장전: 하급(부하 수)+대장1, 하급전: 하급2
      B.growth.give(gl, gb);
      if (petGot) gifts.push(["gold", "새 동료! " + SP.name]);
      else if (SP.low && !GS.isPet(petKey)) gifts.push(["dim", "동료 실패 (4%)"]);
      gifts.push(["", "하급 +" + gl + (gb ? " · 대장 +" + gb : "")]);
      var HR = window.GangsiHero, xp = SP.low ? 50 : 150 + (freed ? 100 : 0), hg = HR ? HR.gain(xp) : null; // 이단 경험치
      if (hg) gifts.push([hg.up ? "gold" : "", "이단 " + (hg.up ? "레벨업! " : "") + "Lv." + hg.lv + " (+" + xp + ")"]);
      if (hg && hg.paper) gifts.push(["gold", "새 부적 종이: " + HR.PAPERS[hg.paper].name + "!"]);
    }
    var tiles = [
      ["남은 체력", B.me.hp + " : " + B.ai.hp],
      ["준 피해", B.me.stats.dmg],
      ["정확도", Math.round(acc) + "%"],
      ["릴 3개", B.me.stats.triples + "번"],
      ["필살 · 반격", B.pw.stats.ult + " · " + B.pw.stats.counter],
      ["속성 반응", B.pw.stats.react + "번"]
    ];
    // 위: (정화·새 동료면 전신 그림) + 금테 현판(동그라미 안 얼굴 · WIN · 한 줄)
    var big = SP && (freed || petGot) ? '<img class="rs-face big" src="' + SP.img("full") + '" alt="">' : "";
    $("result-hero").innerHTML = big + '<div class="rs-plaque ' + res + '">' +
      (SP ? '<img class="rs-pface" src="' + SP.img("portrait") + '" alt="">' : "") +
      '<div class="rs-res">' + (win ? "WIN" : res === "draw" ? "DRAW" : "LOSE") + '</div><div class="rs-how">' + how + "</div></div>";
    var html = gifts.length ? '<div class="rs-gifts">' + gifts.map(function (g) {
      return '<span class="rs-chip ' + g[0] + '">' + g[1] + "</span>";
    }).join("") + "</div>" : "";
    html += '<div class="rs-tiles">' + tiles.map(function (t) {
      return '<div class="rs-tile"><b>' + t[1] + "</b><span>" + t[0] + "</span></div>";
    }).join("") + "</div>";
    $("result-body").innerHTML = html;
    if (win && window.GangsiTalisman) window.GangsiTalisman.play(window.GangsiTalisman.rankOf(acc)); // 결과 전 등급 부적 (stage_talisman.js)
    if (fromVillage || fromField) $("btn-village-back").classList.remove("hidden");
  };

  // 마을로: 승패를 남기고 메뉴(마을)로 → menu_bridge.js 가 받아서 라이벌 결과 반영
  $("btn-village-back").addEventListener("click", function () {
    if (fromVillage) try { window.localStorage.setItem("gangsi_rival_return", lastWin ? "win" : "lose"); } catch (err) {}
    window.location.href = "./index.html?village=1";
  });
})();
