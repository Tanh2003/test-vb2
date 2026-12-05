// Tạo nhạc nền tự sáng tác (không bản quyền) dạng WAV 16-bit mono 44.1kHz
import { writeFileSync, mkdirSync } from 'node:fs';

const SR = 44100;
const DURATION = 76; // giây (video 75s)
const BPM = 104;
const beat = 60 / BPM;
const N = SR * DURATION;
const buf = new Float32Array(N);

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Am - F - C - G (mỗi hợp âm 4 nhịp)
const chords = [
  { root: 45, notes: [57, 60, 64] }, // Am
  { root: 41, notes: [53, 57, 60] }, // F
  { root: 48, notes: [55, 60, 64] }, // C
  { root: 43, notes: [55, 59, 62] }, // G
];

function addTone(start, len, freq, amp, kind = 'sine', attack = 0.01, release = 0.2) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(len * SR);
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const t = i / SR;
    const env =
      Math.min(1, t / attack) * Math.min(1, Math.max(0, (len - t) / release));
    const ph = 2 * Math.PI * freq * t;
    let v;
    if (kind === 'tri') v = (2 / Math.PI) * Math.asin(Math.sin(ph));
    else if (kind === 'pluck') v = Math.sin(ph) + 0.35 * Math.sin(2 * ph) + 0.15 * Math.sin(3 * ph);
    else v = Math.sin(ph);
    buf[idx] += v * env * amp;
  }
}

function addKick(start, amp) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(0.22 * SR);
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const t = i / SR;
    const f = 110 * Math.exp(-t * 18) + 42;
    buf[idx] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 14) * amp;
  }
}

function addHat(start, amp) {
  const s0 = Math.floor(start * SR);
  const n = Math.floor(0.05 * SR);
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx >= N) break;
    const t = i / SR;
    buf[idx] += (Math.random() * 2 - 1) * Math.exp(-t * 90) * amp;
  }
}

const totalBeats = Math.floor(DURATION / beat);
for (let b = 0; b < totalBeats; b++) {
  const t = b * beat;
  const chord = chords[Math.floor(b / 4) % chords.length];

  // Pad (mỗi hợp âm)
  if (b % 4 === 0) {
    for (const n of chord.notes) addTone(t, beat * 4, midi(n), 0.07, 'tri', 0.35, 0.7);
    addTone(t, beat * 4, midi(chord.root), 0.16, 'sine', 0.05, 0.5); // bass
  }

  // Arpeggio nhịp 8
  for (let h = 0; h < 2; h++) {
    const tt = t + h * (beat / 2);
    const note = chord.notes[(b * 2 + h) % chord.notes.length] + 12;
    addTone(tt, beat * 0.9, midi(note), 0.075, 'pluck', 0.004, 0.35);
  }

  // Trống nhẹ (từ giây thứ ~4)
  if (t > 4) {
    addKick(t, 0.33);
    addHat(t + beat / 2, 0.05);
    if (b % 2 === 1) addHat(t, 0.025);
  }
}

// Fade + chuẩn hoá
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fadeIn = Math.min(1, t / 1.5);
  const fadeOut = Math.min(1, (DURATION - t) / 3);
  buf[i] *= fadeIn * fadeOut;
  peak = Math.max(peak, Math.abs(buf[i]));
}
const gain = 0.85 / (peak || 1);

const out = Buffer.alloc(44 + N * 2);
out.write('RIFF', 0);
out.writeUInt32LE(36 + N * 2, 4);
out.write('WAVE', 8);
out.write('fmt ', 12);
out.writeUInt32LE(16, 16);
out.writeUInt16LE(1, 20);
out.writeUInt16LE(1, 22);
out.writeUInt32LE(SR, 24);
out.writeUInt32LE(SR * 2, 28);
out.writeUInt16LE(2, 32);
out.writeUInt16LE(16, 34);
out.write('data', 36);
out.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) {
  const v = Math.max(-1, Math.min(1, buf[i] * gain));
  out.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
}

mkdirSync('public', { recursive: true });
writeFileSync('public/music.wav', out);
console.log('Đã tạo public/music.wav', (out.length / 1024 / 1024).toFixed(1), 'MB');
