/* Model-free phrase matching. The audio thread supplies 20 ms mono frames.
   Store only a short sequence of spectral shapes, never raw voice recordings. */
const N = 512,
  bands = 24;
const cos = Array.from({ length: N }, (_, i) =>
  Math.cos((i * 2 * Math.PI) / N),
);
const sin = cos.map((_, i) => Math.sin((i * 2 * Math.PI) / N));
const win = Array.from(
  { length: 320 },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 319),
);
const edges = Array.from({ length: bands + 2 }, (_, i) =>
  Math.round(((800 * Math.pow(9, i / (bands + 1)) - 700) * N) / 16000),
);
const dct = Array.from({ length: 13 }, (_, i) =>
  Array.from({ length: bands }, (_, j) =>
    Math.cos((Math.PI * (i + 1) * (j + 0.5)) / bands),
  ),
);
function spectrum(frame) {
  const r = new Float32Array(N),
    im = new Float32Array(N);
  for (let i = 0, j = 0; i < N; i++) {
    if (i < 320) r[j] = (frame[i] - 0.96 * (frame[i - 1] || 0)) * win[i];
    let bit = N >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j |= bit;
  }
  for (let size = 2; size <= N; size *= 2) {
    for (let i = 0; i < N; i += size)
      for (let j = 0; j < size / 2; j++) {
        const a = i + j,
          b = a + size / 2,
          k = (j * N) / size;
        const x = r[b] * cos[k] + im[b] * sin[k],
          y = im[b] * cos[k] - r[b] * sin[k];
        r[b] = r[a] - x;
        im[b] = im[a] - y;
        r[a] += x;
        im[a] += y;
      }
  }
  for (let i = 0; i < N / 2; i++) r[i] = r[i] * r[i] + im[i] * im[i];
  const mel = [];
  for (let b = 0; b < bands; b++) {
    const l = edges[b],
      m = edges[b + 1],
      h = edges[b + 2];
    let v = 0;
    for (let k = l; k < h; k++)
      v += r[k] * (k < m ? (k - l) / (m - l) : (h - k) / (h - m));
    mel.push(v / (h - l));
  }
  const floor = Math.max(...mel) * 0.002 + 1e-10;
  const log = mel.map((v) => Math.log(v + floor));
  const c = dct.map((row) => row.reduce((s, x, i) => s + x * log[i], 0));
  const norm = Math.hypot(...c) || 1;
  return c.map((x) => Math.round((x * 100) / norm));
}

