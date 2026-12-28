/**
 * 마을 배경음 악보 (village_tunes) — 옛 게임기 액션 게임처럼 달리는 8비트 곡 셋. 모두 직접 지은 가락 (음악 파일 없음)
 * - 읽는 법: lead = 한 마디(16칸)씩 "음높이.길이", '-' = 쉼 · ch = 마디마다 화음 · bass/kick/snare/hat = 16칸 (x 치기 · X 한 옥타브 위)
 * - form = 이어지는 차례(A B C 묶음은 여덟 마디씩) · h: 1 = 둘째 소리가 가락을 따라 화음을 넣음 (아니면 화음을 빠르게 굴림)
 * 소리 내기는 js/engine/chip_synth.js, 언제 틀지는 js/engine/village_bgm.js
 */
window.GangsiTunes = {
  day: { name: "모산리의 낮", bpm: 150, duty: 0.25, arp: 1, echo: true, form: "AABACB",
    A: { ch: "F G Am Am F G C C", lead: ["A5.3 A5.3 G5.2 F5.2 G5.2 A5.4", "B5.3 B5.3 A5.2 G5.2 A5.2 B5.4", "C6.3 B5.3 A5.2 E5.4 A5.2 B5.2", "C6.2 D6.2 C6.2 B5.2 A5.6 -.2",
      "A5.3 A5.3 G5.2 F5.2 G5.2 A5.4", "B5.3 B5.3 C6.2 D6.4 B5.2 G5.2", "E6.6 D6.2 C6.4 G5.2 A5.2", "C6.2 C6.2 -.2 C6.6 -.4"] },
    B: { h: 1, ch: "Dm G C Am Dm G E E", lead: ["F5.2 A5.2 D6.6 C6.2 A5.4", "B5.6 A5.2 G5.4 D5.4", "E5.2 G5.2 C6.6 B5.2 G5.4", "A5.6 G5.2 E5.8",
      "F5.2 A5.2 D6.4 E6.2 D6.2 C6.4", "D6.3 C6.3 B5.2 G5.4 B5.4", "E6.6 D6.2 B5.4 G#5.4", "B5.2 B5.2 -.2 B5.2 G#5.2 A5.2 B5.4"] },
    C: { ch: "F G Em Am F G Am G", lead: ["C6.1 A5.1 F5.1 A5.1 C6.1 A5.1 F5.1 A5.1 C6.2 D6.2 C6.2 A5.2", "D6.1 B5.1 G5.1 B5.1 D6.1 B5.1 G5.1 B5.1 D6.2 E6.2 D6.2 B5.2", "E6.3 D6.3 B5.2 G5.2 A5.2 B5.4", "C6.3 B5.3 A5.2 E5.8",
      "C6.1 A5.1 F5.1 A5.1 C6.1 A5.1 F5.1 A5.1 F6.2 E6.2 C6.2 A5.2", "D6.1 B5.1 G5.1 B5.1 D6.1 B5.1 G5.1 B5.1 G6.2 F6.2 D6.2 B5.2", "E6.2 E6.2 -.2 E6.2 D6.2 C6.2 B5.2 C6.2", "D6.4 B5.4 G5.2 A5.2 B5.2 D6.2"] },
    bass: "x.xXx.xXx.xXx.xX", kick: "x..xx...x..xx...", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.x." },

  night: { name: "모산리의 밤", bpm: 138, duty: 0.125, arp: 1, echo: true, form: "AABACB",
    A: { ch: "Em Em C D Em Em C B", lead: ["-.2 E5.2 G5.2 B5.2 A5.3 G5.3 F#5.2", "E5.6 D5.2 E5.4 -.4", "-.2 E5.2 G5.2 C6.2 B5.3 A5.3 G5.2", "A5.6 F#5.2 D5.4 F#5.4",
      "-.2 E5.2 G5.2 B5.2 D6.3 B5.3 A5.2", "B5.6 A5.2 G5.2 A5.2 B5.4", "C6.3 B5.3 G5.2 E5.4 G5.4", "F#5.4 B5.4 D#6.4 B5.4"] },
    B: { h: 1, ch: "C D Bm Em C D Em Em", lead: ["E6.6 D6.2 C6.4 G5.4", "D6.6 C6.2 A5.4 F#5.4", "B5.3 C#6.1 D6.4 B5.4 F#5.4", "G5.6 F#5.2 E5.8",
      "E5.2 G5.2 C6.4 E6.4 D6.2 C6.2", "D6.3 E6.1 F#6.4 D6.4 A5.4", "G6.6 F#6.2 E6.4 B5.4", "E6.8 -.8"] },
    C: { ch: "Am Em Am Em C D Em B", lead: ["C6.3 B5.3 A5.2 E5.4 A5.4", "B5.3 A5.3 G5.2 E5.8", "C6.3 D6.3 E6.2 C6.4 A5.4", "B5.10 G5.2 A5.2 B5.2",
      "E6.2 C6.2 G5.2 C6.2 E6.2 C6.2 G5.2 C6.2", "F#6.2 D6.2 A5.2 D6.2 F#6.2 D6.2 A5.2 D6.2", "G6.4 F#6.2 E6.2 D6.2 B5.2 E6.4", "D#6.4 B5.4 F#5.4 B5.4"] },
    bass: "x.x.X.x.x.x.X.xX", kick: "x.....x.x.......", snare: "....x.......x...", hat: "x.x.x.x.x.x.x.xx" },

  town: { name: "모산읍 장날", bpm: 164, duty: 0.25, arp: 1, echo: true, form: "AABACB",
    A: { ch: "Bm G A D Bm G A A", lead: ["B5.2 B5.1 -.1 B5.2 A5.2 F#5.2 A5.2 B5.4", "D6.3 B5.3 G5.2 B5.4 D6.4", "C#6.3 A5.3 E5.2 A5.4 C#6.4", "D6.4 F#6.4 E6.2 D6.2 A5.4",
      "B5.2 B5.1 -.1 B5.2 A5.2 F#5.2 A5.2 B5.4", "D6.3 E6.3 D6.2 B5.4 G5.4", "E6.3 C#6.3 A5.2 C#6.2 D6.2 E6.4", "A5.2 A5.2 -.2 A5.2 C#6.4 E6.4"] },
    B: { h: 1, ch: "G A F#m Bm G A D D", lead: ["D6.6 C#6.2 B5.4 G5.4", "C#6.6 B5.2 A5.4 E5.4", "A5.3 B5.3 C#6.2 A5.4 F#5.4", "D6.6 C#6.2 B5.8",
      "G6.4 F#6.4 D6.4 B5.4", "E6.4 D6.2 C#6.2 A5.4 C#6.4", "F#6.6 E6.2 D6.4 A5.4", "D6.2 D6.2 -.2 D6.6 -.4"] },
    C: { ch: "Em F#m G A Em F#m G A", lead: ["G5.1 B5.1 E6.1 B5.1 G5.1 B5.1 E6.1 B5.1 G5.2 B5.2 E6.4", "A5.1 C#6.1 F#6.1 C#6.1 A5.1 C#6.1 F#6.1 C#6.1 A5.2 C#6.2 F#6.4", "B5.3 D6.3 G6.2 F#6.4 D6.4", "E6.6 C#6.2 A5.8",
      "E6.3 D6.3 B5.2 G5.4 B5.4", "F#6.3 E6.3 C#6.2 A5.4 C#6.4", "G6.2 F#6.2 D6.2 B5.2 G6.2 F#6.2 D6.2 B5.2", "E6.4 C#6.4 A5.2 B5.2 C#6.2 E6.2"] },
    bass: "x.xxX.xxx.xxX.xX", kick: "x.x...x.x.x...x.", snare: "....x.......x..x", hat: "x.xxx.xxx.xxx.xx" }
};
