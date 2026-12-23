/**
 * 공격형 · 마법형 유닛 + 프레임 임팩트
 * - B.role(id) = "atk"(공격형: 앞으로 돌진해서 베기) | "mag"(마법형: 기운을 쏘아 보냄)
 * - 공격형이 때리는 순간: 화면 흔들림 + 살짝 줌 펀치 + 하얀 번쩍임 + 집중선 + 별 터짐 (프레임 임팩트)
 * battle_field.js 가 B.impactPre / B.impactPost / B.impact 를 부름. battle_field.js 바로 전에 불러온다.
 */
(function () {
  var S = window.GangsiLab.stage;
  var B = S.battle;

  // 공격형 목록 (나머지는 마법형)
  var ATK = {
    go: 1, hwarang: 1, sora: 1, pangpang: 1, riri: 1, bong: 1, baek_solo: 1, e_red: 1,
    lw_heukgwi: 1, lw_deombul: 1, lw_geomi: 1, lw_japangi: 1, lw_agwi: 1, lw_sigye: 1,
    mukkae: 1, jangsan: 1, dueoksini: 1, bulgasal: 1, heuksaja: 1, geuseun: 1
  };
  B.role = function (id) {
    var u = B.UNITS[id];
    if (u && u.role) return u.role;
    return ATK[id] ? "atk" : "mag";
  };
  B.ROLE_ICON = { atk: "⚔️", mag: "✨" };
  B.ROLE_NAME = { atk: "공격형", mag: "마법형" };

  var hits = [], shake = 0, punch = 0, px = 0, py = 0, white = 0;

  // 임팩트 하나 (x, y = 맞은 자리, big = 3개 맞춤 등 더 세게)
  B.impact = function (x, y, color, big) {
    hits.push({ x: x, y: y, color: color, life: 0, big: !!big, seed: Math.random() * 6.28 });
    if (hits.length > 6) hits.shift();
    shake = Math.max(shake, big ? 0.22 : 0.14);
    punch = Math.max(punch, big ? 0.16 : 0.1);
    white = Math.max(white, big ? 2 : 1); // 번쩍임 프레임 수
    px = x; py = y;
    try { if (navigator.vibrate) navigator.vibrate(big ? 18 : 10); } catch (e) {}
  };

  // 무대 그리기 전: 흔들림 + 줌 펀치
  B.impactPre = function (ctx) {
    if (shake > 0) {
      var a = shake * 60;
      ctx.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a * 0.6);
      shake = Math.max(0, shake - 1 / 60);
    }
    if (punch > 0) {
      var k = 1 + punch * 0.25;
      ctx.translate(px, py);
      ctx.scale(k, k);
      ctx.translate(-px, -py);
      punch = Math.max(0, punch - 1 / 60);
    }
  };

  // 무대 그린 뒤: 번쩍임 · 집중선 · 별 터짐
  B.impactPost = function (ctx, r) {
    if (white > 0) {
      ctx.fillStyle = "rgba(255,255,255," + (white > 1 ? 0.55 : 0.3) + ")";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      white--;
    }
    for (var i = hits.length - 1; i >= 0; i--) {
      var h = hits[i];
      h.life += 1 / 60;
      var dur = h.big ? 0.42 : 0.32;
      if (h.life > dur) { hits.splice(i, 1); continue; }
      var k = h.life / dur, R = Math.min(r.w, r.h) * (h.big ? 0.3 : 0.22);
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.globalAlpha = 1 - k;
      // 집중선
      ctx.strokeStyle = "#fff";
      ctx.lineCap = "round";
      for (var j = 0; j < 14; j++) {
        var an = h.seed + j * (Math.PI * 2 / 14), r0 = R * (0.25 + k * 0.5), r1 = R * (0.6 + k * 0.7);
        ctx.lineWidth = (j % 2 ? 2 : 4) * (1 - k);
        ctx.beginPath();
        ctx.moveTo(Math.cos(an) * r0, Math.sin(an) * r0);
        ctx.lineTo(Math.cos(an) * r1, Math.sin(an) * r1);
        ctx.stroke();
      }
      // 별 모양 터짐 (색 테두리 + 하얀 속)
      var sR = R * (0.35 + 0.45 * Math.sqrt(k)) * (1 - k * 0.3);
      ctx.rotate(h.seed + k * 0.6);
      ctx.beginPath();
      for (var q = 0; q < 16; q++) {
        var rr = q % 2 ? sR * 0.38 : sR;
        ctx.lineTo(Math.cos(q * Math.PI / 8) * rr, Math.sin(q * Math.PI / 8) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = h.color;
      ctx.shadowColor = h.color;
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.scale(0.55, 0.55);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 5 * (1 - k);
      ctx.beginPath();
      ctx.arc(h.x, h.y, R * (0.2 + k * 1.1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };
})();
