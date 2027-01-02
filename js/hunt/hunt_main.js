/**
 * 명상수련 진행 (hunt_main) — 시작 화면(단 · 두 곡 · 동료) → 수련 → 결과 → 다음 단. hunt.html 에서 마지막에 불러온다
 * 주소: ?lv=<단> · 테스트 서버에서만 ?spirit=<대장 id> 와 모든 단을 바로 해 볼 수 있음
 */
(function () {
  var H = window.GangsiHunt, L = window.GangsiLab, S = L.stage, B = S.battle, G = window.GangsiSpirits, R = L.rewards, X = H.rules, V = H.level, TEST = !!window.GANGSI_TEST;
  function $(id) { return document.getElementById(id); }
  var q = new URLSearchParams(window.location.search), MAX = 4, busy = false, last = 0, mute = 0, main = 1, side = 0;
  try { R.check(); } catch (e) {}

  // 다스릴 원귀: 정화한 원귀들. 테스트 서버에서 아직 없으면 각시탈로 해 봄
  var POOL = V.pool(), one = TEST && G.byId(q.get("spirit")) ? V.mk(q.get("spirit")) : null;
  if (!POOL.length && TEST) POOL = [V.mk("gaksital")];
  if (!POOL.length && !one) { $("lobby").classList.add("hidden"); $("locked").classList.remove("hidden"); return; }

  // 새 수련 (hunt_trial.js): 테스트 서버에서만. tri = 보는 중인 판 번호 (0 = 지금까지의 단) · keep = 이어 할 수 있는 판
  var T = H.trial, keep = T.ON ? T.left() : null, tri = T.ON ? (T.data(V.load()).on ? Math.min(T.MAX, T.data(V.load()).n || 1) : 0) : 0;
  var all = H.test2.ON && q.get("test") === "2"; // 테스트2 (hunt_test2.js): 모든 기술이 진화된 채로 시작하는 시험판
  if (all) tri = Math.max(1, Math.min(T.MAX, T.data(V.load()).n || 1)); else if (T.ON && +q.get("easy")) tri = Math.max(1, Math.min(T.MAX, +q.get("easy"))); else if (q.get("lv") || q.get("spirit")) tri = 0;
  if (!keep) H.gear.settle(false); // 지난번에 도중에 나갔으면 진 것으로 정산 (이어 할 판이 있으면 맡아 둔 채로)
  var data = V.load(), lv = clampLv(+q.get("lv") || data.best + 1);
  function clampLv(n) { return Math.max(1, Math.min(V.MAX, TEST ? n : data.best + 1, n)); }
  function foeAt(n) { return tri ? T.foe(tri) : one || POOL[(n - 1) % POOL.length]; }

  // 노래: 연 곡만. 고르지 않았으면 단마다 돌아가며, 그 원귀의 곡을 얻었으면 둘째 곡으로
  var SONGS = B.TRACKS.filter(function (t) { return t.song && S.SONGS[t.song] && (!t.locked || R.allSongs() || (t.needReward && R.has(t.needReward))); }).map(function (t) { return t.song; }); H.songs = SONGS;
  function two() {
    var s = (data.songs || []).filter(function (x) { return SONGS.indexOf(x) >= 0; }); if (s.length === 2 && s[0] !== s[1]) return s;
    var f = foeAt(lv), b = f.song && R.has("pet_" + f.id) && SONGS.indexOf(f.song) >= 0 ? f.song : SONGS[lv % SONGS.length], a = SONGS[(lv - 1) % SONGS.length];
    return [a === b ? SONGS[(SONGS.indexOf(b) + 1) % SONGS.length] : a, b];
  }
  function list() { var s = two(), i = SONGS.indexOf(s[1]), k, x; if (tri) for (k = 1; k < SONGS.length && s.length < 4; k++) { x = SONGS[(i + k) % SONGS.length]; if (s.indexOf(x) < 0) s.push(x); } return s; } // 10분 수련은 서너 곡: 고른 두 곡 다음은 차례로
  function mode(n) { if (tri === n) return; tri = n; var s = V.load(), d = T.data(s); d.on = n ? 1 : 0; if (n) d.n = n; V.save(s); data = s; }
  // 동료: 얻은 동료만
  var ROSTER = [["mimi", "mimi"], ["yuna", "yuna"], ["nabi", "pet_nabi"], ["riri", "pet_riri"], ["sora", "pet_sora"], ["hwarang", "pet_hwarang"], ["pangpang", "pet_pangpang"]].filter(function (p) { return R.has(p[1]); }).map(function (p) { return p[0]; }).concat(G.won(), G.lowWon().map(function (id) { return "lw_" + id; }));
  function unit(id) {
    var u = B.UNITS[id], lo = id.indexOf("lw_") === 0 && G.lowById(id.slice(3)), bo = !u && !lo && G.byId(id), GR = window.GangsiGrowth, tr = u && B.track(u.theme);
    var spr = u ? u.spr : lo ? id : "ev_" + id, ver = (u && u.ver) || 1, atk = u ? u.atk : 5, theme = u ? tr && tr.song : bo && bo.song && R.has("pet_" + id) ? bo.song : "gravity_anchor"; // 시너지 곡 (정보창과 같은 규칙)
    if (id === "mimi" && R.mimiSkin) spr = R.mimiSkin();
    return { id: id, name: (u || lo || bo).name, art: X.PET_ART[id], theme: theme, atk: atk * (tri ? 1 : GR.atkAt(GR.lv(id))), icon: "./assets/pixel/chars/" + spr + "_portrait.webp?v=" + ver, pose: function (d) { return "./assets/chars/" + spr + "_" + d + ".webp?v=" + ver; } };
  }
  function ok(id, i, a) { return ROSTER.indexOf(id) >= 0 && a.indexOf(id) === i; }
  var party = (data.party || []).filter(ok).slice(0, MAX);
  if (!data.party) party = ROSTER.slice(0, MAX);
  function save() { data = V.load(); data.party = party; V.save(data); }

  // 받침에 맞춰 "로 / 으로"
  function ro(w) { var k = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return w + (k && k !== 8 ? "으로" : "로"); }

  // ---------- 시작 화면 ----------
  function lobby() {
    var f = foeAt(lv), t = V.TIERS[V.tier(lv)], s = two(), nx = V.TIERS[V.tier(lv) + 1];
    $("lv-num").textContent = lv + "단"; $("lv-tier").textContent = t.name + " · " + t.desc; $("lv-tier").style.color = "rgb(" + t.c + ")";
    document.querySelectorAll("[data-go]").forEach(function (b) { var far = Math.abs(+b.dataset.go) > 1, to = tri + +b.dataset.go; b.classList.toggle("hidden", !!tri && far); b.disabled = tri ? to < 1 || to > T.MAX : clampLv(lv + +b.dataset.go) === lv; });
    $("mode").classList.toggle("hidden", !T.ON); document.querySelectorAll("[data-mode]").forEach(function (b) { b.classList.toggle("on", b.dataset.mode === (all ? "2" : tri ? "1" : "0")); });
    $("lv-top").textContent = tri ? "한 판 10분 · 시험판" : "단 고르기 ▾"; $("song-tip").textContent = tri ? "누르면 다른 곡으로 · 그다음 곡은 차례로" : "누르면 다른 곡으로";
    var back = !all && tri && keep && keep.n === tri; $("btn-start").textContent = back ? "▶ 이어 하기 · " + Math.floor(keep.w.t / 60) + "분부터" : "▶ 수련 시작"; $("btn-fresh").classList.toggle("hidden", !keep); if (keep) $("btn-fresh").innerHTML = back ? "↺ 처음부터 새로 <small>· 그 판에 주운 장비는 5개 중 2개만 남아요</small>" : "▶ 하던 판으로: " + T.name(keep.n) + " · " + Math.floor(keep.w.t / 60) + "분 <small>· 여기서 시작하면 하던 판은 진 것이 돼요</small>";
    $("foe-face").src = f.img("portrait").replace("/chars/", "/pixel/chars/"); $("foe-face").style.borderColor = "rgb(" + t.c + ")"; $("foe-name").textContent = f.name;
    $("foe-sub").textContent = (lv > data.best + 1 ? "시험: " + (lv - 1) + "단까지 깬 셈 친 능력치 · 장비로 해 봐요" : lv <= data.best ? "파밍: 명성 +" + V.num(V.base(lv)[0]) + " · 내단 +" + V.num(V.base(lv)[1]) : nx ? "다음 진화 " + nx.at + "단" : "마지막 진화") + " · " + H.gear.drops(lv);
    if (!tri) { var team = H.minion.team(f); $("foe-sub").textContent += " · 부하 " + team.map(function (t) { return t.name.replace(" 원귀", ""); }).join(" · ");
    var need = H.gear.need(lv), mine = H.gear.mean(V.load()), fc = H.gear.forgeCheck(lv), pn = V.pets(lv), plv = party.length ? Math.floor(party.reduce(function (a, id) { return a + window.GangsiGrowth.lv(id); }, 0) / party.length * 10) / 10 : 0; var sy = X.syn(party.map(function (id) { return X.PET_ART[id]; })); $("foe-need").innerHTML = (Math.round(mine) >= Math.round(need) ? "✅" : "❌") + " 장비 " + H.gear.label(mine) + " / 필요 " + H.gear.label(need) + "<br />" + (fc ? (fc.have >= fc.need ? "✅" : "❌") + " 강화 " + H.gear.GRADES[fc.g].name + " 평균 " + fc.have + "강 / 필요 " + fc.need + "강" + "<br />" : "") + (pn[0] ? (party.length >= pn[0] && plv >= pn[1] ? "✅" : "❌") + " 동료 " + party.length + "마리" + (pn[1] > 1 ? " 평균 Lv." + plv : "") + " / 필요 " + pn[0] + "마리" + (pn[1] > 1 ? " Lv." + pn[1] : "") + "<br />" : "") + (function (z) { var c = H.gear.canForge(z), t = (c ? ["명성 " + V.num(z.pt)] : []).concat(z.nd >= V.DAN ? ["내단 " + V.num(z.nd)] : []); return t.length ? "❌ 안 씀: " + t.join(" · ") : "✅ 재화 다 씀"; })(V.load()) + " · " + (sy.pair || sy.trio ? "✅ 동료 시너지" : "❌ 동료 시너지"); points();
    } else trial();
    $("song-pick").innerHTML = ""; $("pet-pick").innerHTML = "";
    s.forEach(function (id, i) {
      var b = document.createElement("button"); b.innerHTML = "<small>" + (i ? "둘째 곡 · 이어서" : "첫 곡") + " · " + H.song.tempo(id).name + "</small>♪ " + S.SONGS[id].title;
      b.onclick = function () { var k = SONGS.indexOf(id); do { k = (k + 1) % SONGS.length; } while (SONGS[k] === s[1 - i]); s[i] = SONGS[k]; data = V.load(); data.songs = s; V.save(data); H.music.stop(); lobby(); music(); };
      $("song-pick").appendChild(b);
    });
    ROSTER.forEach(function (id) {
      var u = unit(id), b = document.createElement("button"), n = party.indexOf(id); b.innerHTML = '<img src="' + u.icon + '" alt=""><em>' + X.ARTS[u.art].ic + "</em>" + (s.indexOf(u.theme) >= 0 ? "♪ " : "") + u.name; b.className = (n >= 0 ? "on" : "") + (n === 0 ? " lead" : "");
      b.onclick = function () { var i = party.indexOf(id); if (i >= 0) party.splice(i, 1); else { if (party.length >= MAX) party.pop(); party.push(id); } save(); lobby(); };
      $("pet-pick").appendChild(b);
    });
    if (!ROSTER.length) $("pet-pick").innerHTML = "<p>아직 동료가 없어요. 이단 혼자 수련해요.</p>";
    $("pet-count").textContent = ROSTER.length ? party.length + "/" + MAX + " · ♪ = 그 곡에서 공격 +20%" : "";
    var U = party.map(unit), k = [], y = X.syn(U.map(function (u) { return u.art; })); if (y.pair) k.push("같은 술법: " + X.ARTS[y.pair].name + " +40%, 모든 피해 +15%"); if (y.trio) k.push("불 · 얼음 · 번개: 모든 피해 +15%, 속성 반응 +50%"); if (U.length > 1 && !k.length) k.push("시너지 없음 (조합표를 봐요)");
    $("kin").textContent = U.length ? "선봉 " + U[0].name + ": " + ro(X.ARTS[U[0].art].name) + " 시작" + (k.length ? " · " + k.join(" · ") : "") : "";
  }
  function trial() { // 새 수련의 글 (lobby 가 부름)
    var d = T.data(V.load()); points(); $("lv-num").textContent = T.name(tri); $("lv-tier").textContent = (T.done(tri) ? "통과한 판" : "아직 안 깬 판") + " · " + tri + " / " + T.MAX; $("lv-tier").style.color = "#8fe8f6";
    $("foe-sub").textContent = "보스방: " + T.room(tri) + " · " + (T.done(tri) ? "" : "처음 깨면 2배 · ") + "명성 +" + V.num(T.base(tri)[0]) + " · 내단 +" + V.num(T.base(tri)[1]);
    if (all) { $("lv-tier").textContent = "테스트2 · 모든 기술이 진화된 채로 시작"; $("foe-sub").textContent = "보스방: " + T.room(tri) + " · 기록과 보상은 남지 않아요"; $("foe-need").innerHTML = "쓰러지지 않아요 · 적이 많이 나오는 때부터 시작<br />⏸ 를 누르면 기술을 하나씩 끄고 켜거나<br />본체를 바로 부를 수 있어요"; return; }
    $("foe-need").innerHTML = "8분 키우고 → 차원문 → 보스<br />떼거지 2·4·7분 · 중간 대장 3·6분<br />장비 · 능력치 · 동료 레벨은 안 쓰고 정해진 힘으로 싸워요";
  }
  // 남은 재화 (준비 화면 · 결과 화면의 단추)
  function points() {
    var s = V.load(), can = Object.keys(H.gear.KINDS).some(function (k) { return H.gear.plan(s, k); }), fo = H.gear.canForge(s);
    document.querySelectorAll(".ht-sbtn").forEach(function (b) { b.innerHTML = "능력치<small>환영내단 " + V.num(s.nd) + "</small>"; b.classList.toggle("on", s.nd >= V.DAN); });
    document.querySelectorAll(".ht-gbtn").forEach(function (b) { b.innerHTML = "장비 · 강화<small>명성 " + V.num(s.pt) + (can ? " · 합성 가능" : "") + "</small>"; b.classList.toggle("on", can || fo); });
  }
  function stats(note) {
    var s = V.load(), sp = V.spent(s).nd, h = '<p class="ht-pt">남은 환영내단 <b>' + V.num(s.nd) + "</b></p>" + (sp ? '<button type="button" class="ht-stat ht-reset" data-reset="nd" data-sum="' + sp + '">↺ 능력치에 쓴 내단 ' + V.num(sp) + " 모두 돌려받기</button>" : "") + '<button type="button" class="ht-auto" data-even="stat"' + (s.nd >= V.DAN ? "" : " disabled") + ">⚡ 고루 올리기<small>" + (note || (s.nd >= V.DAN ? "내단 " + V.num(Math.floor(s.nd / V.DAN) * V.DAN) + " → 공격에 절반, 나머지에 절반" : "내단 " + V.DAN + "부터 할 수 있어요")) + "</small></button>", k, gear = H.gear.bonus(s), me = V.body(s.up, gear), al = V.album();
    var now = { atk: (me.atk - 1) * 100, hp: X.HP + me.hp, def: (1 - me.hurt) * 100, beat: (me.beat - 1) * 100, spd: (me.spd - 1) * 100, crit: me.crit * 100, cd: me.cd * 100 }; // 능력치 + 장비를 합친 지금 값
    for (k in V.STATS) {
      var t = V.STATS[k], v = s.up[k] || 0, end = t.max && v >= t.max, z = +now[k].toFixed(1), q = gear[k];
      h += '<div class="ht-up"><div><b>' + t.name + "</b> " + t.desc + " <i>" + (k === "hp" ? z : (z ? t.sign : "") + z + t.u) + "</i><small>" + (end ? "끝까지 올렸어요" : "내단 " + V.DAN + "에 " + t.sign + t.per + t.u + (t.max ? " · " + v + "/" + t.max : " · " + v + "번 올림")) + (q ? " · 장비 " + t.sign + q + t.u : "") + (gear.forge[k] ? " · 강화 " + (k === "def" ? "방어력 " : "") + "+" + gear.forge[k] + (k === "atk" ? "%" : "") : "") + "</small></div>" +
        [1, 10].map(function (n) { return '<button type="button" data-up="' + k + '" data-n="' + n + '"' + (end || s.nd < V.DAN ? " disabled" : "") + ">+" + n + "</button>"; }).join("") + "</div>";
    }
    return h + '<p class="ht-tip">큰 숫자는 장비와 강화까지 합친 값이에요 · 치명타 확률은 합쳐서 100%까지<br /><b>환영내단</b> 능력치에 써요: 한 번 올리는 데 100<br /><b>명성</b> 무기 · 방어구 강화에 써요: 등급이 높을수록 비싸요<br />둘 다 단이 오를수록 많이 받아요: 처음 깨면 다시 깰 때의 2배, 10단마다 5배<br />지면 잡은 수와 버틴 시간만큼 (60%까지 갔으면 다시 깰 때의 60%)</p><h4>앨범 보너스 · 명성과 환영내단 +' + al.sum + '%</h4><p class="ht-tip">앨범에서 노래를 깬 최고 등급마다 명성과 환영내단을 더 받아요<br />S +5% · A +3% · B +2% · C +1% (곡마다 더해요 · D 는 없음)<br />1이 안 되는 몫은 모아 두었다가 1이 되면 드려요 (지금 명성 ' + Math.floor((s.more || 0) + 1e-6) + '% · 내단 ' + Math.floor((s.more2 || 0) + 1e-6) + '% 모음)</p>' +
      al.list.map(function (x) { return '<div class="ht-song' + (x.add ? " on" : "") + '"><span>♪ ' + (x.open ? x.title : "아직 못 얻은 앨범") + "</span><b>" + (x.rank || "-") + "</b><i>+" + x.add + "%</i></div>"; }).join("");
  }
  var gearTop = 0;
  $("sheet-body").addEventListener("click", function (e) {
    var f = e.target.closest("[data-fuse]"), top = this.scrollTop;
    var inf = e.target.closest("[data-info]"), bk = e.target.closest("[data-back]");
    if (inf || bk) { if (inf) gearTop = top; this.innerHTML = inf ? H.gear.info(inf.dataset.info) : H.gear.sheet(); this.scrollTop = inf ? 0 : gearTop; $("sheet-title").textContent = inf ? H.gear.KINDS[inf.dataset.info].name + " 정보" : "장비"; return; }
    var pk = e.target.closest("[data-lv]"); if (pk) { lv = clampLv(+pk.dataset.lv); $("sheet").classList.add("hidden"); lobby(); music(); return; }
    var fg = e.target.closest("[data-forge]");
    if (fg) { if (fg.disabled) return; var fr = H.gear.forge(fg.dataset.forge, +fg.dataset.n), dice = fr.fail || /%|10번/.test(fg.textContent); if (fr.paid) { L.audio.unlock(); H.sfx[fr.up ? "level" : "miss"](); } this.innerHTML = H.gear.info(fg.dataset.forge.split(":")[0], dice ? (fr.up ? "✨ 성공 " + fr.up + "번" : "실패…") + (fr.up && fr.fail ? " · 실패 " + fr.fail + "번" : !fr.up && fr.fail > 1 ? " " + fr.fail + "번" : "") + " <small>명성 -" + V.num(fr.paid) + "</small>" : ""); this.scrollTop = top; data = V.load(); points(); return; }
    var ev = e.target.closest("[data-even]");
    if (ev) {
      if (ev.disabled) return; L.audio.unlock(); H.sfx.level();
      if (ev.dataset.even === "gear") { var eg = H.gear.even(); this.innerHTML = H.gear.sheet("강화 <b>" + eg.n + "번</b> 했어요 · 명성 -" + V.num(eg.paid)); }
      else { var es = V.even(), et = []; for (var ek in es) et.push(V.STATS[ek].name + " +" + es[ek]); this.innerHTML = stats(et.join(" · ")); }
      data = V.load(); this.scrollTop = 0; points(); return;
    }
    if (f) { if (f.disabled) return; var note = H.gear.press(f.dataset.fuse); if (note) { L.audio.unlock(); H.sfx[note.big ? "win" : note.up ? "level" : "pick"](); } this.innerHTML = H.gear.sheet(note && note.text); this.scrollTop = f.dataset.fuse === "all" ? 0 : top; points(); return; }
    var rs = e.target.closest("[data-reset]");
    if (rs) {
      var nd = rs.dataset.reset === "nd";
      if (!rs.classList.contains("on")) { rs.classList.add("on"); rs.innerHTML = "정말요? " + (nd ? "능력치가" : "모든 강화가") + " 0이 돼요<br />한 번 더 누르면 " + (nd ? "환영내단 " : "명성 ") + V.num(+rs.dataset.sum) + "을 돌려받아요"; return; }
      V.reset(rs.dataset.reset); L.audio.unlock(); H.sfx.pick(); data = V.load(); this.innerHTML = nd ? stats() : H.gear.info(rs.dataset.kind); this.scrollTop = 0; points(); return;
    }
    var b = e.target.closest("[data-up]"); if (!b || b.disabled) return;
    if (V.raise(b.dataset.up, +b.dataset.n)) { L.audio.unlock(); H.sfx.pick(); data = V.load(); }
    var y = this.scrollTop; this.innerHTML = stats(); this.scrollTop = y; points();
  });
  var loading = null;
  function music() {
    H.music.set(list()); $("load-status").textContent = "음악 불러오는 중…";
    var me = (loading = H.music.load().then(function () { if (me === loading) $("load-status").textContent = ""; }, function (e) { if (me === loading) { loading = null; $("load-status").textContent = "음악을 못 불러왔어요. 시작을 다시 눌러 주세요. (" + e.message + ")"; } throw e; }));
    me.catch(function () {});
    return me;
  }
  document.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { if (tri) mode(Math.max(1, Math.min(T.MAX, tri + +b.dataset.go))); else lv = clampLv(lv + +b.dataset.go); lobby(); music(); }; });
  document.querySelectorAll("[data-mode]").forEach(function (b) { b.onclick = function () { all = b.dataset.mode === "2"; mode(+b.dataset.mode ? T.data(V.load()).n || 1 : 0); lobby(); music(); }; });

  // 단 고르기: 도전할 단 + 등급마다 파밍할 단
  function picks() {
    function b(n, t) { return '<button type="button" data-lv="' + n + '"' + (n === lv ? ' class="on"' : "") + ">" + n + "단<small>" + t + "</small></button>"; }
    function pay(w) { return "명성 +" + V.num(w[0]) + " · 내단 +" + V.num(w[1]); }
    var h = data.best < V.MAX ? '<div class="ht-pick"><div><b>도전</b><small>' + H.gear.drops(data.best + 1) + "<br />처음 깨면 " + pay(V.first(data.best + 1)) + "</small></div>" + b(data.best + 1, "새로운 단") + "</div>" : "", GR = H.gear.GRADES;
    GR.forEach(function (g, i) {
      if (g.at > data.best) return; var hi = Math.min(data.best, GR[i + 1] ? GR[i + 1].at - 1 : V.MAX), l = [], n;
      for (n = g.at; n <= hi; n++) if (n === g.at || H.gear.best(n) > H.gear.best(n - 1)) l.push(n); // 새 단계가 나오기 시작하는 단들
      if (l[l.length - 1] !== hi) l.push(hi);
      h += '<h4 style="color:rgb(' + g.c + ')">' + g.name + " 장비 파밍</h4>" + l.map(function (n) { return '<div class="ht-pick"><div><b>' + H.gear.drops(n) + "</b><small>깰 때마다 " + pay(V.base(n)) + "</small></div>" + b(n, n === data.best ? "가장 높음" : "파밍") + "</div>"; }).join("");
    });
    return h + '<p class="ht-tip">단이 오를수록 명성 · 환영내단이 늘고, 같은 등급 안에서는 장비가 더 자주, 더 높은 단계로 떨어져요<br />그 사이의 단은 준비 화면의 ◀ ▶ 로 골라요</p>';
  }

  // 하는 법 · 조합표
  function sheet(kind) {
    var h = "", k;
    function rec(a, b, c) { return '<div class="ht-rec">' + a + " → <b>" + b + "</b><small>" + c + "</small></div>"; }
    if (kind === "how") h = '<div class="ht-rec"><b>왼쪽</b> 끌어서 움직이기<small>컴퓨터: WASD · 방향키</small></div><div class="ht-rec"><b>오른쪽 혼구슬</b> 고리가 버튼에 닿는 박자에 톡!<small>컴퓨터: 스페이스 · 정확할수록 세요</small></div><div class="ht-rec"><b>빨강 · 금색 구슬</b> 박자에 누른 채 있으면 적 사이를 튕겨 다녀요<small>빨강은 불, 금색은 번개 속성<br />손을 떼면 닿았던 적 모두에게 다단히트! 오래 튕길수록 여러 번 때려요<br />튕긴 한 대, 터진 한 대가 모두 박자 한 번으로 쳐져서 「3박마다」 같은 스킬도 그만큼 다 나가요</small></div><div class="ht-rec"><b>앨범 바꾸기</b> 위쪽 <b>LP</b>를 누르면 싸우는 도중에도 노래가 바뀌어요<small>컴퓨터: E · 누를 때마다 다음 앨범<br />느린 곡: 한 방이 세고 스킬이 넓어요. 주인 강시가 렙업할 때마다 범위와 범위 피해가 커져요<br />빠른 곡: 부적이 맞은 자리에 다단히트(연타). 주인 강시가 렙업할 때마다 세지고, 3레벨마다 한 번 더 때려요</small></div><div class="ht-rec"><b>언덕</b> 계단이나 옆 비탈로 걸어 올라가요. 벼랑으로는 못 올라가지만 뛰어내릴 수는 있어요<small>원귀는 벼랑도 넘어오지만 그동안 느려져요</small></div><div class="ht-rec"><b>서낭당 지키기</b> 언덕 위 <b>원 안에서</b> 박자를 맞히면 괘가 켜지고, 여덟 개가 다 켜지면 <b>축복</b> 셋 중 하나를 골라요<small>원 안에서는 받는 피해 -25%, 혼 조각이 멀리서도 딸려 와요 · 대신 원귀가 더 몰려와요<br />머리 위 여덟 칸 게이지가 다 차면 완성이에요. 원을 벗어나면 게이지가 붉어지고, 3초가 지나면 괘가 하나씩 꺼져요<br />노란 화살표 = 가장 가까운 서낭당이나 봉인된 비석 (서낭당 하나를 지키면 20초 쉼) · 빨간 화살표 = 화면 밖의 본체나 봉인 대장 · 하늘색 화살표 = 차원문</small></div><div class="ht-rec"><b>봉인된 비석</b> 길쭉한 언덕의 비석 곁에서 박자를 네 번 맞히면 <b>봉인 대장</b>이 깨어나요<small>훨씬 질기고 빠르고 아파요 · 다스리면 스킬 고르기 +2번 · 안 건드리면 아무 일도 없어요</small></div><div class="ht-rec"><b>차원문</b> 정해진 수의 사념체를 다스리면 근처에 문이 열려요. 들어가면 <b>본체만 있는 보스방</b>이에요<small>방의 모습은 원귀마다 달라요<br />문은 안 닫혀요. 더 모으고 싶으면 밖에서 계속 싸워도 돼요 · 대신 오래 있을수록 새로 나오는 사념체가 세져요<br />들어가면 못 돌아와요. 떨어진 혼 조각과 장비는 들어갈 때 모두 챙겨요</small></div><div class="ht-rec"><b>본체 공략</b> 기술은 늘 <b>돌진 → 혼불 기둥 → 원혼탄</b> 차례예요<small>돌진: 빨간 길의 끝이 <b>노란색</b>이면 벽에 부딪혀요. 부딪힌 본체는 2.4초 기절하고, 그동안 피해를 1.5배 받아요 · 안 부딪히면 곧바로 한 번 더 달려와요 (분노하면 세 번까지)<br />혼불 기둥: 바닥의 고리가 다 조여드는 박자에 솟아요. 그 전에 비켜요 · 걷고 있으면 가려는 자리에도 하나 더 솟아요<br />원혼탄: 사방으로 두 겹 퍼져요 (분노하면 세 겹). 멀리 있을수록 사이가 넓어요</small></div><div class="ht-rec"><b>떼거지</b> 보스방에 들어가기 전까지 30초마다 사념체가 떼로 몰려와요<small>뿔피리와 북소리가 들리면 준비하세요</small></div><div class="ht-rec"><b>무아지경</b> PERFECT 를 이어 가면 공격이 40%까지 세지고 덜 아파요<small>20번 이으면 가득 · GREAT 는 반으로 줄고, GOOD · MISS 는 풀려요</small></div><div class="ht-rec"><b>부하 원귀</b> 대장마다 근거리 · 원거리 · 방해하는 하급 원귀가 섞여 나와요<small>붉은 길과 동그라미가 보이면 피하세요</small></div><div class="ht-rec"><b>스킬 고르기</b> 깨달음은 쌓이기만 하고 싸움은 안 멈춰요. 왼쪽 위 <b>「스킬」 표시</b>를 누르면 멈추고 골라요<small>컴퓨터: Q 로 열고 닫기 · 1 · 2 · 3 으로 고르기 · 나중에 골라도 사라지지 않아요</small></div><div class="ht-rec"><b>카드</b> 공격 스킬 5개와 패시브 5개를 골라 키워요. 공격 10단계 + 짝 패시브 = <b>진화!</b><small>카드마다 힘 · 넓이 · 개수 · 빠르기 가운데 오르는 것이 달라요. 레어 · 유니크 · 전설일수록 크게 오르고 단계도 더 올라요. 5개가 차면 그 5개만 나와요</small></div><div class="ht-rec"><b>노래</b> 한 곡이 다 끝나야 다음 곡으로 넘어가요<small>본체가 나와도, 스킬을 고르는 동안에도, 다음 판으로 가도 이어져요. 깰 때마다 명성과 환영내단을 받아요. 명성으로 무기와 방어구를 강화하고, 환영내단으로 능력치를 올려요. 처음 깬 단은 정수도 얻어요. 앨범에서 노래를 좋은 등급으로 깨 두면 둘 다 더 받아요</small></div><div class="ht-rec"><b>장비</b> 원귀를 잡으면 가끔 떨어져요. 다가가면 주워요<small>똑같은 것 5개를 합성하면 확률로 승격해요. 5단계 다음은 다음 등급이에요. 장비를 누르면 이름과 효과를 모두 볼 수 있어요. 이번에 주운 것은 판이 끝나야 내 것이 돼요. 지거나 도중에 나가면 5개마다 3개를 반납해요 (좋은 것부터 남아요). 다음 단이 어려우면 단 숫자를 눌러 이전 단에서 파밍해 보세요</small></div>';
    else if (kind === "pick") h = picks();
    else if (kind === "stat") h = stats();
    else if (kind === "gear") h = H.gear.sheet();
    else {
      h = "<h4>진화 · 공격 스킬 10단계 + 짝 패시브 (1단계만 있어도 돼요)</h4>"; for (k in X.EVO) h += rec(X.ARTS[k].name + " + " + X.WAYS[X.EVO[k].way].name, X.EVO[k].name, X.EVO[k].desc);
      h += "<h4>속성 반응 · 한 적에게 두 속성이 겹치면</h4>" + rec("불 + 얼음", X.REACT["fire+ice"].name, X.REACT["fire+ice"].desc) + rec("얼음 + 번개", X.REACT["bolt+ice"].name, X.REACT["bolt+ice"].desc) + rec("불 + 번개", X.REACT["bolt+fire"].name, X.REACT["bolt+fire"].desc);
      h += "<h4>동료</h4>" + '<div class="ht-rec">맨 앞 <b>선봉</b>의 술법을 가지고 시작해요</div><div class="ht-rec"><b>같은 술법 둘 이상</b><small>그 술법 피해 +40% · 모든 피해 +15%</small></div><div class="ht-rec"><b>불 · 얼음 · 번개</b> 동료를 모두<small>속성 반응 피해 +50% · 모든 피해 +15% (화염진 · 얼음꽃 · 낙뢰)</small></div><div class="ht-rec"><b>♪ 맞는 노래</b><small>그 곡이 나오는 동안 그 동료의 공격 +20%</small></div>';
    }
    $("sheet-title").textContent = { how: "하는 법", pick: "단 고르기", stat: "능력치", gear: "장비", book: "조합표" }[kind]; $("sheet-body").innerHTML = h; $("sheet-body").scrollTop = 0; $("sheet").classList.remove("hidden");
  }
  document.querySelectorAll("[data-open]").forEach(function (b) { b.onclick = function () { if (b.dataset.open === "pick" && tri) return; sheet(b.dataset.open); }; });
  $("btn-sheet").onclick = function () { $("sheet").classList.add("hidden"); if (H.state === "lobby") lobby(); };

  // ---------- 수련 ----------
  // 버벅임 살피기: 수련 내내 90장마다 재어 봄
  // - 1초에 120장 화면인데 못 따라가면 60장으로 고르게 (들쭉날쭉한 것보다 부드럽고 폰도 덜 뜨거움)
  // - 그래도 1초에 48장이 안 되면 그림을 한 단계씩 성기게. 성기게 해도 안 빨라지면(절전 모드처럼 원래 느린 화면) 되돌리고 그만
  var ft = [], FINE = [2, 1.6, 1.3, 1], fi = 0, before = 0, half = false, still = false;
  function pace(ms) {
    if (still || ms > 200) return;
    ft.push(ms); if (ft.length < 90) return;
    ft.sort(function (x, y) { return x - y; }); var fast = ft[9], mid = ft[45], late = ft.filter(function (x) { return x > fast * 1.5; }).length; ft = [];
    if (!half && fast < 9.6) { if (late > 27) half = true; return; }
    if (before && mid > before * 0.92) { still = true; fi--; H.draw.quality(FINE[fi]); return; }
    before = 0;
    if (mid > 21 && fi < 3) { before = mid; fi++; H.draw.quality(FINE[fi]); }
  }
  H.state = "lobby";
  function screen(id) { ["start-screen", "card-screen", "pause-screen", "result-screen"].forEach(function (s) { $(s).classList.toggle("hidden", s !== id); }); $("btn-pause").classList.toggle("hidden", !!id); if (id) { H.pick.hide(); H.song.hide(); } }
  function begin(gate, again) { H.test2.on = all; // again = 저장해 둔 데서 이어 하기 · gate = 준비 화면에서 시작: 이계의 문 연출부터
    if (busy) return; busy = true; var old = !all && again && keep && keep.n === tri ? keep : null; if (!all) keep = null; if (!old && !all) { H.gear.settle(false); T.drop(); } // 멈춤 화면에서 처음부터 다시 = 진 것 (이어 하기만 그대로)
    L.audio.unlock(); var c = L.audio.getContext(); if (c.state !== "running") c.resume();
    H.flat = !!tri; var st = tri ? T.stage(tri) : V.stage(lv), cfg = { st: st, foe: foeAt(lv), foe2: st.tr.twin ? (one || POOL.length < 2 ? foeAt(lv) : foeAt(lv + 1)) : null, party: (old ? old.party.filter(ok) : party).map(unit), team: H.minion.team(foeAt(lv)), me: V.body(V.load().up, H.gear.bonus(V.load())) };
    cfg.first = V.load().best < 1 && !all; if (all) { st = cfg.st = H.test2.stage(st); gate = false; } // 첫 안내 (hunt_guide.js)
    if (tri) { cfg.me = T.me(tri); cfg.first = cfg.first && !T.data(V.load()).best; } else if (TEST && lv > data.best + 1) cfg.me = V.ready(lv); // 시험으로 건너뛴 단은 필요한 장비와 점수를 다 갖춘 셈 치고
    $("btn-start").disabled = $("btn-retry").disabled = true;
    (H.music.ready() ? Promise.resolve() : music()).then(function () { return H.draw.ready(cfg); }).then(function () { return gate === true && H.gate ? H.gate.ready() : false; }).then(function (show) {
      busy = false; $("btn-start").disabled = $("btn-retry").disabled = false;
      var fight = function () {
      H.input.clear(); H.song.reset(); H.music.start(); H.world.start(cfg); H.warm.reset(); if (old) T.resume(old); last = 0; screen("");
      if (all) { H.test2.begin(); H.onSong(); H.draw.scene(function () {}); H.world.step(0.001); H.draw.frame(H.W, 0); H.state = "warm"; H.warm.all(Object.keys(H.rules.EVO), 1.5).then(function () { if (H.state === "warm") go(); }); } else H.state = "play"; // 테스트2 는 열 기술의 그림을 먼저 만들고 시작
      var t = V.TIERS[st.tier]; if (tri) H.banner(old ? Math.floor(H.W.t / 60) + "분부터 이어서" : T.name(tri) + " · " + foeAt(lv).name, foeAt(lv).color); else H.banner(lv + "단 · " + (t.at === lv && lv > 1 ? ro(t.name) + " 진화!" : foeAt(lv).name), "rgb(" + t.c + ")");
      };
      if (show) { H.state = "gate"; H.music.dim(0.4); H.music.second(); last = 0; screen(""); $("btn-pause").classList.add("hidden"); H.gate.play(fight); } else fight();
    }, function () { busy = false; $("btn-start").disabled = $("btn-retry").disabled = false; toLobby(); });
  }
  function hold(state, id) { H.state = state; H.input.clear(); if (state !== "card") H.music.pause(); // 스킬을 고르는 동안 노래는 계속
    if (id) screen(id); }
  function go() { L.audio.getContext().resume(); if (H.music.live()) { H.onSong(); H.W.lead = Math.ceil(H.music.beat()) + 1; H.W.pressed = H.W.lead - 1; } else { H.W.lead = Math.max(H.W.lead, H.music.beat()); H.music.resume(2); } last = 0; H.state = "play"; screen(""); } // 두 박을 먼저 듣고 이어서
  H.hold = hold; H.go = go; // 스킬 고르기 화면이 씀 (hunt_pick.js)
  function pause() {
    if (H.state !== "play" || H.W.over) return;
    hold("pause", "pause-screen"); $("build").classList.toggle("t2", H.test2.on); if (H.test2.on) { H.test2.menu($("build")); return; } $("build").innerHTML = H.arts.list().map(function (a) { return '<span class="' + (a[2] ? "e" : a[4] ? "" : "w") + '">' + a[3] + " " + (a[2] ? "진화" : a[1] + "단계") + (a[5] ? "<small>" + a[5] + "</small>" : "") + "</span>"; }).join("");
  }

  function finish() {
    H.world.sweep(); var W = H.W, win = W.over === "win", n = W.n, all = n.PERFECT + n.GREAT + n.GOOD + n.MISS, f = W.cfg.foe;
    H.state = "result"; H.input.clear();
    var acc = all ? Math.round((n.PERFECT + n.GREAT * 0.85 + n.GOOD * 0.65) / all * 100) : 0, fresh = win && (tri ? !T.done(tri) : lv > V.load().best), gifts = H.test2.on ? [["", "테스트2 · 기록과 보상은 남지 않아요"]] : tri ? (win ? T.clear(tri, W) : T.lose(tri, T.progress(W), W)) : win ? V.clear(lv) : V.lose(lv, V.progress(W)), box = H.test2.on ? { kept: [], all: 0 } : H.gear.settle(win, tri && W.room ? 1 : 3), got = {}; if (tri && !H.test2.on) T.drop();
    box.kept.forEach(function (it) { got[it[1]] = (got[it[1]] || 0) + 1; }); for (var gr in got) gifts.push(["", '<u style="color:rgb(' + H.gear.GRADES[gr].c + ')">' + H.gear.GRADES[gr].name + "</u> 장비 +" + got[gr]]);
    if (box.all > box.kept.length) gifts.push(["", "주운 장비 " + box.all + "개 중 " + (box.all - box.kept.length) + "개 반납"]);
    data = V.load();
    // 큰 단추(main)와 파밍 단추(side)가 갈 단: 처음 깸 → 다음 단 · 또 하기 | 다시 깸 → 또 하기 · 도전할 단 | 짐 → 다시 · 이전 단
    main = fresh ? clampLv(lv + 1) : lv; side = fresh ? (main === lv ? 0 : lv) : win ? (data.best < V.MAX ? data.best + 1 : 0) : lv - 1;
    if (tri) { main = fresh && !H.test2.on ? Math.min(T.MAX, tri + 1) : tri; side = 0; }
    $("result-title").textContent = (H.test2.on ? "테스트2" : tri ? T.name(tri) : lv + "단") + " " + (win ? (tri ? "완료!" : "다스림 완료!") : "실패…");
    $("result-hero").innerHTML = H.result.html(W, win, win ? f.name + "의 마음이 가라앉았어요" : (W.phase > 2 ? "본체" : W.phase > 1 ? "큰 사념체" : "작은 사념체") + " 앞에서 이단이 쓰러짐");
    var m = Math.floor(W.t / 60), tiles = [["다스린 수", W.kills], ["정확도", acc + "%"], ["최고 콤보", W.best], ["걸린 시간", m + ":" + ("0" + Math.floor(W.t % 60)).slice(-2)], ["조합 완성", W.evos + "개"], ["속성 반응", W.reacts + "번"]];
    $("result-body").innerHTML = (gifts.length ? '<div class="rs-gifts">' + gifts.map(function (g) { return '<span class="rs-chip ' + g[0] + '">' + g[1] + "</span>"; }).join("") + "</div>" : "") +
      '<div class="rs-tiles">' + tiles.map(function (t) { return '<div class="rs-tile"><b>' + t[1] + "</b><span>" + t[0] + "</span></div>"; }).join("") + "</div>";
    if (tri) $("btn-retry").textContent = main !== tri ? "▶ " + T.name(main) : win ? "↺ 또 " + T.name(tri) : "↺ 다시"; else $("btn-retry").textContent = main !== lv ? "▶ " + main + "단" : win ? "↺ 또 " + lv + "단" : "↺ 다시"; $("btn-village-back").textContent = "준비 화면";
    $("btn-farm").classList.toggle("hidden", !side); $("btn-farm").textContent = fresh ? "↺ " + side + "단 또 하기 (파밍)" : win ? "▶ " + side + "단 도전하기" : "◀ " + side + "단에서 파밍하기";
    points(); screen("result-screen"); H.result.play(W, win); H.music.rest();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (H.state === "gate") { var gd = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; H.gate.frame(gd); return; }
    if (H.state !== "play") { last = 0; if (H.state === "card" || H.state === "pause") H.warm.idle(); return; }
    if (half && last && now - last < 13) return;
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; if (last) pace(now - last); last = now;
    // 전화 · 알림으로 소리 엔진이 잠들면 박자도 멈춤 → 깨워 보고, 안 되면 멈춤 화면으로
    if (L.audio.getContext().state !== "running") { mute += dt; L.audio.getContext().resume(); if (mute > 1.2) { mute = 0; pause(); return; } } else mute = 0;
    H.world.step(H.fx.time(dt)); H.draw.frame(H.W, dt);
    H.pick.chip(); H.song.show();
    if (H.W.over && H.W.endT > (H.W.over === "lose" ? 2.2 : 2) && H.state === "play") finish();
  }
  function toLobby() { H.state = "lobby"; screen("start-screen"); lobby(); music(); }

  $("btn-start").onclick = function () { begin(true, true); }; $("btn-fresh").onclick = function () { if (keep && keep.n !== tri) { mode(keep.n); lobby(); music(); } else begin(true); }; $("btn-again").onclick = function () { begin(false); };
  function jump(n) { if (busy) return; if (tri) { if (n !== tri) { mode(n); lobby(); music(); } } else if (n !== lv) { lv = clampLv(n); lobby(); music(); } begin(); }
  $("btn-retry").onclick = function () { jump(main); }; $("btn-farm").onclick = function () { jump(side); };
  $("btn-village-back").onclick = function () { if (tri) mode(main); else lv = clampLv(main); toLobby(); };
  $("btn-resume").onclick = go; $("btn-pause").onclick = pause; $("btn-leave").onclick = function () { window.location.href = "./index.html?village=1"; };
  var away = false; document.addEventListener("visibilitychange", function () { if (document.hidden) { pause(); if (H.music.live()) { away = true; H.music.pause(); } } else if (away) { away = false; if (H.state !== "pause") H.music.resume(0); } }); // 다른 앱으로 가면 노래도 쉼
  H.draw.init($("hunt-canvas")); H.input.attach($("hunt-canvas")); H.draw.rest();
  lobby(); music(); requestAnimationFrame(frame);
})();
