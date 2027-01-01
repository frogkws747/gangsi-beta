// 기사 대 고블린: 규칙은 블러드(kg.wasm)가 1초에 60번 셈하고, 여기서는 입력 · 화면 · 소리만 이어 줌
(function () {
  "use strict";
  const $ = (q) => document.querySelector(q), D = window.KGDraw, Snd = window.KGSound;
  const EV = { swing: 1, hit: 2, heavy: 4, counter: 8, hurt: 16, dead: 32, axe: 64, wave: 128, win: 256, lose: 512, ready: 1024, thud: 2048, wind: 4096, big: 8192 };
  const K = { mode: "load", steps: 0, events: {}, errors: 0, draws: 0 };
  window.KG = K;
  addEventListener("error", () => K.errors++);
  const TXT = ["", "첫째 무리", "둘째 무리", "셋째 무리", "넷째 무리", "고블린 대장"];
  let e, game, list, info, seed = (Date.now() % 100000) | 0, acc = 0, last = 0, slow = 0, endAt = 0, shown = {};
  const MAX = 260, held = { l: 0, r: 0, a: 0 }, tap = { a: 0 };

  function load(u) { const i = new Image(); i.src = u; return i.decode().then(() => i); }
  async function wasm(u) { const b = await (await fetch(u)).arrayBuffer(); return (await WebAssembly.instantiate(b, {})).instance.exports; }

  async function begin() {
    const [x, s, knightA, knightB, goblin, sky, far, ground] = await Promise.all([wasm("./kg.wasm?v=1"), wasm("./sound.wasm?v=1").catch(() => null),
      load("./knight_a.webp?v=1"), load("./knight_b.webp?v=1"), load("./goblin.webp?v=1"), load("./sky.webp?v=1"), load("./far.webp?v=1"), load("./ground.webp?v=1")]);
    e = x; e.__wasm_call_ctors();
    game = e.blood_alloc(e.kg_size(), 16) >>> 0; list = e.blood_alloc(MAX * 40, 16) >>> 0; info = e.blood_alloc(64, 16) >>> 0;
    D.init($("#c"), { knightA, knightB, goblin, sky, far, ground });
    K.e = e; K.game = game;
    e.kg_new(game, seed); K.mode = "title";
    const go = $("#go"); go.disabled = false; go.textContent = "싸우기";
    requestAnimationFrame(loop);
    setTimeout(() => { if (s) Snd.make(s); }, 30);
  }
  const state = () => { e.kg_info(game, info, 14); return new Float32Array(e.memory.buffer, info, 14); };

  function start() {
    Snd.wake();
    seed = (seed * 31 + 17) % 999983;
    e.kg_new(game, seed); K.mode = "play"; slow = 0; endAt = 0; shown = {}; acc = 0;
    held.l = held.r = held.a = tap.a = 0;
    $("#menu").hidden = true; $("#hud").hidden = false; $("#pad").hidden = false;
    Snd.play("gong"); say(TXT[1]);
  }
  function say(t) { const b = $("#big"); b.textContent = t; b.classList.remove("on"); void b.offsetWidth; b.classList.add("on"); }
  function finish(s) {
    K.mode = "end"; $("#big").classList.remove("on");
    const won = s[5] === 1, sec = Math.round(s[6] / 60);
    $("#ttl").textContent = won ? "이겼다!" : "쓰러졌다…";
    $("#sub").textContent = "걸린 시간 " + (sec / 60 | 0) + "분 " + sec % 60 + "초 · 쓰러뜨린 고블린 " + s[2] + " · 가장 긴 연타 " + s[4] + " · 맞은 횟수 " + s[10];
    $("#how").hidden = true; $("#go").textContent = "한 판 더";
    $("#menu").hidden = false; $("#pad").hidden = true; $("#hud").hidden = true;
  }

  function hear(ev, s, kx) {
    for (const k in EV) if (ev & EV[k]) K.events[k] = (K.events[k] || 0) + 1;
    if (K.mode !== "play") return;
    const pan = (kx / D.wide() - 0.5) * 0.9;
    if (ev & EV.swing) Snd.play("swing", ev & EV.big ? 1.6 : 1, pan);
    if (ev & EV.heavy) Snd.play(K.big ? "smash" : "kick", 1, pan);
    else if (ev & EV.hit) Snd.play("punch", 1, pan);
    else if (ev & EV.thud && K.big) Snd.play("smash", 0.6, pan);
    if (ev & EV.counter) Snd.play("axe", 0.75, pan);
    if (ev & EV.hurt) Snd.play("hurt", 1, pan);
    if (ev & EV.axe) Snd.play("axe", 0.55, pan);
    if (ev & EV.wind) Snd.play("lift", 1, pan);
    if (ev & EV.ready) Snd.play("charge", 1, pan);
    if (ev & EV.thud && !(ev & (EV.heavy | EV.hit))) Snd.play("fall", 0.8, pan);
    if (ev & EV.dead) Snd.play("fall", 1, pan);
    if (ev & EV.wave) { Snd.play("gong", s[1] >= 5 ? 1.5 : 0.8); say(TXT[Math.min(5, s[1])]); }
    if (ev & EV.win) { Snd.play("win"); say("이겼다!"); }
    if (ev & EV.lose) Snd.play("lose");
    if (navigator.vibrate && Snd.on) { if (ev & EV.heavy) navigator.vibrate(34); else if (ev & EV.hurt) navigator.vibrate([18, 24, 30]); else if (ev & EV.hit) navigator.vibrate(11); }
  }
  function hud(s) {
    const put = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
    put("hp", Math.max(0, s[0]), (v) => { $("#hp").style.transform = $("#lag").style.transform = "scaleX(" + v / 100 + ")"; });
    put("wave", s[1] + "/" + s[12], () => { $("#wave").textContent = (s[1] >= 5 ? "마지막" : "무리 " + s[1] + " / 5") + " · 남은 고블린 " + s[12]; });
    put("combo", s[3], (v) => { const c = $("#combo"); c.style.opacity = v > 1 ? 1 : 0; if (v > 1) { c.firstElementChild.textContent = v; c.animate([{ transform: "scale(1.45)" }, { transform: "scale(1)" }], { duration: 160, easing: "ease-out" }); } });
  }

  function step() {
    let input = 0;
    if (K.mode === "play") { input = (held.l ? 1 : 0) | (held.r ? 2 : 0) | (held.a || tap.a ? 4 : 0); if (tap.a) tap.a--; } else if (K.mode === "title") input = e.kg_bot(game);
    if (K.force) input = K.force(e, game);
    const ev = e.kg_step(game, input); K.steps++;
    if (!ev && !(K.steps % 6 === 0)) return;
    const s = state(), rows = new Float32Array(e.memory.buffer, list, 10), cam = rows[4], kx = rows[9];
    if (ev & EV.big) K.big = true; else if (ev & EV.swing) K.big = false;
    const wx = kx + cam - D.wide() / 2;
    if (ev & EV.thud && K.big) D.crack(wx + K.dir * 86, 150);
    else if (ev & EV.axe) D.crack(wx + K.dir * 60, 62);
    hear(ev, s, kx);
    if (ev & EV.dead && s[12] === 0 && s[1] >= 5) slow = 70;
    if (ev & EV.lose) slow = 46;
    if (s[5] && !endAt) endAt = K.steps + (s[5] === 1 ? 190 : 110);
    if (endAt && K.steps > endAt) { if (K.mode === "play") finish(s); else if (K.mode === "title") { e.kg_new(game, ++seed); } endAt = K.mode === "end" ? Infinity : 0; }
    if (K.mode === "play") hud(s);
  }
  K.step = step;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    acc += dt * 60 * (slow > 0 ? 0.3 : 1);
    if (slow > 0) slow -= dt * 60;
    let n = 0;
    while (acc >= 1 && n < 5) { step(); acc--; n++; }
    if (n === 5) acc = 0;
    const many = e.kg_draw(game, D.wide(), list, MAX * 10) | 0, rows = new Float32Array(e.memory.buffer, list, many * 10);
    for (let i = 1; i < many; i++) if (rows[i * 10] === 1) K.dir = Math.sign(rows[i * 10 + 4]) || 1;
    const aim = K.mode !== "play" && innerWidth / innerHeight > 1.25 ? 0.2 : 0; D.side += (aim - D.side) * Math.min(1, dt * 7);
    D.frame(rows, many, now / 1000, dt); K.draws++;
  }

  // 손가락: 왼쪽 절반은 걷기, 오른쪽 절반은 주먹 (단추 밖을 눌러도 됨)
  const who = new Map();
  const side = (x) => { const a = $("#l").getBoundingClientRect(), b = $("#r").getBoundingClientRect(); return x < (a.right + b.left) / 2 ? "l" : "r"; };
  function light() { for (const k of ["l", "r", "a"]) { held[k] = 0; for (const v of who.values()) if (v === k) held[k] = 1; $("#" + k).classList.toggle("on", !!held[k]); } }
  addEventListener("pointerdown", (v) => {
    if (K.mode !== "play" || v.target.closest("#snd")) return;
    Snd.wake();
    const k = v.pointerType === "mouse" ? "a" : v.clientX < innerWidth / 2 ? side(v.clientX) : "a";
    who.set(v.pointerId, k); if (k === "a") tap.a = 2; light(); v.preventDefault();
  }, { passive: false });
  addEventListener("pointermove", (v) => { const k = who.get(v.pointerId); if (k === "l" || k === "r") { who.set(v.pointerId, side(v.clientX)); light(); } });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, (v) => { if (who.delete(v.pointerId)) light(); });
  const KEY = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "a", KeyJ: "a" };
  addEventListener("keydown", (v) => {
    if (K.mode !== "play") return;
    const k = KEY[v.code]; if (!k) return;
    v.preventDefault(); if (v.repeat) return;
    who.set(v.code, k); if (k === "a") tap.a = 2; light();
  });
  addEventListener("keyup", (v) => { if (who.delete(v.code)) light(); });
  addEventListener("blur", () => { who.clear(); light(); });
  addEventListener("contextmenu", (v) => v.preventDefault());
  addEventListener("resize", () => { if (e) D.size(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) Snd.sleep(); else if (K.mode === "play") Snd.wake(); });
  const snd = $("#snd"), mark = () => { snd.textContent = Snd.on ? "소리 켬" : "소리 끔"; };
  snd.onclick = () => { Snd.set(!Snd.on); mark(); snd.blur(); };
  mark();
  $("#go").onclick = start;
  begin().catch((x) => { $("#go").textContent = "불러오지 못했어요"; $("#sub").textContent = String(x.message || x); });
})();
