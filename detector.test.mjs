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
    m.accept({ resultIndex: 0, results: [result("أستغفر الله", false)] }),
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
