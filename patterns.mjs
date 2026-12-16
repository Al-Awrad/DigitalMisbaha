// This format accepts only the 13 quantized spectral coefficients per frame.
// No microphone samples, timestamps or recognized text are serialized here.
const keyFor = (name) => "digital-misbaha:pattern:1:" + name;
export function encodePattern(list) {
  if (!list.length || list.length > 3) throw new Error("Invalid example count");
  return JSON.stringify(
    list.map((frames) => {
      if (!frames.length || frames.length > 3000)
        throw new Error("Invalid duration");
      return btoa(
        frames
          .map((f) => {
            if (
              f.length !== 13 ||
              !f.every((x) => Number.isInteger(x) && Math.abs(x) <= 100)
            )
              throw new Error("Invalid feature");
            return String.fromCharCode(...Array.from(f, (x) => x + 100));
          })
          .join(""),
      );
    }),
  );
}
export function decodePattern(s) {
  const list = JSON.parse(s);
  if (!Array.isArray(list) || !list.length || list.length > 3)
    throw new Error("Invalid pattern");
  return list.map((encoded) => {
    const raw = atob(encoded);
    if (!raw.length || raw.length % 13 || raw.length > 39000)
      throw new Error("Invalid features");
    const frames = [];
    for (let i = 0; i < raw.length; i += 13) {
      const frame = Array.from(
        raw.slice(i, i + 13),
        (c) => c.charCodeAt(0) - 100,
      );
      if (frame.some((x) => x > 100)) throw new Error("Invalid coefficient");
      frames.push(frame);
    }
    return frames;
  });
}
export function loadPattern(name) {
  const raw = localStorage.getItem(keyFor(name));
  return raw ? decodePattern(raw) : [];
}
export function storePattern(name, list) {
  if (list.length) localStorage.setItem(keyFor(name), encodePattern(list));
  else localStorage.removeItem(keyFor(name));
}
