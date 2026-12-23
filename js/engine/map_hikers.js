/**
 * 밤산 중턱 사람들 (map_hikers) — 꼭대기 쪽 세 무리가 "고양이를 안은 강시" 소문을 주고받는다.
 * 가까이 가면(2칸 안) 말풍선으로 대화가 차례로 떠서 이단이가 엿들을 수 있다. 말할 때 동작 그림(action/action2)으로 바뀐다.
 *   ① 산 관리자 + 열혈 등산객 : 위쪽 출구 길
 *   ② 등산 커플(여·남)        : 오른쪽 작은 다리 위
 *   ③ 스님 + 심마니           : 왼쪽 위 신목 앞
 * 그림: assets/chars/{monk,ranger,couple_f,couple_m,simmani,hiker}_*.webp (kim_sprites.js 가 불러옴)
 * pet_quest.js 뒤에 불러온다.
 */
(function () {
  var M = window.Moshan;
  var R = M && M.engine && M.engine.mapRenderer;
  var Pet = M && M.engine && M.engine.mapPet;
  if (!R || !Pet) return;
  var TILE = 85, MAP = "mountainMid", LINE_SEC = 3.2;

  function who(id, name, col, row, facing) {
    return { id: "field_" + id, name: name, sprite: id, role: "hiker", col: col, row: row,
      px: col * TILE + TILE / 2, py: row * TILE + TILE * 0.62, facing: facing, near: false, h: 98, pose: null };
  }
  var ranger = who("ranger", "산 관리자", 10, 4, "left");
  var hiker = who("hiker", "열혈 등산객", 9, 4, "right");
  var girl = who("couple_f", "등산 커플(여)", 13, 7, "right");
  var boy = who("couple_m", "등산 커플(남)", 14, 7, "left");
  var monk = who("monk", "스님", 4, 8, "left");
  var simmani = who("simmani", "심마니", 2, 8, "right");

  // [말하는 사람, 대사, 말할 때 그림(없으면 서 있는 그림)]
  var SCENES = [
    { col: 9.5, row: 4, people: [ranger, hiker], lines: [
      [ranger, "치직— 여기는 중턱 초소. 고양이 안은 강시, 오늘도 목격됐다. 오버.", "action"],
      [hiker, "야호~! 어? 관리자님, 그 강시요? 저 어젯밤 하산하다 봤어요!", "action"],
      [hiker, "고양이를 품에 꼭 안고 정상 쪽으로 올라가던데요? 엄청 순해 보였어요."],
      [ranger, "아직 다친 사람은 없습니다. 그래도 해 지면 정상 쪽은 조심하십시오.", "action2"],
      [hiker, "강시가 고양이 집사라니… 왠지 정이 가네요.", "action2"],
      [ranger, "정 많은 도사라도 하나 와 주면 좋으련만… 쯧."]
    ] },
    { col: 13.5, row: 7, people: [girl, boy], lines: [
      [girl, "자기야… 어젯밤 야간 산행 때 그거 봤지? 강시가 고양이를 안고 있었어!"],
      [boy, "봤지! 얼른 찍었는데… 사진엔 고양이만 찍혔어.", "action"],
      [girl, "근데 하나도 안 무서웠어. 고양이를 엄청 소중하게 쓰다듬더라."],
      [boy, "해코지하는 강시는 아닌가 봐. 무슨 사연일까?"],
      [girl, "괜히 짠하다… 오늘 밤에 또 오면 볼 수 있을까?", "action"],
      [boy, "해 지면 정상 쪽에 나타난대. 고양이가 먼저 마중 나간다던데?", "action2"]
    ] },
    { col: 3, row: 8, people: [monk, simmani], lines: [
      [simmani, "스님, 오늘 새벽에도 봤습니다. 고양이를 품에 안은 그 강시 말이오."],
      [monk, "나무아미타불… 그 아이가 또 내려왔군요."],
      [simmani, "산삼 캐러 삼십 년을 다녔어도, 사람 해치지 않는 강시는 처음 봤소.", "action"],
      [monk, "죽어서도 놓지 못한 정이 있는 게지요. 저 고양이가 그 아이의 마지막 식구였을지도…"],
      [simmani, "그럼 이대로 두면 영영 산을 떠돌겠구려."],
      [monk, "가여운 것… 이를 어찌할꼬… 이를 어찌할꼬…", "action"]
    ] }
  ];
  SCENES.forEach(function (s) { s.t = 0; s.i = 0; s.on = false; });

  function poseAll(sc) {
    for (var k = 0; k < sc.people.length; k++) sc.people[k].pose = null;
    if (!sc.on) return;
    var ln = sc.lines[sc.i];
    if (ln[2]) ln[0].pose = ln[2];
  }

  var baseAdd = Pet.addItems;
  Pet.addItems = function (items, player, follower, dt) {
    var info = R.getInfo();
    var T = M.engine.mapTime, night = T && T.isNight(); // 밤엔 등산객도 하산 (귀신만)
    if (info.mapId === MAP && !night) {
      for (var i = 0; i < SCENES.length; i++) {
        var sc = SCENES[i];
        var close = Math.abs(info.col - sc.col) <= 2.5 && Math.abs(info.row - sc.row) <= 2.5;
        if (close && !sc.on) { sc.on = true; sc.t = 0; sc.i = 0; }
        if (!close) sc.on = false;
        poseAll(sc);
        for (var k = 0; k < sc.people.length; k++) items.push({ kind: "npc", y: sc.people[k].py, obj: sc.people[k] });
      }
    } else SCENES.forEach(function (s) { s.on = false; });
    baseAdd(items, player, follower, dt);
  };

  function wrap(ctx, text, maxW) {
    var lines = [], cur = "";
    for (var i = 0; i < text.length; i++) {
      var t = cur + text[i];
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = text[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function bubble(ctx, x, y, name, text, a) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = "700 14px sans-serif";
    var lines = wrap(ctx, text, 200), lh = 19;
    var w = 0;
    for (var i = 0; i < lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
    ctx.font = "800 11px sans-serif";
    w = Math.max(w, ctx.measureText(name).width) + 20;
    var h = lines.length * lh + 30;
    var bx = Math.max(6, Math.min((window.Moshan.config.VIEW_W || 540) - w - 6, x - w / 2)), by = Math.max(6, y - h - 10);
    ctx.fillStyle = "rgba(255,250,238,0.96)";
    ctx.strokeStyle = "rgba(42,27,6,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, w, h, 10); else ctx.rect(bx, by, w, h);
    ctx.moveTo(x - 7, by + h);
    ctx.lineTo(x, by + h + 9);
    ctx.lineTo(x + 7, by + h);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#a0621a";
    ctx.fillText(name, bx + 10, by + 16);
    ctx.font = "700 14px sans-serif";
    ctx.fillStyle = "#2a1b06";
    for (var k = 0; k < lines.length; k++) ctx.fillText(lines[k], bx + 10, by + 35 + k * lh);
    ctx.restore();
  }

  var baseRender = R.render;
  R.render = function (ctx, dt) {
    baseRender(ctx, dt);
    var TR = M.engine.mapTravel;
    if (TR && TR.busy()) return;
    var q = M.engine.petQuest;
    if (q && q.talking()) return;
    var info = R.getInfo();
    if (info.mapId !== MAP) return;
    for (var i = 0; i < SCENES.length; i++) {
      var sc = SCENES[i];
      if (!sc.on) continue;
      sc.t += dt || 0.016;
      if (sc.t >= LINE_SEC) { sc.t = 0; sc.i = (sc.i + 1) % sc.lines.length; if (sc.i === 0) sc.heard = true; }
      var ln = sc.lines[sc.i], p = ln[0];
      var a = Math.min(1, sc.t / 0.2, (LINE_SEC - sc.t) / 0.25);
      bubble(ctx, p.px - info.camX, p.py - info.camY - p.h - 8, p.name, ln[1], Math.max(0, a));
    }
  };

  M.engine.mapHikers = {
    listening: function () { return SCENES.some(function (s) { return s.on; }); },
    heardAll: function () { return SCENES.every(function (s) { return !!s.heard; }); }
  };
})();
