/**
 * 펫 일행 — 아기 강시 미미(첫 앨범 보상) + 퀘스트로 얻은 펫(pet_quest.js)이 김이단 뒤를 줄줄이 콩콩 따라온다.
 * - map_renderer 의 그리기 목록에 끼워 넣는다 (M.engine.mapPet.addItems).
 * - 그림은 kim_sprites.js 의 세트(mimi, mimi_gold, nabi …), 그리는 함수는 drawSpriteNpc.
 * - 멈춰 있으면: 잠깐 뒤 신나서 춤(미미 dance / 다른 펫 action) → 미미는 오래 서 있으면 꾸벅꾸벅 졸기(sleepy).
 * - 미미 황금 옷은 앨범 S랭크 보상(GangsiLab.rewards.mimiSkin).
 * - 따라오는 건 최대 3마리 — 메뉴 🐾 펫에서 「따라오기」로 고른다 (처음엔 앞에서부터 3마리).
 */
(function () {
  var M = window.Moshan || (window.Moshan = {});
  M.engine = M.engine || {};

  var pets = [];   // { id, obj(그리기용), hist(앞사람 발자국), idle, phase, danceAt }
  var checkWait = 0;

  // 지금 입은 옷 그림 이름 (S랭크 황금 옷이면 "mimi_gold")
  function skin() {
    var L = window.GangsiLab;
    try { if (L && L.rewards) L.rewards.check(); } catch (e) {}
    return L && L.rewards && L.rewards.mimiSkin ? L.rewards.mimiSkin() : "mimi";
  }

  function facingOf(dx, dy, old) {
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return old;
    if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
    return dy < 0 ? "up" : "down";
  }

  // 따라다닐 펫은 최대 3마리 — 메뉴 🐾 펫에서 고른다 (저장: gangsi_pet_follow_v1 = id 목록, 없으면 앞에서 3마리)
  var FKEY = "gangsi_pet_follow_v1", MAX_FOLLOW = 3;
  function chosen() { try { var v = JSON.parse(window.localStorage.getItem(FKEY) || "null"); return Array.isArray(v) ? v : null; } catch (e) { return null; } }
  function wanted() {
    var all = everyone(), pick = chosen();
    if (!pick) return all.slice(0, MAX_FOLLOW);
    return all.filter(function (w) { return pick.indexOf(w.id) >= 0; }).slice(0, MAX_FOLLOW);
  }
  function everyone() {
    // 미미: 첫 앨범 보상(stage_records.js)을 받은 뒤부터 — 메뉴·다음 목표 안내와 맞춤
    var R0 = window.GangsiLab && window.GangsiLab.rewards;
    var list = !R0 || R0.has("mimi") ? [{ id: "mimi", sprite: skin(), name: "미미", h: 70 }] : [];
    var Q = M.engine.petQuest;
    if (Q) list = list.concat(Q.owned());
    // 아이돌 강시 유나: 유나 에피소드(pet_quest.js)를 끝내면 받는 보상 "yuna"
    var LR = window.GangsiLab && window.GangsiLab.rewards;
    if (LR && LR.has("yuna") && M.engine.addSpriteSet) {
      M.engine.addSpriteSet("yuna", "yuna_", ["front", "back", "left", "right", "action"]);
      list.push({ id: "yuna", sprite: "yuna", name: "유나", h: 84 });
    }
    // 펫이 된 원귀(대장·하급) 모두 — 이 중에서 3마리까지 고른다 (js/data/spirits.js)
    var G = window.GangsiSpirits;
    if (G && M.engine.addSpriteSet) G.pets().forEach(function (p) {
      M.engine.addSpriteSet(p.key, p.key + "_", ["front", "back", "left", "right", "action"]);
      list.push({ id: p.key, sprite: p.key, name: p.name, h: 80 });
    });
    return list;
  }
  function sync(lead) {
    var Q = M.engine.petQuest, want = wanted().filter(function (w) { return !(Q && Q.waiting && Q.waiting(w.id)); }); // 이야기 도중 그 자리에서 기다리는 동료는 잠깐 빠짐
    for (var i = 0; i < want.length; i++) {
      var w = want[i], p = pets[i];
      if (p && p.id === w.id) { p.obj.sprite = w.sprite; continue; } // 황금 옷 갈아입기 등
      pets[i] = { id: w.id, hist: [], idle: 0, phase: 0, danceAt: 2,
        obj: { id: "pet_" + w.id, name: w.name, sprite: w.sprite, col: i, px: lead.px - 30, py: lead.py + 4,
          facing: "down", near: false, h: w.h || 80, pose: null, lift: 0, tilt: 0, squash: 1 } };
    }
    pets.length = want.length;
  }

  function step(p, lead, dt) {
    var pet = p.obj, hist = p.hist;
    // 앞사람 위치를 0.35초 늦게 따라감 + 살짝 옆으로 비켜서
    hist.push({ x: lead.px, y: lead.py, t: 0 });
    for (var i = 0; i < hist.length; i++) hist[i].t += dt;
    while (hist.length > 2 && hist[1].t > 0.35) hist.shift();
    var tg = hist[0];
    var side = lead.facing === "left" ? 30 : lead.facing === "right" ? -30 : 26;
    var tx = tg.x + side, ty = tg.y + 6;
    var dx = tx - pet.px, dy = ty - pet.py, dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 420) { pet.px = tx; pet.py = ty; dist = 0; } // 너무 멀면(지도 이동 등) 순간이동
    var moving = dist > 6;
    if (moving) {
      var sp = Math.min(dist, Math.max(120, dist * 4.5) * dt);
      pet.px += (dx / dist) * sp;
      pet.py += (dy / dist) * sp;
      pet.facing = facingOf(dx, dy, pet.facing);
      p.phase += dt * 11;
      p.idle = 0;
      p.danceAt = 2 + Math.random() * 2;
    } else {
      p.idle += dt;
      p.phase = 0;
    }
    var idle = p.idle, phase = p.phase;
    // 자세: 걷기(콩콩 뜀) / 춤 / 졸기 (그림이 없는 자세는 바라보는 방향 그림으로)
    pet.zzz = false;
    if (moving) {
      pet.pose = null;
      pet.lift = Math.abs(Math.sin(phase)) * 11;          // 강시답게 두 발 모아 콩콩
      pet.squash = 1 - Math.max(0, Math.cos(phase * 2)) * 0.05;
      pet.tilt = Math.sin(phase) * 0.05;
    } else if (idle > p.danceAt && idle < p.danceAt + 2.4) {
      pet.pose = p.id === "mimi" ? "dance" : "action";
      pet.lift = Math.abs(Math.sin(idle * 8)) * 5;
      pet.squash = 1;
      pet.tilt = Math.sin(idle * 8) * 0.08;
    } else if (idle > 9 && p.id === "mimi") {
      pet.pose = "sleepy";
      pet.lift = 0;
      pet.squash = 1 + Math.sin(idle * 1.6) * 0.012;    // 숨쉬기
      pet.tilt = Math.sin(idle * 0.8) * 0.04;            // 꾸벅꾸벅
      pet.zzz = true;
    } else {
      pet.pose = idle > 0.4 ? "front" : null;
      pet.lift = Math.abs(Math.sin(idle * 3)) * (idle < 1 ? 3 : 0.6);
      pet.squash = 1;
      pet.tilt = 0;
    }
  }

  M.engine.mapPet = {
    addItems: function (items, player, follower, dt) {
      if (!player) return;
      var lead = follower || player;
      checkWait -= dt;
      if (checkWait <= 0 || !pets.length) { sync(lead); checkWait = 1; }
      for (var i = 0; i < pets.length; i++) {
        step(pets[i], lead, dt);
        items.push({ kind: "npc", y: pets[i].obj.py, obj: pets[i].obj });
        lead = pets[i].obj;
      }
    },
    // 메뉴용: 고를 수 있는 펫 전부 / 지금 따라오는 펫 / 켜고 끄기 (3마리가 차 있으면 "full")
    all: function () { return everyone().map(function (w) { return { id: w.id, name: w.name }; }); },
    following: function () { return wanted().map(function (w) { return w.id; }); },
    max: MAX_FOLLOW,
    toggle: function (id) {
      var cur = wanted().map(function (w) { return w.id; }), i = cur.indexOf(id);
      if (i >= 0) cur.splice(i, 1);
      else if (cur.length >= MAX_FOLLOW) return "full";
      else cur.push(id);
      try { window.localStorage.setItem(FKEY, JSON.stringify(cur)); } catch (e) {}
      checkWait = 0; // 다음 프레임에 바로 줄을 다시 세운다
      return i >= 0 ? "off" : "on";
    },
    info: function () {
      var p = pets[0] && pets[0].obj;
      return p ? { px: Math.round(p.px), py: Math.round(p.py), pose: p.pose, unlocked: true, count: pets.length } : { unlocked: true, count: 0 };
    }
  };
})();
