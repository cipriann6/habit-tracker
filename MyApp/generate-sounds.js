const fs = require('fs');
const path = require('path');
const SR = 22050;

function writeWav(samples, filePath) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
  console.log('Generated:', path.basename(filePath), buf.length, 'bytes');
}

// Bell chime at 880 Hz with inharmonic overtones (realistic bell sound)
function makeChime() {
  const n = Math.ceil(SR * 0.55);
  const s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 7.5);
    s[i] = (
      Math.sin(2 * Math.PI * 880 * t) * 0.55 +
      Math.sin(2 * Math.PI * 880 * 2.756 * t) * 0.22 * Math.exp(-t * 14) +
      Math.sin(2 * Math.PI * 880 * 5.4 * t) * 0.10 * Math.exp(-t * 22) +
      Math.sin(2 * Math.PI * 440 * t) * 0.08 * Math.exp(-t * 4)
    ) * env * 0.80;
  }
  return s;
}

// Ascending arpeggio C5-E5-G5-C6 (celebration fanfare)
function makeCelebration() {
  const notes = [523.25, 659.25, 783.99, 1046.50];
  const durations = [0.13, 0.13, 0.13, 0.55];
  const totalN = Math.ceil(SR * durations.reduce((a, b) => a + b, 0));
  const s = new Float32Array(totalN);
  let offset = 0;
  for (let ni = 0; ni < notes.length; ni++) {
    const f = notes[ni];
    const dur = durations[ni];
    const noteN = Math.ceil(SR * dur);
    const decay = ni < notes.length - 1 ? 20 : 6;
    for (let i = 0; i < noteN && offset + i < totalN; i++) {
      const t = i / SR;
      const env = Math.exp(-t * decay);
      s[offset + i] += (
        Math.sin(2 * Math.PI * f * t) * 0.58 +
        Math.sin(2 * Math.PI * f * 2 * t) * 0.24 * Math.exp(-t * 18) +
        Math.sin(2 * Math.PI * f * 3 * t) * 0.10
      ) * env * 0.78;
    }
    offset += noteN;
  }
  return s;
}

// Short two-note ascending pop (C5 + E5) for UI confirmation sounds
function makePop() {
  const notes = [523.25, 659.25];
  const durations = [0.08, 0.18];
  const totalN = Math.ceil(SR * durations.reduce((a, b) => a + b, 0));
  const s = new Float32Array(totalN);
  let offset = 0;
  for (let ni = 0; ni < notes.length; ni++) {
    const f = notes[ni];
    const dur = durations[ni];
    const noteN = Math.ceil(SR * dur);
    const decay = ni === 0 ? 28 : 10;
    const amp = ni === 0 ? 0.55 : 0.70;
    for (let i = 0; i < noteN && offset + i < totalN; i++) {
      const t = i / SR;
      const env = Math.exp(-t * decay);
      s[offset + i] += (
        Math.sin(2 * Math.PI * f * t) * 0.65 +
        Math.sin(2 * Math.PI * f * 2 * t) * 0.20 * Math.exp(-t * 30)
      ) * env * amp;
    }
    offset += noteN;
  }
  return s;
}

const assetsDir = path.join(__dirname, 'assets');
writeWav(makeChime(), path.join(assetsDir, 'chime.wav'));
writeWav(makeCelebration(), path.join(assetsDir, 'celebrate.wav'));
writeWav(makePop(), path.join(assetsDir, 'pop.wav'));
console.log('Done!');