// Banded dynamic time warping permits changes in tempo but penalizes long stretches.
function distance(a, b) {
  // Pool long sequences so comparison cost stays bounded on phones.
  const stride = Math.ceil(Math.max(a.length, b.length) / 160);
  if (stride > 1) {
    const pool = (f) => {
      const out = [];
      for (let i = 0; i < f.length; i += stride) {
        const v = new Array(13).fill(0),
          end = Math.min(i + stride, f.length);
        for (let j = i; j < end; j++)
          for (let k = 0; k < 13; k++) v[k] += f[j][k] / (end - i);
        out.push(v);
      }
      return out;
    };
    a = pool(a);
    b = pool(b);
  }
  const n = a.length,
    m = b.length;
  if (n < m * 0.55 || m < n * 0.55) return Infinity;
  let prev = new Float32Array(m + 1).fill(Infinity),
    next = prev.slice();
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    const mid = (i * m) / n,
      span = Math.max(4, m * 0.24);
    next.fill(Infinity);
    for (
      let j = Math.max(1, Math.floor(mid - span));
      j <= Math.min(m, mid + span);
      j++
    ) {
      const x = a[i - 1],
        y = b[j - 1];
      let d = 0;
      for (let k = 0; k < x.length; k++) d += (x[k] - y[k]) ** 2;
      next[j] =
        d / 20000 + Math.min(prev[j - 1], prev[j] + 0.065, next[j - 1] + 0.065);
    }
    [prev, next] = [next, prev];
  }
  return prev[m] / Math.max(m, n);
}
function median(xs) {
  return [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
}
export function threshold(refs) {
  if (refs.length === 1) return 0.25;
  const ds = refs.flatMap((a, i) =>
    refs.slice(i + 1).map((b) => distance(a, b)),
  );
  return Math.max(0.16, Math.min(0.42, median(ds) * 1.48 + 0.05));
}
export function score(candidate, refs) {
  const ds = refs.map((b) => distance(candidate, b)).sort((a, b) => a - b);
  return 0.6 * ds[0] + 0.4 * (ds[1] ?? ds[0]);
}
export class Detector {
  constructor(refs, sensitivity, emit, learning = false) {
    this.learning = learning;
    this.refs = refs;
    this.emit = emit;
    this.ambient = [];
    this.noise = 0;
    this.reset();
    if (!learning) {
      this.limit = threshold(refs) * sensitivity;
      this.len = median(refs.map((x) => x.length));
      let gap = 0;
      for (const ref of refs) {
        let run = 0;
        for (const f of ref) {
          run = f.some(Boolean) ? 0 : run + 1;
          gap = Math.max(gap, run);
        }
      }
      this.silence = Math.max(
        Math.min(75, gap + 10),
        Math.min(17, Math.round(this.len * 0.24)),
      );
    }
  }
  reset() {
    this.frames = [];
    this.tail = 0;
    this.before = [];
    this.hits = 0;
    this.voiced = 0;
    this.active = false;
  }
  push(samples) {
    let sum = 0;
    for (const x of samples) sum += x * x;
    const rms = Math.sqrt(sum / samples.length);
    if (this.ambient.length < 40) {
      this.ambient.push(rms);
      if (this.ambient.length === 40) {
        this.noise = median(this.ambient);
        this.emit("ready");
      }
      return;
    }
    const gate = Math.max(0.003, this.noise * (this.active ? 2 : 3.1));
    const voiced = rms > gate;
    if (!this.active && !voiced) this.noise += 0.04 * (rms - this.noise);
    const frame = voiced ? spectrum(samples) : new Array(13).fill(0);
    if (!this.active) {
      this.before.push(frame);
      if (this.before.length > 4) this.before.shift();
      this.hits = voiced ? this.hits + 1 : 0;
      if (this.hits < 3) return;
      this.active = true;
      this.frames = this.before.slice(-3);
      this.voiced = 3;
      this.emit("voice");
      return;
    }
    this.frames.push(frame);
    if (voiced) this.voiced++;
    this.tail = voiced ? 0 : this.tail + 1;
    if (this.learning) {
      if (this.frames.length > 3000) {
        this.reset();
        this.emit("timeout");
      }
      return;
    }
    if (this.tail >= this.silence) {
      if (
        this.frames.length - this.tail < this.len * 0.65 &&
        this.tail < Math.min(120, this.len * 0.42)
      )
        return;
      this.finish();
      return;
    }
    // Bound memory and latency for speech without pauses.
    if (this.frames.length - this.tail > 2.15 * this.len) {
      const n = this.bestEnd(this.frames);
      this.frames.splice(0, n || Math.ceil(this.len * 0.45));
      this.voiced = this.frames.filter((x) => x.some(Boolean)).length;
      if (n) this.emit("count");
    }
  }
  finish() {
    const f = this.frames.slice(0, this.frames.length - this.tail),
      v = this.voiced;
    this.reset();
    if (f.length < 12 || v < 9 || v / f.length < 0.2) {
      this.emit("short");
      return;
    }
    if (this.learning) {
      if (this.refs.some((r) => distance(f, r) > 0.48)) {
        this.emit("retry");
        return;
      }
      this.refs.push(f);
      this.emit("sample", this.refs.length);
      return;
    }
    this.match(f);
  }
  bestEnd(f) {
    let best = this.limit,
      end = 0;
    for (
      let j = Math.ceil(0.68 * this.len);
      j < 1.39 * this.len;
      j += Math.max(2, Math.round(this.len * 0.06))
    ) {
      const s = score(f.slice(0, j), this.refs);
      if (s < best) {
        best = s;
        end = j;
      }
    }
    return end;
  }
  match(f) {
    if (f.length > 1.5 * this.len) {
      const cut = this.bestEnd(f);
      if (cut && f.length - cut >= this.len * 0.56) {
        const tail = f.slice(cut);
        while (tail.length && !tail[0].some(Boolean)) tail.shift();
        // A longer utterance may start with the target but end in unrelated words.
        if (score(tail, this.refs) <= this.limit) {
          this.emit("count");
          this.emit("count");
          return;
        }
      }
    }
    const s = score(f, this.refs);
    this.emit(s <= this.limit ? "count" : "miss", s);
  }
}

export function normalize(text) {
  return text
    .normalize("NFKC")
    .replace(/[\p{M}ـ]/gu, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[^ء-ي]+/g, " ")
    .trim()
    .replace(/سبحانالله/g, "سبحان الله")
    .replace(/الحمدلله/g, "الحمد لله")
    .replace(/استغفرالله/g, "استغفر الله")
    .replace(/لااله/g, "لا اله")
    .replace(/الاالله/g, "الا الله")
    .replace(/اللهاكبر/g, "الله اكبر");
}
// Consume only new final results, retaining a partial phrase across result boundaries.
export class ArabicMatches {
  constructor(phrase) {
    this.words = normalize(phrase).split(" ");
    this.pending = [];
    this.seen = new Set();
  }
  accept(event) {
    let total = 0;
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (!result.isFinal || this.seen.has(i)) continue;
      this.seen.add(i);
      const text = normalize(result[0].transcript);
      if (!text) continue;
      for (const w of text.split(" ")) {
        this.pending.push(w);
        while (this.pending.some((part, j) => part !== this.words[j]))
          this.pending.shift();
        if (this.pending.length === this.words.length) {
          total++;
          this.pending = [];
        }
      }
    }
    return total;
  }
}
