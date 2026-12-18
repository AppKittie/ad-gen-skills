// UI sounds for the videos, synthesised from the beat events: key clicks, the send swoosh, the incoming-message
// blip, a notification chime. Nothing is sampled, so there is nothing to license. Writes a 48 kHz mono WAV.
import { writeFileSync } from 'node:fs'

const SR = 48000
const TAU = Math.PI * 2

// deterministic noise so every render sounds the same
const noise = seed => {
  let x = seed >>> 0 || 1
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1
}

// band-pass biquad (RBJ cookbook), centre frequency may change per sample
const bandpass = q => {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return (x, f) => {
    const w = (TAU * f) / SR
    const a = Math.sin(w) / (2 * q)
    const b0 = a, b2 = -a, a0 = 1 + a, a1 = -2 * Math.cos(w), a2 = 1 - a
    const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0
    x2 = x1; x1 = x; y2 = y1; y1 = y
    return y
  }
}

const note = (f, decay, t) => Math.sin(TAU * f * t) * Math.exp(-t / decay) * Math.min(1, t / 0.002)

// Each voice adds its samples to `out` starting at sample `at`.
const VOICES = {
  key(out, at, i) {
    const n = noise(i * 7919 + 1)
    const bp = bandpass(1.6)
    const f = 2700 + 500 * ((i * 0.618) % 1)
    for (let k = 0; k < SR * 0.05; k++) {
      const t = k / SR
      const click = bp(n(), f) * Math.exp(-t / 0.006) * 1.6
      const body = Math.sin(TAU * 210 * t) * Math.exp(-t / 0.008) * 0.35
      out[at + k] += (click + body) * 0.2
    }
  },
  calc(out, at, i) {
    const n = noise(i * 104729 + 3)
    const bp = bandpass(2)
    for (let k = 0; k < SR * 0.05; k++) {
      const t = k / SR
      out[at + k] += (bp(n(), 1900) * Math.exp(-t / 0.007) * 1.4 + Math.sin(TAU * 170 * t) * Math.exp(-t / 0.01) * 0.3) * 0.18
    }
  },
  tick(out, at) {
    const n = noise(at + 11)
    const bp = bandpass(3)
    for (let k = 0; k < SR * 0.04; k++) {
      const t = k / SR
      out[at + k] += (note(1750, 0.012, t) * 0.6 + bp(n(), 4200) * Math.exp(-t / 0.004)) * 0.16
    }
  },
  pop(out, at) {
    for (let k = 0; k < SR * 0.12; k++) {
      const t = k / SR
      const f = 430 + 330 * Math.min(1, t / 0.045)
      out[at + k] += Math.sin(TAU * f * t) * Math.exp(-t / 0.035) * Math.min(1, t / 0.003) * 0.16
    }
  },
  send(out, at) {
    const n = noise(at + 5)
    const bp = bandpass(2.2)
    const len = 0.24
    for (let k = 0; k < SR * len; k++) {
      const t = k / SR
      const p = t / len
      out[at + k] += bp(n(), 700 + 3600 * p * p) * Math.sin(Math.PI * p) ** 2 * 0.55
    }
  },
  receive(out, at) {
    for (let k = 0; k < SR * 0.4; k++) {
      const t = k / SR
      const a = note(1046.5, 0.07, t) + note(2093, 0.03, t) * 0.15
      const t2 = t - 0.075
      const b = t2 > 0 ? note(1568, 0.11, t2) + note(3136, 0.04, t2) * 0.15 : 0
      out[at + k] += (a + b) * 0.13
    }
  },
  notify(out, at) {
    // two soft mallet notes
    for (let k = 0; k < SR * 1.1; k++) {
      const t = k / SR
      const mallet = (f, s) => note(f, 0.32, s) + note(f * 3.9, 0.05, s) * 0.22 + note(f * 2, 0.12, s) * 0.12
      const t2 = t - 0.12
      out[at + k] += (mallet(1318.5, t) + (t2 > 0 ? mallet(1975.5, t2) : 0)) * 0.12
    }
  },
  mail(out, at, i) {
    VOICES.send(out, at, i)
    const t0 = Math.round(SR * 0.16)
    for (let k = 0; k < SR * 0.8; k++) {
      const t = k / SR
      out[at + t0 + k] += (note(1568, 0.25, t) + note(1568 * 3.9, 0.04, t) * 0.2) * 0.1
    }
  },
  ding(out, at) {
    for (let k = 0; k < SR * 1; k++) {
      const t = k / SR
      out[at + k] += (note(2093, 0.4, t) + note(4186, 0.12, t) * 0.2) * 0.07
    }
  },
}
export const SOUND_KINDS = Object.keys(VOICES)

export const writeSoundtrack = (file, events, duration) => {
  const out = new Float32Array(Math.ceil((duration + 1.5) * SR))
  events.forEach((e, i) => {
    const voice = VOICES[e.kind]
    if (!voice) throw new Error(`unknown sound "${e.kind}"`)
    voice(out, Math.round(e.t * SR), i)
  })
  const n = Math.round(duration * SR)
  // bring the loudest moment to -4 dBFS (at most +12 dB), so the clicks hold up next to other Reels
  let peak = 0
  for (let k = 0; k < n; k++) peak = Math.max(peak, Math.abs(out[k]))
  const gain = peak ? Math.min(4, 0.63 / peak) : 1
  const pcm = Buffer.alloc(44 + n * 2)
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + n * 2, 4); pcm.write('WAVE', 8)
  pcm.write('fmt ', 12); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22)
  pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34)
  pcm.write('data', 36); pcm.writeUInt32LE(n * 2, 40)
  for (let k = 0; k < n; k++) {
    // short fade at the very end so the loop point does not click
    const fade = Math.min(1, (n - k) / (SR * 0.05))
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[k] * gain * fade)) * 32767), 44 + k * 2)
  }
  writeFileSync(file, pcm)
}
