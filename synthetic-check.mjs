import init from "@echogarden/espeak-ng-emscripten";
import { Detector, threshold } from "./detector.mjs";
import assert from "node:assert/strict";
let m = await init(),
  w = new m.eSpeakNGWorker();
w.set_voice("ar");
const phrases = [
  "سُبْحَانَ اللهِ",
  "الْحَمْدُ لِلّهِ",
  "اللهُ أَكْبَرُ",
  "أَسْتَغْفِرُ اللهَ",
  "لَا إِلَهَ إِلَّا اللهُ",
  "سُبْحَانَ اللهِ وَبِحَمْدِهِ",
];
function gen(i, rate, pitch, level = 0.9) {
  w.set_rate(rate);
  w.set_pitch(pitch);
  const a = [];
  w.synthesize(phrases[i], (b) => {
    a.push(...b);
    return 0;
  });
  return Array.from(
    { length: Math.floor((a.length * 16000) / 22050) },
    (_, j) => (level * a[Math.floor((j * 22050) / 16000)]) / 32768,
  );
}
let seed = 12345;
function rnd() {
  return (
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5
  );
}
function feed(d, a, noise = 0.001) {
  for (let j = 0; j < a.length; j += 320)
    d.push(
      Float32Array.from(
        { length: 320 },
        (_, k) => (a[j + k] || 0) + rnd() * noise,
      ),
    );
}
const quiet = Array(16000).fill(0);
let pos = 0,
  neg = 0;
for (let i = 0; i < 6; i++) {
  const refs = [];
  let count = 0;
  const on = (k, s) => {
    if (k === "count") count++;
    if (k === "retry") console.log("retry");
  };
  const learn = new Detector(refs, 1, on, true);
  feed(learn, quiet);
  for (let j = 0; j < 3; j++) {
    const a = [...gen(i, 145 + j * 15, 46 + j * 4), ...quiet];
    feed(learn, a);
    learn.finish();
  }
  assert.equal(refs.length, 3);
  let d = new Detector(refs, 1, on);
  feed(d, quiet);
  for (let j = 0; j < 5; j++)
    feed(d, [...gen(i, 130 + 15 * j, 48 + j, 0.55), ...quiet], 0.003);
  pos += count;
  let tp = count;
  count = 0;
  for (let k = 0; k < 6; k++)
    if (k !== i) feed(d, [...gen(k, 158, 49), ...quiet]);
  feed(d, quiet, 0.02);
  neg += count;
  console.log(
    i,
    refs.map((x) => x.length),
    threshold(refs),
    tp,
    count,
  );
}
console.log({ pos, neg });
assert.equal(pos, 30);
assert.equal(neg, 0);
for (let i of [3, 0, 1, 2, 4, 5]) {
  const refs = [];
  let count = 0;
  const on = (k, s) => {
    if (k === "count") count++;
  };
  const learn = new Detector(refs, 1, on, true);
  feed(learn, quiet);
  for (let j = 0; j < 3; j++) {
    feed(learn, [...gen(i, 145 + j * 15, 46 + j * 4), ...quiet]);
    learn.finish();
  }
  const a = phrases[i];
  for (let n of [2, 3, 5, 10]) {
    phrases[i] = Array(n).fill(a).join(" ");
    const results = [];
    for (let rate of [140, 160, 175, 190]) {
      const d = new Detector(refs, 1, on);
      count = 0;
      const x = [...quiet, ...gen(i, rate, 50), ...quiet];
      feed(d, x);
      results.push(count);
      assert.equal(count, n);
    }
    console.log("repeat", i, n, results.join(" "));
  }
  phrases[i] = a;
}

const long = "أَسْتَغْفِرُ اللّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ";
function extended(rate, pause) {
  phrases[0] = long.split("الْحَيُّ")[0];
  phrases[1] = "الْحَيُّ" + long.split("الْحَيُّ")[1];
  return [...gen(0, rate, 49), ...quiet.slice(0, pause), ...gen(1, rate, 49)];
}
const examples = [];
let total = 0;
function on(k) {
  if (k === "count") total++;
}
const learn = new Detector(examples, 1, on, true);
feed(learn, quiet);
for (const rate of [145, 160, 170]) {
  feed(learn, extended(rate, 6000));
  learn.finish();
}
console.log(
  "long example lengths",
  examples.map((x) => x.length),
);
const d = new Detector(examples, 1, on);
feed(d, quiet);
for (const rate of [147, 158, 168]) feed(d, extended(rate, 5300));
feed(d, quiet);
feed(d, quiet);
console.log("long", total);

assert.equal(total, 3);
