import assert from "node:assert/strict";
import test from "node:test";
import { ArabicMatches, normalize, Detector } from "./detector.mjs";
function result(transcript, isFinal = true) {
  return Object.assign([{ transcript }], { isFinal });
}
const phrase = "أَسْتَغْفِرُ اللّٰهَ";
test("Arabic repetitions in a single final result are counted once each", () => {
  const m = new ArabicMatches(phrase);
  const event = {
    resultIndex: 0,
    results: [result("أستغفر الله أستغفر الله أستغفر الله")],
  };
  assert.equal(m.accept(event), 3);
  assert.equal(m.accept(event), 0);
});
test("split words, punctuation, interim revisions and appended finals", () => {
  const m = new ArabicMatches(phrase);
  const first = result("استغفرالله، أستغفر");
  assert.equal(
    m.accept({ resultIndex: 0, results: [result("أستغفر", false)] }),
    0,
  );
  assert.equal(m.accept({ resultIndex: 0, results: [first] }), 1);
  assert.equal(
    m.accept({ resultIndex: 1, results: [first, result("الله. أَسْتَغْفِرُ اللّٰهَ")] }),
    2,
  );
});
test("different Arabic words cannot match just by word count", () => {
  assert.notEqual(normalize("الحمد لله"), normalize("سبحان الله"));
  const m = new ArabicMatches(phrase);
  assert.equal(
    m.accept({
      resultIndex: 0,
      results: [result("سبحان الله الحمد لله أستغفر ربي")],
    }),
    0,
  );
});
test("extended Arabic phrase spanning multiple results", () => {
  const m = new ArabicMatches("أستغفر الله العظيم وأتوب إليه");
  assert.equal(
    m.accept({
      resultIndex: 0,
      results: [
        result("استغفر الله العظيم"),
        result("وأتوب إليه أستغفر الله العظيم وأتوب إليه"),
      ],
    }),
    2,
  );
});
test("silence and isolated clicks cannot create a voice example", () => {
  const refs = [],
    d = new Detector(refs, 1, () => {}, true);
  for (let i = 0; i < 100; i++)
    d.push(new Float32Array(320).fill(i === 60 ? 0.5 : 0));
  d.finish();
  assert.equal(refs.length, 0);
});
test("one, two and three are credited live, even before a final transcript", () => {
  const m = new ArabicMatches(phrase);
  for (const n of [1, 2, 3]) {
    const r = result("أستغفر الله ".repeat(n), false);
    assert.equal(m.accept({ resultIndex: 0, results: [r] }), 1);
    assert.equal(m.accept({ resultIndex: 0, results: [r] }), 0);
  }
  assert.equal(
    m.accept({ resultIndex: 0, results: [result("استغفر الله ".repeat(3))] }),
    0,
  );
});
test("a revision, split into final and interim, then a new session", () => {
  const m = new ArabicMatches(phrase);
  function delta(...rs) {
    return m.accept({ resultIndex: 0, results: rs });
  }
  assert.equal(delta(result("استغفرالله استغفرالله", false)), 2);
  assert.equal(delta(result("استغفر الله", false)), 0);
  assert.equal(delta(result(phrase), result(phrase, false)), 0);
  assert.equal(delta(result(phrase), result(phrase)), 0);
  assert.equal(delta(result(phrase), result(phrase), result(phrase)), 1);
  m.restart();
  assert.equal(delta(result(phrase)), 1);
});
test("interim across several chunks, correction and another independent repetition", () => {
  const m = new ArabicMatches(phrase);
  assert.equal(
    m.accept({ results: [result("استغفر", false), result("الله", false)] }),
    1,
  );
  assert.equal(m.accept({ results: [result("سبحان الله")] }), 0);
  assert.equal(m.revised, true);
  assert.equal(
    m.accept({ results: [result("سبحان الله"), result(phrase)] }),
    1,
  );
});
import { encodePattern, decodePattern } from "./patterns.mjs";
test("minor Arabic spelling slips are tolerated without discarding words", () => {
  const m = new ArabicMatches(phrase);
  assert.equal(m.accept({ results: [result("أستغفر اللة استغفرر الله")] }), 2);
  const strict = new ArabicMatches("الحمد لله");
  assert.equal(strict.accept({ results: [result("الحمد لك")] }), 0);
});
test("saved templates preserve only the quantized features", () => {
  const example = Array.from({ length: 20 }, () =>
    Array.from({ length: 13 }, (_, i) => i - 7),
  );
  assert.deepEqual(decodePattern(encodePattern([example])), [example]);
  assert.throws(() => encodePattern([[new Float32Array(320)]]));
  assert.throws(() => decodePattern('["AA=="]'));
});
import { openingPhrase } from "./detector.mjs";
test("learn a full first dhikr or the unit of a repeated opening", () => {
  for (const [text, n] of [
    ["أستغفر الله", 1],
    ["أستغفر الله أستغفر الله أستغفر الله", 3],
    ["استغفرالله، أستغفر الله أستغفر", 2],
    ["الله الله الله", 3],
    ["لا إله إلا الله وحده لا شريك له له الملك وله الحمد", 1],
    ["سبحان الله وبحمده سبحان الله العظيم", 1],
    ["سبحان الله وبحمده سبحان الله وبحمده", 2],
  ]) {
    const first = openingPhrase(text);
    assert.equal(first.repeating, n > 1, text);
    assert.equal(
      new ArabicMatches(first.name).accept({ results: [result(text)] }),
      n,
      text,
    );
  }
});
