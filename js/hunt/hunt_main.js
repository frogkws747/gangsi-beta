/**
 * 원귀 사냥 진행 (hunt_main) — 시작 화면 → 싸움 → 결과. hunt.html 에서 마지막에 불러온다
 * 주소: ?spirit=<대장 id> · ?low=<하급 id> · from=field(마을에서 옴) · &map=<지도>
 * 고른 음악과 동료는 지금 배틀과 같은 저장칸(gangsi_battle_setup_v2)을 같이 씀
 */
(function () {
  var H = window.GangsiHunt, L = window.GangsiLab, S = L.stage, B = S.battle, G = window.GangsiSpirits, R = L.rewards;
  function $(id) { return document.getElementById(id); }
  var q = new URLSearchParams(window.location.search), fromField = q.get("from") === "field", KEY = "gangsi_battle_setup_v2", MAX = 4;
  try { R.check(); } catch (e) {}

  // 상대
  var low = G.lowById(q.get("low")), sp = low || G.byId(q.get("spirit")) || G.byId("gaksital");
  var foe = { id: sp.id, low: !!low, name: sp.name, color: sp.color, skills: sp.skills, song: sp.song, img: function (p) { return low ? G.lowImg(sp.id, p) : G.img(sp.id, p); } };
  var setup = {};
  try { setup = JSON.parse(window.localStorage.getItem(KEY) || "null") || {}; } catch (e) {}

  // 음악: 연 곡만. 그 원귀의 곡을 얻었으면 그 곡이 먼저
  var TR = B.TRACKS.filter(function (t) { return t.song && S.SONGS[t.song] && (!t.locked || R.allSongs() || (t.needReward && R.has(t.needReward))); });
  var own = foe.song && R.has("pet_" + foe.id) && TR.filter(function (t) { return t.song === foe.song; })[0];
  var track = own || TR.filter(function (t) { return t.id === setup.main; })[0] || TR[0];
  // 동료: 얻은 동료만
  var ROSTER = [["mimi", "mimi"], ["yuna", "yuna"], ["nabi", "pet_nabi"], ["riri", "pet_riri"], ["sora", "pet_sora"]].filter(function (p) { return R.has(p[1]); }).map(function (p) { return p[0]; })
    .concat(G.won(), G.lowWon().map(function (id) { return "lw_" + id; })).filter(function (id) { return id !== foe.id && id !== "lw_" + foe.id; });
  function unit(id) {
    var u = B.UNITS[id], lo = id.indexOf("lw_") === 0 && G.lowById(id.slice(3)), bo = !u && !lo && G.byId(id), GR = window.GangsiGrowth;
    var spr = u ? u.spr : lo ? id : "ev_" + id, ver = (u && u.ver) || 1, atk = u ? u.atk : 5;
    if (id === "mimi" && R.mimiSkin) spr = R.mimiSkin();
    return { id: id, name: (u || lo || bo).name, atk: atk * GR.atkAt(GR.lv(id)), icon: "./assets/chars/" + spr + "_portrait.webp?v=" + ver, pose: function (d) { return "./assets/chars/" + spr + "_" + d + ".webp?v=" + ver; } };
  }
  var party = (Array.isArray(setup.party) ? setup.party : []).filter(function (id, i, a) { return ROSTER.indexOf(id) >= 0 && a.indexOf(id) === i; }).slice(0, MAX);
  ROSTER.forEach(function (id) { if (party.length < MAX && party.indexOf(id) < 0) party.push(id); });
  function save() { setup.main = track.id; setup.feel = setup.feel || "fire"; setup.party = party; try { window.localStorage.setItem(KEY, JSON.stringify(setup)); } catch (e) {} }
  function expert() { return !low && G.expert(foe) && G.isWon(foe.id) && R.has("pet_" + foe.id) && track.song === foe.song; }
  function first() { try { return !window.localStorage.getItem("gangsi_battle_won_v1"); } catch (e) { return false; } }

  // ---------- 시작 화면 ----------
  function lobby() {
    $("foe-face").src = foe.img("portrait"); $("foe-face").style.borderColor = foe.color; $("foe-name").textContent = foe.name;
    $("foe-sub").textContent = (expert() ? "익스퍼트 · " : first() ? "첫 싸움 · " : "쉬움 · ") + (low ? "하급 원귀" : "대장 원귀 · 이기면 정화돼서 동료");
    $("song-pick").innerHTML = ""; $("pet-pick").innerHTML = "";
    TR.forEach(function (t) {
      var b = document.createElement("button"); b.textContent = "♪ " + t.title; b.className = t === track ? "on" : "";
      b.onclick = function () { track = t; save(); lobby(); music(); }; $("song-pick").appendChild(b);
    });
    ROSTER.forEach(function (id) {
      var u = unit(id), b = document.createElement("button"); b.innerHTML = '<img src="' + u.icon + '" alt="">' + u.name; b.className = party.indexOf(id) >= 0 ? "on" : "";
      b.onclick = function () { var i = party.indexOf(id); if (i >= 0) party.splice(i, 1); else { if (party.length >= MAX) party.shift(); party.push(id); } save(); b.parentNode && lobby(); };
      $("pet-pick").appendChild(b);
    });
    if (!ROSTER.length) $("pet-pick").innerHTML = "<p>아직 동료가 없어요. 이단 혼자 싸워요.</p>";
    $("pet-count").textContent = ROSTER.length ? party.length + "/" + MAX : "";
  }
  var loading = null;
  function music() {
    H.music.ready = false; H.music.set(track.song); $("load-status").textContent = "음악 불러오는 중…";
    var me = (loading = H.music.load().then(function () { if (me === loading) $("load-status").textContent = ""; }, function (e) { if (me !== loading) return; loading = null; $("load-status").textContent = "음악을 못 불러왔어요. 시작을 다시 눌러 주세요. (" + e.message + ")"; throw e; }));
    me.catch(function () {});
    return me;
  }

  // ---------- 싸움 ----------
  var busy = false, last = 0;
  H.state = "lobby";
  H.sfx = window.GangsiDiscSfx.create(function () { return L.audio.getContext(); });
  function screen(id) { ["start-screen", "card-screen", "pause-screen", "result-screen"].forEach(function (s) { $(s).classList.toggle("hidden", s !== id); }); $("btn-pause").classList.toggle("hidden", !!id); }
  function begin() {
    if (busy) return; busy = true;
    L.audio.unlock(); var c = L.audio.getContext(); if (c.state !== "running") c.resume();
    var cfg = { kind: low ? "low" : "boss", foe: foe, party: party.map(unit), first: first(), expert: expert() };
    $("btn-start").disabled = true;
    (H.music.ready ? Promise.resolve() : loading || music()).then(function () { return H.draw.ready(cfg); }).then(function () {
      busy = false; $("btn-start").disabled = false;
      H.input.clear(); H.world.start(cfg); H.music.start(); last = 0; H.state = "play"; screen("");
      H.banner("1페이즈 · 작은 사념체", foe.color);
    }, function () { busy = false; $("btn-start").disabled = false; });
  }
  function hold(state, id) { H.state = state; H.input.clear(); H.music.pause(); if (id) screen(id); }
  function go() { L.audio.getContext().resume(); H.music.resume(); last = 0; H.state = "play"; screen(""); }
  H.onLevel = function (cards) {
    if (H.W.chain) H.release();
    hold("card", "card-screen"); $("card-title").textContent = "Lv." + H.W.lv + " · 하나 고르기"; $("card-list").innerHTML = "";
    var at = performance.now();
    cards.forEach(function (c) {
      var b = document.createElement("button"), n = H.world.level(c.id); b.className = "ht-card";
      b.innerHTML = "<i>" + (c.id === "heal" ? "" : "Lv." + (n + 1)) + "</i><b>" + c.name + "</b><span>" + c.desc + "</span>";
      b.onclick = function () { if (performance.now() - at < 350 || H.state !== "card") return; H.world.pick(c.id); go(); }; // 박자 누르던 손에 잘못 눌리지 않게
      $("card-list").appendChild(b);
    });
  };
  function pause() { if (H.state === "play" && !H.W.over) hold("pause", "pause-screen"); }

  function finish() {
    var W = H.W, win = W.over === "win", n = W.n, all = n.PERFECT + n.GREAT + n.GOOD + n.MISS;
    H.state = "result"; H.input.clear();
    var acc = all ? Math.round((n.PERFECT + n.GREAT * 0.85 + n.GOOD * 0.65) / all * 100) : 0, rw = win ? H.reward(foe, fromField) : { gifts: [] };
    $("result-title").textContent = win ? "승리!" : "패배…";
    $("result-hero").innerHTML = (rw.fresh ? '<img class="rs-face big" src="' + foe.img("full") + '" alt="">' : "") + '<div class="rs-plaque ' + (win ? "win" : "lose") + '"><img class="rs-pface" src="' + foe.img("portrait") + '" alt=""><div class="rs-res">' + (win ? "WIN" : "LOSE") + '</div><div class="rs-how">' + (win ? foe.name + " 본체 정화!" : W.phase + "페이즈에서 이단이 쓰러짐") + "</div></div>";
    var m = Math.floor(W.t / 60), tiles = [["정화한 사념체", W.kills - (win ? 1 : 0)], ["정확도", acc + "%"], ["최고 콤보", W.best], ["걸린 시간", m + ":" + ("0" + Math.floor(W.t % 60)).slice(-2)], ["단계", "Lv." + W.lv], ["남은 체력", Math.ceil(W.hp)]];
    $("result-body").innerHTML = (rw.gifts.length ? '<div class="rs-gifts">' + rw.gifts.map(function (g) { return '<span class="rs-chip ' + g[0] + '">' + g[1] + "</span>"; }).join("") + "</div>" : "") +
      '<div class="rs-tiles">' + tiles.map(function (t) { return '<div class="rs-tile"><b>' + t[1] + "</b><span>" + t[0] + "</span></div>"; }).join("") + "</div>";
    screen("result-screen"); H.music.stop();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (H.state !== "play") { last = 0; return; }
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
    try { H.world.step(dt); H.draw.frame(H.W, dt); } catch (e) { $("load-status").textContent = "오류: " + e.message; throw e; }
    if (H.W.over && H.W.endT > 2 && H.state === "play") finish();
  }
  function leave() { window.location.href = "./index.html?village=1"; }

  $("btn-start").onclick = begin; $("btn-retry").onclick = function () { screen("start-screen"); H.state = "lobby"; lobby(); }; $("btn-again").onclick = begin;
  $("btn-resume").onclick = go; $("btn-pause").onclick = pause; $("btn-leave").onclick = $("btn-village-back").onclick = leave;
  $("link-old").href = "./battle.html" + window.location.search;
  document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); });
  window.addEventListener("keydown", function (e) { if (e.code === "Escape") { if (H.state === "play") pause(); else if (H.state === "pause") go(); } });
  H.draw.init($("hunt-canvas")); H.input.attach($("hunt-canvas")); H.draw.rest();
  lobby(); music(); requestAnimationFrame(frame);
})();
