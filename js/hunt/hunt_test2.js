/**
 * 명상수련 테스트2 (hunt_test2) — 모든 기술이 진화된 채로 시작하는 시험판. 테스트 서버에서만: 준비 화면의 「테스트2 · 모두 진화」 또는 hunt.html?test=2
 * - 열 기술과 열 패시브를 다 가지고 적이 많이 나오는 때(START)부터 시작. 이계의 문 연출은 건너뜀
 * - 쓰러지지 않음 · 레벨이 안 올라 카드 화면이 안 열림 · 기록과 보상, 이어 하기를 남기지 않음 (진짜 수련의 저장은 그대로)
 * - 적은 진화한 기술 열 개에도 한꺼번에 사라지지 않게 질김 (HP · BOSS 배)
 * - 멈춤 화면: 기술을 하나씩 끄고 켜기 · 본체 부르기
 */
(function () {
  var H = window.GangsiHunt, X = H.rules, START = 200, HP = 4, BOSS = 1.2, WAY = 3, off = {};
  function $(id) { return document.getElementById(id); }
  function mod(id) { return { blue: H.scroll, green: H.sword, purple: H.parade, fire: H.wheel, ice: H.lotus, bolt: H.dragon, bead: H.rosary, wind: H.storm, bell: H.bell, seal: H.cage }[id]; }
  function put(id) { // 한 기술을 켜거나 끔
    var W = H.W, orb = X.ARTS[id].orb, m = mod(id); W.evo[id] = off[id] ? 0 : 1; W.art[id] = off[id] ? (orb ? 1 : 0) : X.TOP;
    if (off[id] && m) { m.reset(W); if (id === "seal") W.foes.forEach(function (f) { if (f.bind && f.bind.cage) f.bind = null; }); }
  }
  var T2 = H.test2 = {
    ON: !!window.GANGSI_TEST, on: false,
    stage: function (st) { return Object.assign({}, st, { hp: st.hp * HP, boss: st.boss * BOSS, drop: { small: 0, big: 0 }, need: function () { return Infinity; } }); },
    begin: function () {
      var W = H.W, id; H.trial.resume({ w: { t: START }, mid: 1 }); for (id in X.WAYS) W.up[id] = WAY; for (id in X.ARTS) put(id);
      if (H.banner) H.banner("테스트2 · 모두 진화", "#ffd457");
    },
    step: function () { var W = H.W; if (T2.on && !W.over && W.hp < W.max * 0.35) { W.hp = W.max; W.safe = Math.max(W.safe, 1); } },
    // 멈춤 화면의 단추들
    menu: function (box) {
      var W = H.W, h = '<p class="t2-tip">눌러서 기술을 끄고 켜요</p>', id;
      for (id in X.EVO) h += '<button type="button" data-t2="' + id + '" class="' + (off[id] ? "off" : "") + '">' + X.EVO[id].name + "</button>";
      box.innerHTML = h + '<div class="t2-row"><button type="button" data-t2="all">모두 켜기</button><button type="button" data-t2="none">모두 끄기</button>' + (W.phase < 3 ? '<button type="button" data-t2="boss">본체 부르기</button>' : "") + "</div>";
      box.querySelectorAll("[data-t2]").forEach(function (b) { b.onclick = function () {
        var k = b.dataset.t2, i; H.sfx.pick(); if (k === "boss") { W.t = Math.max(W.t, H.trial.DOOR - 0.5); H.go(); return; }
        if (k === "all" || k === "none") for (i in X.EVO) { off[i] = k === "none" ? 1 : 0; put(i); } else { off[k] = off[k] ? 0 : 1; put(k); } T2.menu(box);
      }; });
    }
  };
})();
