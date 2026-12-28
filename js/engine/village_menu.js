/**
 * 마을 메뉴 (☰) — 게임은 마을에서 시작하고, 모든 목록은 이 메뉴에서 본다
 * - ☰ 메뉴를 누르면 왼쪽에서 판이 미끄러져 나온다 (바깥을 누르거나 ✕ 로 닫기)
 * - 목록 제목을 누르면 그 아래로 내용이 쭉 펼쳐진다 (한 번에 하나만)
 *   🧙 이단 · 💿 앨범 모음 · 👻 원귀 도감 · 🐾 동료 · 🧭 바로가기 · ⚙️ 설정
 * - 첫 화면(표지)을 누르면 메뉴 대신 마을로 바로 들어간다 (?menu=1 로 돌아와도 마을)
 * 원귀 도감: 대장 = GangsiSpirits.won() (이기면 정화) · 하급 = localStorage "gangsi_low_dex" (battle_main.js 가 적음)
 */
(function () {
  var L = window.GangsiLab, S = L && L.stage, M = window.Moshan;
  var ui = document.getElementById("village-ui");
  if (!ui || !M) return;
  function $(id) { return document.getElementById(id); }
  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ── 게임 시작 = 마을 ──
  function openVillage() { var b = $("btn-village"); if (b) b.click(); }
  var cover = $("cover-screen");
  if (/[?&]menu=1/.test(window.location.search)) openVillage();
  else if (cover && !cover.classList.contains("hidden")) {
    var went = false;
    var go = function () { if (went) return; went = true; window.setTimeout(openVillage, 60); };
    cover.addEventListener("pointerup", go);
    cover.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") go(); });
  }

  // ── 버튼 + 판 ──
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "v-menu-btn";
  btn.className = "v-btn v-menu-btn";
  btn.innerHTML = "☰ 메뉴";
  ui.appendChild(btn);

  var wrap = document.createElement("div");
  wrap.className = "vm";
  wrap.innerHTML = '<div class="vm-dim"></div><aside class="vm-panel" aria-label="마을 메뉴">' +
    '<header class="vm-top"><b>이단 퇴마사</b><button type="button" class="vm-x" aria-label="닫기">✕</button></header>' +
    '<div class="vm-list"></div></aside>';
  document.body.appendChild(wrap);
  var list = wrap.querySelector(".vm-list");

  var SECTIONS = [
    { id: "hero", icon: "", name: "김이단", sub: heroSub, body: heroBody },
    { id: "album", icon: "", name: "앨범 모음", sub: albumSub, body: albumBody },
    { id: "dex", icon: "", name: "원귀 도감", sub: dexSub, body: dexBody },
    { id: "pet", icon: "", name: "동료", sub: petSub, body: petBody },
    { id: "go", icon: "", name: "바로가기", sub: function () { return "부적 대전 · 리듬 연습"; }, body: goBody },
    { id: "set", icon: "", name: "설정", sub: function () { return "소리 · 기록 백업"; }, body: setBody }
  ];
  // 명상수련: 누르면 바로 감 (정화한 원귀가 없으면 안내만 나옴)
  function meditSub() { var b = 0; try { b = (JSON.parse(window.localStorage.getItem("gangsi_medit_v1") || "null") || {}).best || 0; } catch (e) {} return Math.min(2000, b + 1) + "단부터 바로 시작 · 정화한 원귀 다스리기"; }
  SECTIONS.unshift({ id: "medit", icon: "", name: "명상수련", sub: meditSub, href: "./hunt.html" });
  var openId = null;

  function render() {
    list.innerHTML = SECTIONS.map(function (s) {
      var on = s.id === openId;
      return '<section class="vm-sec' + (on ? " open" : "") + '" data-sec="' + s.id + '">' +
        '<button type="button" class="vm-head"><span><b>' + esc(s.name) + "</b><small>" + esc(s.sub()) + "</small></span><em>" + (s.href ? "▸" : "▾") + "</em></button>" +
        '<div class="vm-body"><div class="vm-in">' + (on ? s.body() : "") + "</div></div></section>";
    }).join("");
  }
  function toggle(id) {
    var link = SECTIONS.filter(function (x) { return x.id === id && x.href; })[0];
    if (link) { window.location.href = link.href; return; }
    var was = openId;
    if (window.GangsiPetInfo) window.GangsiPetInfo.close();
    openId = was === id ? null : id;
    // 닫히는 칸은 내용을 남겨둔 채 접고, 새 칸은 내용을 채운 뒤 펼친다
    list.querySelectorAll(".vm-sec").forEach(function (el) {
      var sid = el.getAttribute("data-sec"), s = SECTIONS.filter(function (x) { return x.id === sid; })[0];
      if (sid === openId) {
        el.querySelector(".vm-in").innerHTML = s.body();
        void el.offsetHeight;
        el.classList.add("open");
        splash(el.querySelector(".vm-head"));
        window.setTimeout(function () { el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 340);
      } else {
        el.classList.remove("open");
        el.querySelectorAll(".vm-drop,.vm-drip").forEach(function (d) { d.remove(); }); // 닫힌 칸의 붉은 먹 방울은 지우기
      }
    });
    if (openId) swish(); else tick();
  }
  // 붉은 먹이 쓰윽 지나가며 튀는 방울 + 흘러내림 (붓 끝을 따라 시간차로)
  function splash(head) {
    if (!head) return;
    head.querySelectorAll(".vm-drop,.vm-drip").forEach(function (d) { d.remove(); });
    var w = head.clientWidth, h = head.clientHeight;
    for (var i = 0; i < 16; i++) {
      var f = Math.random(), d = document.createElement("s"), r = 2 + Math.random() * (f > 0.75 ? 7 : 4);
      d.className = "vm-drop";
      d.style.cssText = "left:" + (f * w * 0.95) + "px;top:" + (h * (0.25 + Math.random() * 0.5)) + "px;width:" + r + "px;height:" + r + "px;" +
        "--dx:" + (8 + Math.random() * 26) + "px;--dy:" + ((Math.random() - 0.5) * h * 0.9) + "px;animation-delay:" + (f * 0.3).toFixed(3) + "s";
      head.appendChild(d);
    }
    [0.2, 0.78].forEach(function (f, k) {
      var d = document.createElement("s");
      d.className = "vm-drip";
      d.style.cssText = "left:" + (f * w + Math.random() * 20) + "px;top:" + (h * 0.78) + "px;--h:" + (10 + Math.random() * 16) + "px;animation-delay:" + (0.3 + k * 0.12) + "s";
      head.appendChild(d);
    });
  }
  // '스윽—' 붓 긋는 소리 (잡음을 거르면서 높낮이를 쓸어 올림, 파일 없이)
  function swish() {
    var a = M.engine.audio;
    if (!a || a.isMuted()) return;
    var ctx = a.getContext();
    if (!ctx) return;
    var t = ctx.currentTime + 0.005, len = 0.34, n = Math.floor(ctx.sampleRate * len);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0);
    for (var i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf;
    bp.type = "bandpass";
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(3800, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + len + 0.02);
  }
  function open() {
    render();
    wrap.classList.add("on");
    tick();
  }
  function close() { wrap.classList.remove("on"); }

  btn.addEventListener("click", open);
  wrap.querySelector(".vm-dim").addEventListener("click", close);
  wrap.querySelector(".vm-x").addEventListener("click", close);
  list.addEventListener("click", function (e) {
    var head = e.target.closest(".vm-head");
    if (head) { toggle(head.parentNode.getAttribute("data-sec")); return; }
    var act = e.target.closest("[data-act]");
    if (act) action(act.getAttribute("data-act"), act.getAttribute("data-id"), act);
  });

  // 짧은 '톡' (파일 없이 합성)
  function tick() {
    var a = M.engine.audio;
    if (!a || a.isMuted()) return;
    var ctx = a.getContext();
    if (!ctx) return;
    var t = ctx.currentTime + 0.005, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(880, t);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.06);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.09);
  }

  // ── 🧙 이단 ──
  var H = window.GangsiHero;
  function heroSub() { if (!H) return ""; var h = H.get(); return "Lv." + h.lv + " · 부적 종이 " + (H.paperOf(h.lv) ? H.PAPERS[H.paperOf(h.lv)].name : "먹판"); }
  function heroBody() {
    if (!H) return "";
    var h = H.get(), max = h.lv >= H.MAX, pct = max ? 100 : Math.round(h.exp / H.need(h.lv) * 100);
    var papers = H.PAPERS.map(function (p, i) {
      var name = i ? p.name : "먹판", lv = i ? p.lv : 1, got = h.lv >= lv;
      return '<li class="' + (got ? "got" : "") + '"><span class="vm-paper p' + i + '"></span><b>' + esc(name) + "</b><small>" + (got ? "열림" : "Lv." + lv) + "</small></li>";
    }).join("");
    return '<div class="vm-hero"><img src="./assets/chars/kim_idan_portrait.webp?v=1" alt="" onerror="this.style.visibility=\'hidden\'">' +
      "<div><b>Lv." + h.lv + (max ? " (최대)" : "") + "</b>" +
      '<div class="vm-bar"><i style="width:' + pct + '%"></i></div><small>' + (max ? "최고 레벨!" : "경험치 " + h.exp + " / " + H.need(h.lv)) + "</small>" +
      "<small>원귀를 잡으면 경험치 (하급 50 · 대장 150)</small></div></div>" +
      '<ul class="vm-papers">' + papers + "</ul>";
  }

  // ── 💿 앨범 모음 ──
  function songs() {
    if (!S || !S.SONGS) return [];
    var order = S.SONG_ORDER || Object.keys(S.SONGS), rec = {};
    (L.records ? L.records.list() : []).forEach(function (r) { rec[r.id] = r; });
    return order.map(function (id) {
      var s = S.SONGS[id];
      if (!s) return null;
      var opened = !L.rewards || !L.rewards.songOpen || L.rewards.songOpen(id);
      return { id: id, s: s, r: rec[id], open: opened };
    }).filter(Boolean);
  }
  function albumSub() {
    var a = songs(), done = a.filter(function (x) { return x.r; }).length, opened = a.filter(function (x) { return x.open; }).length;
    return opened + "곡 열림 · " + done + "곡 완주";
  }
  function albumBody() {
    var a = songs();
    if (!a.length) return '<p class="vm-empty">아직 곡이 없어요</p>';
    return '<div class="vm-songs">' + a.map(function (x) {
      var s = x.s, face = s.owner ? "background-image:url(./assets/chars/" + esc(s.owner) + "_portrait.webp?v=" + (s.ownerVer || 1) + ");" : "";
      var rank = !x.open ? '<em class="lock"></em>' : x.r ? '<em class="rk rank-' + esc(x.r.bestRank) + '">' + esc(x.r.bestRank) + (x.r.fullCombo ? "<small>FC</small>" : "") + "</em>" : '<em class="new"></em>';
      return '<button type="button" class="vm-song' + (x.open ? "" : " locked") + '" data-act="song" data-id="' + esc(x.id) + '">' +
        '<span class="vm-lp" style="--lp:' + esc(s.lpColor || "#ffd457") + '"><span style="' + face + '"></span></span>' +
        "<span><b>" + esc(x.open ? s.title : "???") + "</b><small>" + (x.open ? (s.ownerName ? "" + esc(s.ownerName) + " · " : "") + esc(s.bpm) + " BPM" + (x.r ? " · " + esc(x.r.plays) + "회" : "") : "동료를 구하면 열려요") + "</small></span>" + rank + "</button>";
    }).join("") + "</div>";
  }

  // ── 👻 원귀 도감 ──
  var G = window.GangsiSpirits;
  function lowDex() { try { return JSON.parse(window.localStorage.getItem("gangsi_low_dex") || "[]"); } catch (e) { return []; } }
  function dexSub() {
    if (!G) return "";
    var w = G.won().length, ld = lowDex(), lp = G.lowWon();
    var lo = G.LOWER.filter(function (l) { return ld.indexOf(l.id) >= 0 || lp.indexOf(l.id) >= 0; }).length;
    return "대장 " + w + "/" + G.LIST.length + " · 하급 " + lo + "/" + G.LOWER.length;
  }
  function tile(key, d, img, state) {
    var label = { pet: "동료", won: "정화", beat: "이김", none: "" }[state];
    return '<button type="button" class="vm-ghost ' + state + '" data-act="ghost" data-id="' + key + '" style="--c:' + esc(d.color) + '">' +
      '<span class="vm-gimg"><img src="' + esc(img) + '" alt="" loading="lazy"></span><b>' + (state === "none" ? "???" : esc(d.name)) + "</b>" +
      (label ? "<small>" + label + "</small>" : "") + "</button>";
  }
  function dexBody() {
    if (!G) return "";
    var ld = lowDex(), lp = G.lowWon();
    var boss = G.LIST.map(function (b) {
      return tile("ev_" + b.id, b, G.img(b.id, "portrait"), G.isPet("ev_" + b.id) ? "pet" : G.isWon(b.id) ? "won" : "none");
    }).join("");
    var low = G.LOWER.map(function (l) {
      return tile("lw_" + l.id, l, G.lowImg(l.id, "portrait"), lp.indexOf(l.id) >= 0 ? "pet" : ld.indexOf(l.id) >= 0 ? "beat" : "none");
    }).join("");
    return '<div class="vm-detail hidden"></div>' +
      '<h4>대장 원귀 <small>배틀에서 이기면 정화 → 동료</small></h4><div class="vm-ghosts">' + boss + "</div>" +
      '<h4>하급 원귀 <small>밤에 마을 논 · 산 중턱 · 정상에 나와요</small></h4><div class="vm-ghosts">' + low + "</div>";
  }
  function ghostDetail(key, el) {
    var low = key.indexOf("lw_") === 0, id = key.slice(3), d = low ? G.lowById(id) : G.byId(id);
    var box = el.closest(".vm-in").querySelector(".vm-detail");
    if (!d || !box) return;
    if (el.classList.contains("none")) {
      box.innerHTML = '<p class="vm-empty">아직 만나지 못한 원귀예요. ' + (low ? "밤에 돌아다녀 보세요" : "부적 대전에서 만나요") + "</p>";
    } else {
      box.innerHTML = '<img src="' + esc(low ? G.lowImg(id, "full") : G.img(id, "full")) + '" alt="" onerror="this.src=\'' + esc(low ? G.lowImg(id, "portrait") : G.img(id, "portrait")) + '\'">' +
        "<div><b style=\"color:" + esc(d.color) + '">' + esc(d.name) + "</b><small>" + (low ? "하급 원귀" : "대장 원귀") + "</small>" +
        "<p>기술: " + (d.skills || []).map(esc).join(" · ") + "</p></div>";
    }
    box.classList.remove("hidden");
    box.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  // ── 🐾 펫 ──
  function petList() {
    var a = [];
    var PQ = M.engine.petQuest, R = L && L.rewards; // 퀘스트 펫 (미미 · 유나 · 나비 …): 얻었으면 함께, 아직이면 ??? + 힌트
    if (PQ) PQ.pets.forEach(function (p) {
      var have = p.reward ? !!(R && R.has(p.reward)) : PQ.owned().some(function (o) { return o.id === p.id; });
      a.push({ id: p.id, name: have ? p.name : "???", img: "./assets/chars/" + p.sprite + "_portrait.webp?v=2", on: have,
        note: have ? "마을 · 배틀에서 함께해요" : (p.unknown || "어딘가의 강시") + (p.night ? " · 밤에 만나요" : "") });
    });
    if (G) G.pets().forEach(function (p) {
      var low = p.key.indexOf("lw_") === 0, id = p.key.slice(3);
      a.push({ id: p.key, name: p.name, img: low ? G.lowImg(id, "portrait") : G.img(id, "portrait"), on: true, note: "마을 · 배틀에서 함께해요" });
    });
    return a;
  }
  function petSub() { var n = petList().filter(function (p) { return p.on; }).length; return n ? n + "마리 함께하는 중" : "아직 없어요"; }
  function petBody() {
    var a = petList(), MP = M.engine.mapPet, can = MP && MP.all ? MP.all().map(function (x) { return x.id; }) : [], fol = MP && MP.following ? MP.following() : [];
    var html = can.length ? '<p class="vm-empty vm-follow-tip">마을에서 따라오는 동료 <b>' + fol.length + "/" + (MP.max || 3) + "</b> · 「따라오기」를 눌러 골라요</p>" : "";
    html += a.map(function (p) {
      var f = p.on && can.indexOf(p.id) >= 0 ? '<button type="button" class="vm-follow' + (fol.indexOf(p.id) >= 0 ? " on" : "") + '" data-act="follow" data-id="' + esc(p.id) + '">' +
        (fol.indexOf(p.id) >= 0 ? "따라오는 중" : "따라오기") + "</button>" : "";
      var GR = window.GangsiGrowth, more = p.on && window.GangsiPetInfo ? '<button type="button" class="vm-info" data-act="petinfo" data-id="' + esc(p.id) + '">' + (GR.can(p.id) ? "레벨업 ▲" : "정보") + "</button>" : "";
      return '<div class="vm-pet' + (p.on ? "" : " locked") + '"><img src="' + esc(p.img) + '" alt=""><span><b>' + esc(p.name) + (p.on && GR ? "<em>Lv." + GR.lv(p.id) + "</em>" : "") + "</b><small>" + esc(p.note) + "</small></span>" +
        (f || more ? '<div class="vm-pbtn">' + more + f + "</div>" : "") + "</div>";
    }).join("");
    var gold = L && L.rewards && L.rewards.has("mimi_gold");
    if (gold) html += '<button type="button" class="vm-act" data-act="skin">미미 옷 바꾸기</button>';
    return html + '<p class="vm-empty">동료는 마을에서 따라오고 배틀에도 나가요. 대장 원귀는 이기면 바로, 하급 원귀는 이길 때마다 4% 확률로 동료가 돼요</p>';
  }

  // 펫 목록 다시 그리기 — 펼쳐 둔 정보(pet_info.js)와 스크롤 자리는 그대로
  function petPaint(box) {
    var PI = window.GangsiPetInfo, id = PI && PI.current(), node = id && PI.node(), top = list.scrollTop;
    box.innerHTML = petBody();
    var b = id && box.querySelector('[data-act="petinfo"][data-id="' + id + '"]');
    if (b) { b.closest(".vm-pet").insertAdjacentElement("afterend", node); list.scrollTop = top; }
  }

  // ── 🧭 바로가기 · ⚙️ 설정 ──
  function goBody() {
    return '<a class="vm-act" href="./battle.html">부적 대전 <small>강시 크루 배틀</small></a>' +
      '<a class="vm-act" href="./tutorial.html">리듬 연습 <small>튜토리얼 · 원반 누르는 법</small></a>';
  }
  // 배경음 크기: 표지 음악 · 마을의 발소리와 동네 소리 (노래 · 전투 · 효과음은 그대로)
  function bgmRow() {
    var B = M.engine.bgmLevel, v = B ? B.get() : 0;
    return B ? '<label class="vm-act vm-vol"><span>배경음 크기</span><input type="range" min="0" max="100" step="5" value="' + v + '" aria-label="배경음 크기" /><em>' + v + "</em></label>" : "";
  }
  wrap.addEventListener("input", function (e) {
    var el = e.target.closest(".vm-vol input"); if (!el) return;
    M.engine.bgmLevel.set(el.value); el.nextElementSibling.textContent = el.value;
    if (M.engine.villageSound) M.engine.villageSound.refresh();
  });
  wrap.addEventListener("keydown", function (e) { if (e.target.closest(".vm-vol")) e.stopPropagation(); }); // 화살표로 크기를 바꿀 때 이단이 걷지 않게
  function setBody() {
    var m = $("btn-mute");
    return '<button type="button" class="vm-act" data-act="mute">' + esc(m ? m.textContent : "소리") + "</button>" + bgmRow() +
      '<button type="button" class="vm-act" data-act="bk-out">기록 내보내기 <small>코드로 백업</small></button>' +
      '<button type="button" class="vm-act" data-act="bk-in">기록 불러오기 <small>백업 코드 붙여넣기</small></button>' +
      '<div class="vm-bk hidden"><textarea rows="4" spellcheck="false"></textarea><div><button type="button" class="vm-act" data-act="bk-go"></button></div><p class="vm-empty"></p></div>';
  }

  // 기록 백업 (save_backup.js)
  function backup(act, el) {
    var BK = M.engine.backup, box = el.closest(".vm-in").querySelector(".vm-bk");
    if (!BK || !box) return;
    var ta = box.querySelector("textarea"), go = box.querySelector("[data-act=bk-go]"), msg = box.querySelector("p");
    if (act === "bk-out") {
      box.classList.remove("hidden");
      ta.value = BK.make(); ta.readOnly = true; go.textContent = "코드 복사하기"; go.dataset.mode = "copy";
      msg.textContent = "이 코드를 메모장이나 카톡 '나에게 보내기'에 붙여 두세요. 폰을 바꿔도 불러오기로 되살릴 수 있어요.";
    } else if (act === "bk-in") {
      box.classList.remove("hidden");
      ta.value = ""; ta.readOnly = false; ta.placeholder = "GANGSI1:로 시작하는 백업 코드를 붙여 넣으세요"; go.textContent = "이 코드로 불러오기"; go.dataset.mode = "load";
      msg.textContent = "불러오면 지금 폰의 기록은 백업 코드의 기록으로 바뀌어요.";
    } else if (go.dataset.mode === "copy") {
      ta.select();
      var ok = function () { msg.textContent = "복사했어요! 안전한 곳에 붙여 두세요."; };
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(ok, function () { document.execCommand("copy"); ok(); });
      else { document.execCommand("copy"); ok(); }
    } else if (go.dataset.mode === "load") {
      if (!ta.value.trim()) { msg.textContent = "코드를 먼저 붙여 넣어 주세요."; return; }
      if (!window.confirm("지금 기록을 지우고 백업 코드의 기록으로 바꿀까요?")) return;
      if (BK.load(ta.value)) { msg.textContent = "불러왔어요! 다시 시작할게요…"; window.setTimeout(function () { window.location.reload(); }, 700); }
      else msg.textContent = "코드가 맞지 않아요. 처음부터 끝까지 빠짐없이 붙여 넣었는지 확인해 주세요.";
    }
  }

  function action(act, id, el) {
    tick();
    if (act.indexOf("bk-") === 0) { backup(act, el); return; }
    if (act === "follow") { // 따라다닐 펫 고르기 (최대 3마리 · mimi_pet.js)
      var r = M.engine.mapPet && M.engine.mapPet.toggle(id), box = el.closest(".vm-in");
      if (box) petPaint(box);
      if (r === "full" && box) { var tip = box.querySelector(".vm-follow-tip"); if (tip) tip.innerHTML = "3마리까지만 따라올 수 있어요 · 먼저 한 마리를 빼 주세요"; }
      return;
    }
    if (act === "petinfo") { // 펫 정보창 (pet_info.js): 레벨 · 리듬 효과 · 꾹 누르는 그림
      var PI = window.GangsiPetInfo, pin = el.closest(".vm-in");
      if (PI.current() === id) PI.close();
      else PI.open(id, function () { petPaint(pin); }, el.closest(".vm-pet"));
      return;
    }
    if (act === "song") {
      if (el.classList.contains("locked")) return;
      close();
      if (M.engine.openSongSelect) M.engine.openSongSelect(id);
      else window.location.href = "./play.html?song=" + encodeURIComponent(id);
    } else if (act === "ghost") ghostDetail(id, el);
    else if (act === "skin") { L.rewards.toggleMimiSkin(); if (M.engine.refreshMenu) M.engine.refreshMenu(); }
    else if (act === "mute") { var m = $("btn-mute"); if (m) { m.click(); el.textContent = m.textContent; } }
  }
})();
