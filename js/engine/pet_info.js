/**
 * 펫 정보창 (pet_info) — 마을 메뉴에선 펫 줄 바로 아래로 펼쳐지고, 배틀 준비 화면에선 아래에서 올라오는 창
 * - 레벨과 레벨업 (필요한 정수 · 가진 정수), 올리면 무엇이 얼마나 좋아지는지
 * - 꾹 누르는 리듬 스킬: 빨강 · 금색 원반에서 그리는 그림을 실제 모양 그대로 움직여 보여줌
 * - 배틀: 공격형/마법형 · 공격력 · 시너지 곡
 * 쓰기: GangsiPetInfo.open(id, 바뀌면 부를 함수, 바로 아래에 펼칠 줄(없으면 창))   id = mimi · yuna · nabi · riri · sora · hwarang · pangpang · lw_x · ev_x(대장, 배틀에선 x)
 * pet_growth.js · disc_bonus.js · pet_bonus.js · spirits.js 뒤에 불러온다.
 */
(function () {
  var DS = window.GangsiDiscStrings;
  var GR = window.GangsiGrowth, PB = window.GangsiPetBonus, DB = window.GangsiDiscBonus, SP = window.GangsiSpirits;
  if (!GR || !PB || !DB) return;
  // 퀘스트 펫 소개. atk · role 은 battle_rules.js · battle_impact.js 와 같은 값
  var WHO = {
    mimi: { name: "미미", tag: "아기 강시", atk: 3, role: "마법형", battle: true, song: "엄마의 노래", more: "릴 3칸이 모두 미미면 체력 +10" },
    yuna: { name: "유나", tag: "아이돌 강시", atk: 4, role: "마법형", battle: true, song: "꼭대기까지" },
    riri: { name: "리리", tag: "그래피티 강시", atk: 4, role: "공격형", battle: true, song: "가질 수 없는 그림", v: 2 },
    sora: { name: "소라", tag: "스케이터 강시", atk: 4, role: "공격형", battle: true, song: "레일 위 올라타", v: 2 },
    hwarang: { name: "화랑", tag: "목검 강시", atk: 5, role: "공격형", battle: true, song: "도심의 사이렌", v: 2 },
    pangpang: { name: "팡팡", tag: "비보이 강시", atk: 4, role: "공격형", battle: true, song: "바닥을 깨워", v: 2 },
    nabi: { name: "나비", tag: "고양이 집사 강시", atk: 3, role: "마법형", battle: true, song: "Sunday Morning Light", more: "릴 3칸이 모두 나비면 체력 +5" }
  };
  var ATK = " heukgwi deombul geomi japangi agwi sigye mukkae jangsan dueoksini bulgasal heuksaja geuseun ";
  function owns(id) { var MP = window.Moshan && window.Moshan.engine.mapPet; return PB.owns(id) || !!(MP && MP.all().some(function (w) { return w.id === id; })); }
  function who(id) {
    if (WHO[id]) return Object.assign({ id: id, img: "./assets/chars/" + id + "_portrait.webp?v=" + (WHO[id].v || 1), pet: owns(id) }, WHO[id]);
    if (!SP) return null;
    var low = id.indexOf("lw_") === 0, raw = id.replace(/^(lw|ev)_/, ""), d = low ? SP.lowById(raw) : SP.byId(raw);
    if (!d) return null;
    var LR = window.GangsiLab && window.GangsiLab.rewards;
    return { id: low ? id : "ev_" + raw, name: d.name, tag: low ? "하급 원귀" : "대장 원귀", atk: 5, role: ATK.indexOf(" " + raw + " ") >= 0 ? "공격형" : "마법형",
      battle: true, song: raw === "gaksital" && !low && LR && LR.has("pet_gaksital") ? "웃지 않아도 돼" : "Gravity Anchor", img: low ? SP.lowImg(raw, "portrait") : SP.img(raw, "portrait"), pet: SP.isPet(low ? id : "ev_" + raw) };
  }

  var el = null, cur = null, onChange = null, raf = 0;
  function build() {
    el = document.createElement("div");
    el.className = "pi hidden";
    el.innerHTML = '<div class="pi-box" role="dialog" aria-label="동료 정보"><button type="button" class="pi-x" aria-label="닫기">✕</button><div class="pi-in"></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) {
      if (e.target === el || e.target.closest(".pi-x")) return close();
      if (e.target.closest(".pi-up")) levelUp();
      if (e.target.closest(".pi-follow")) {
        var MP = window.Moshan && window.Moshan.engine.mapPet, r = MP && MP.toggle(cur);
        render(r === "full" ? "3마리까지만 따라올 수 있어요. 먼저 다른 동료를 빼 주세요" : "");
        if (onChange) onChange();
      }
    });
    window.addEventListener("keydown", function (e) { if (e.key === "Escape" && cur) close(); });
  }
  function close() { cur = null; el.classList.add("hidden"); document.body.appendChild(el); window.cancelAnimationFrame(raf); }

  function pct(x) { return (Math.round(x * 1000) / 10) + "%"; }
  function row(name, now, next) {
    return '<li><span>' + name + "</span><b>" + now + (next && next !== now ? ' <i>→ ' + next + "</i>" : "") + "</b></li>";
  }
  function shapes(v) { return v ? [].concat(v) : []; }

  function render(msg) {
    var p = who(cur), lv = GR.lv(cur), max = lv >= GR.MAX, n = max ? lv : lv + 1, g = GR.get(), c = GR.cost(lv), can = GR.can(cur);
    var MP = window.Moshan && window.Moshan.engine.mapPet, fol = PB.following().indexOf(p.id) >= 0, t = PB.table[p.id];
    var h = '<div class="pi-top"><img src="' + p.img + '" alt=""><div><b>' + p.name + "</b><small>" + p.tag + '</small><span class="pi-lv">Lv.' + lv + (max ? " 최고" : "") + "</span></div></div>";
    // 레벨업
    h += '<div class="pi-sec"><h5>레벨업</h5>';
    if (max) h += "<p>가장 높은 레벨이에요!</p>";
    else {
      h += '<div class="pi-cost"><span class="' + (g.low >= c.low ? "ok" : "no") + '">하급 정수 ' + g.low + "/" + c.low + "</span>" +
        (c.boss ? '<span class="' + (g.boss >= c.boss ? "ok" : "no") + '">대장 정수 ' + g.boss + "/" + c.boss + "</span>" : "") + "</div>" +
        '<button type="button" class="pi-up"' + (can ? "" : " disabled") + ">Lv." + n + " 로 올리기</button>" +
        (can ? "" : "<p>정수가 모자라요. 부적 대전에서 원귀를 이기면 얻어요</p>");
    }
    h += "</div>";
    // 리듬
    h += '<div class="pi-sec"><h5>리듬 효과' + (p.pet ? '<em class="' + (fol ? "on" : "") + '">' + (fol ? "발동 중" : "따라오면 발동") + "</em>" : "") + "</h5>";
    var next = lv < 9 ? lv + (lv % 2 ? 2 : 1) : 0, sum = GR.orbs(PB.following());
    if (!p.pet) h += "<p>아직 동료가 아니에요</p>";
    else {
      var next = lv < 9 ? lv + (lv % 2 ? 2 : 1) : 0, sum = GR.orbs(PB.following());
      h += "<ul>" + row("그림 그릴 때 더 뜨는 구슬", "+" + GR.orbAt(lv) + "개", "+" + GR.orbAt(n) + "개") +
        (t ? row([].concat(t.gold).indexOf("strings") >= 0 ? "이 친구 스킬 점수" : "이 친구 그림 점수", "+" + pct(GR.drawAt(lv) - 1), "+" + pct(GR.drawAt(n) - 1)) : "") + "</ul>";
      h += "<p>그림을 그리는 동안 박자마다 일반 구슬이 더 떠서 같이 터져요. 터질 때마다 <b>점수와 콤보</b>가 올라가요. <b>2업마다 1개씩</b> 늘어요" + (next ? " (다음은 Lv." + next + ")" : "") + "</p>" +
        (sum ? "<p>따라오는 동료를 모두 더해 지금은 <b>박자마다 +" + sum + "개</b>, 그림 하나를 다 그리면 <b>콤보 +" + sum * 4 + "</b>가 더 붙어요" + (sum >= 8 ? " (최대)" : "") + "</p>" :
          "<p>따라오는 동료 가운데 Lv.3 이상이 있으면 뜨기 시작해요</p>");
      if (MP) h += '<button type="button" class="pi-follow' + (fol ? " on" : "") + '">' + (fol ? "따라오는 중" : "따라오기") + "</button>";
      if (msg) h += '<p class="pi-msg">' + msg + "</p>";
    }
    h += "</div>";
    // 꾹 누르는 그림
    if (p.pet) {
      h += '<div class="pi-sec"><h5>꾹 누르는 리듬 스킬</h5>';
      if (t) {
        h += '<div class="pi-draws">';
        [["red", "빨강 원반"], ["gold", "금색 원반"]].forEach(function (k) {
          var list = shapes(t[k[0]]);
          h += '<figure class="' + k[0] + '"><canvas width="200" height="200" data-k="' + k[0] + '" data-s="' + list.join(",") + '"></canvas><figcaption>' + k[1] + "<b>" +
            list.map(function (s) { return s === "strings" ? "인형 줄" : DB.names[s]; }).join(" 또는 ") + "</b></figcaption></figure>";
        });
        var tie = [].concat(t.gold).indexOf("strings") >= 0; // 금색이 그림이 아닌 동료 (각시탈)
        if (tie) h += "</div><p><b>빨강 원반</b>은 박자에 누른 채 <b>4박자 동안 떼지 마세요.</b> 웃는 얼굴이 그려져요. 일찍 떼면 그린 만큼만 점수가 돼요</p>" +
          "<p><b>금색 원반</b>은 꾹 누르지 않고 탭만 하면 돼요. 붉은 실이 묶인 <b>5박자 동안</b>, 구슬 하나를 탭할 때마다 나머지 혼구슬이 <b>그 판정 그대로</b> 한꺼번에 다 터져요. 그동안 박자마다 구슬이 더 떠요</p>" +
          "<p>5콤보부터 나오고, 콤보가 높을수록 자주 나와요</p>";
        else h += "</div><p>빨강 · 금색 원반을 박자에 누른 채 <b>4박자 동안 떼지 마세요.</b> 일찍 떼면 그린 만큼만 점수가 돼요. 5콤보부터 나오고, 콤보가 높을수록 자주 나와요</p><p>그리는 도중에 빨강 · 금색이 또 나오면, 그 자리에 <b>작은 그림</b>을 저절로 그려서 큰 그림과 <b>같은 순간에 완성</b>돼요</p>";
        if ([].concat(t.gold).indexOf("zap") >= 0) h += "<p>금색은 <b>번개</b>예요. 반 박자마다 판의 벽에 쾅! 부딪히며 8번 튕겨요</p>";
      } else h += "<p>전용 그림은 아직 없어요. 함께 다니는 다른 동료의 그림이나 별 · 달 · 보름 · 무한이 나와요</p>";
      h += "</div>";
    }
    // 배틀
    h += '<div class="pi-sec"><h5>배틀</h5>';
    if (!p.battle) h += "<p>아직 배틀 파티에는 들어갈 수 없어요</p>";
    else h += "<ul>" + row("유형", p.role) + row("공격력", (p.atk * GR.atkAt(lv)).toFixed(1), (p.atk * GR.atkAt(n)).toFixed(1)) +
      (p.song ? row("시너지 곡 (공격 +20%)", "♪ " + p.song) : "") + "</ul>" + (p.more ? "<p>" + p.more + "</p>" : "");
    h += "</div>";
    var box = el.querySelector(".pi-in"), top = box.scrollTop;
    box.innerHTML = h; box.scrollTop = top;
  }

  // 그림 미리보기: 게임처럼 8칸을 반 박자씩 따라 그림
  function paint(now) {
    if (!cur) return;
    raf = window.requestAnimationFrame(paint);
    el.querySelectorAll("canvas").forEach(function (cv) {
      var list = cv.dataset.s.split(","), T = 3.4, i = Math.floor(now / 1000 / T) % list.length, u = now / 1000 % T;
      if (list[i] === "strings") return DS && DS.preview(cv.getContext("2d"), now / 1000);
      var pts = DB.shapes[list[i]], f = Math.min(1, u / 2), stepF = Math.min(8, Math.floor(f * 8) + Math.min(1, (f * 8 % 1) * 2.5)) / 8, n = Math.max(1, Math.floor(stepF * (pts.length - 1)));
      var c = cv.getContext("2d"), rgb = cv.dataset.k === "red" ? "255,75,60" : "255,205,70", a = u > 2.8 ? Math.max(0, 1 - (u - 2.8) / 0.6) : 1, k;
      c.clearRect(0, 0, 200, 200); c.lineCap = c.lineJoin = "round";
      function line(m, w, col) { c.beginPath(); for (k = 0; k <= m; k++) c[pts[k][2] ? "moveTo" : "lineTo"](100 + pts[k][0] * 74, 100 + pts[k][1] * 74); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
      if (list[i] === "zap") { c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,0.45)"; c.strokeRect(100 - 0.8 * 74 - 5, 100 - 74 - 5, 1.6 * 74 + 10, 148 + 10); } // 부딪히는 벽
      line(pts.length - 1, 3, "rgba(" + rgb + ",0.22)");
      line(n, 14, "rgba(" + rgb + "," + 0.25 * a + ")"); line(n, 7, "rgba(" + rgb + "," + a + ")"); line(n, 2.5, "rgba(255,255,255," + a + ")");
      if (f < 1) { c.fillStyle = "#fff"; c.beginPath(); c.arc(100 + pts[n][0] * 74, 100 + pts[n][1] * 74, 8, 0, 6.3); c.fill(); }
    });
  }

  function chime() { // 레벨업 소리 (코드 합성)
    var M = window.Moshan, L = window.GangsiLab, a = M && M.engine && M.engine.audio, x = null;
    if (a && a.isMuted && a.isMuted()) return;
    try { x = a && a.getContext ? a.getContext() : L.audio.getContext(); } catch (e) {}
    if (!x || x.state !== "running") return;
    [523, 659, 784, 1047, 1319].forEach(function (f, i) {
      var o = x.createOscillator(), g = x.createGain(), t = x.currentTime + i * 0.07;
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g); g.connect(x.destination); o.start(t); o.stop(t + 0.37);
    });
  }
  function levelUp() {
    if (!GR.up(cur)) return;
    chime(); render();
    var im = el.querySelector(".pi-top"); im.classList.add("pop");
    if (onChange) onChange();
  }

  window.GangsiPetInfo = {
    open: function (id, changed, after) {
      var p = who(id);
      if (!p) return;
      if (!el) build();
      cur = p.id; onChange = changed || null;
      el.classList.toggle("inline", !!after);
      if (after) after.insertAdjacentElement("afterend", el); else document.body.appendChild(el);
      el.classList.remove("hidden"); el.querySelector(".pi-in").scrollTop = 0;
      render(); window.cancelAnimationFrame(raf); raf = window.requestAnimationFrame(paint);
      if (after) after.scrollIntoView({ block: "start", behavior: "smooth" }); // 펼친 내용이 바로 보이게
    },
    current: function () { return cur; }, node: function () { return el; },
    close: function () { if (cur) close(); }
  };
})();
