import {
  Detector,
  ArabicMatches,
  openingPhrase,
  normalize,
} from "./detector.mjs?v=4";
import { loadPattern, storePattern } from "./patterns.mjs";
const $ = (q) => document.querySelector(q),
  root = document.documentElement;
const num = (x) => String(x).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const themes = {
  blue: "السَّحَر",
  jade: "الروضة",
  black: "الكعبة",
  rose: "الشفق",
  day: "النهار",
  night: "الليل",
};
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const key = "voice-misbaha-v1";
let data = {
  items: [{ name: "", n: 0 }],
  voiceFirst: true,
  idx: 0,
  size: 33,
  theme: "blue",
  sense: 1,
};
try {
  data = JSON.parse(localStorage.getItem(key)) || data;
} catch {}
// Preserve old counts but do not present the old preset library as learned text.
if (!data.voiceFirst) {
  const previous = data.items[data.idx];
  if (!previous?.custom && !previous?.n) {
    data.idx = data.items.push({ name: "", n: 0 }) - 1;
  }
  data.voiceFirst = true;
}
const item = () => data.items[data.idx];
const dialog = $("dialog"),
  panel = $("#panel");
let templates = new Map(),
  job = null,
  web = Boolean(SR && item().web),
  unavailable = false;
const unsaved = new Set();
function refs() {
  if (!templates.has(data.idx)) {
    try {
      templates.set(data.idx, loadPattern(item().name));
    } catch {
      templates.set(data.idx, []);
      unsaved.add(data.idx);
    }
  }
  return templates.get(data.idx);
}
function useWeb(value) {
  web = value;
  item().web = value;
  save();
}
function trace(text) {
  $("#heard").textContent = text;
}

function say(s) {
  $("#status").textContent = s;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    unavailable = true;
  }
}
function el(tag, text, parent = panel, cls = "") {
  const n = document.createElement(tag);
  n.textContent = text;
  n.className = cls;
  parent.append(n);
  return n;
}
function btn(text, fn, parent = panel, cls = "line") {
  const b = el("button", text, parent, cls);
  b.onclick = fn;
  return b;
}
function sheet(title) {
  $("#title").textContent = title;
  panel.replaceChildren();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
$("#close").onclick = () => dialog.close();
function modeLabel() {
  const browser = SR && (!item().name || web);
  $("#notice").hidden = !browser;
  $("#mode").textContent = browser
    ? "التعرّف على الكلام العربي · الإعدادات"
    : "مطابقة محليّة · إعدادات الصوت";
  if (job) return;
  $("#action").textContent = "ابدأ";
  say(
    unavailable
      ? "تعذّر حفظ العدد في هذا المتصفح"
      : browser
        ? "قل ذكرك ثم كرّره · يبدأ العدّ من المرّة الأولى"
        : refs().length
          ? unsaved.has(data.idx)
            ? "النمط متاح لهذه الجلسة فقط"
            : "جاهز للمطابقة المحليّة"
          : "انتظر الإشارة ثم قل الذكر وتوقّف لحظة",
  );
}
function showPhrase(text) {
  $("#phrase").textContent = text || "ذِكْرٌ جَدِيدٌ";
  $("#phrase").classList.toggle("long", text.length > 30);
}
const bars = [];
for (let i = -42; i <= 42; i++) {
  const bar = el("i", "", $("#wave"));
  bar.style.height =
    5 + Math.abs(Math.sin(i * 0.63) * Math.cos(i * 0.28)) * 74 + "%";
  bars.push(bar);
}
function meter(power) {
  $("#wave").style.setProperty("--level", Math.min(1.6, 0.55 + power * 11));
}
function draw() {
  root.dataset.theme = data.theme;
  showPhrase(item().name);
  $("#dots").replaceChildren();
  for (let i = 0; i < data.size; i++) {
    const dot = el("i", "", $("#dots"));
    const angle = (i * 2 * Math.PI) / data.size;
    dot.style.left = 50 - 44.4 * Math.sin(angle) + "%";
    dot.style.top = 50 - 44.4 * Math.cos(angle) + "%";
  }
  $("#dots").classList.toggle("many", data.size === 99);
  for (const b of document.querySelectorAll("[data-size]"))
    b.setAttribute("aria-pressed", Number(b.dataset.size) === data.size);
  update();
  modeLabel();
}
function update() {
  const n = item().n,
    s = data.size,
    k = n ? ((n - 1) % s) + 1 : 0;
  $("#total").textContent = num(n);
  $("#total").style.fontSize = Math.min(34, 125 / String(n).length) + "cqw";
  $("#counter").setAttribute(
    "aria-label",
    "العدد " + num(n) + "، اضغط للزيادة",
  );
  $("#progress").textContent = num(k) + " من " + num(s);
  $("#round").textContent = "الجولة " + num(Math.max(1, Math.ceil(n / s)));
  $("#undo").disabled = $("#reset").disabled = !n;
  Array.from($("#dots").children).forEach((b, i) =>
    b.classList.toggle("on", i < k),
  );
}
function add(delta = 1) {
  item().n = Math.max(0, item().n + delta);
  save();
  update();
  if (delta > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    $("#total").animate?.([{ opacity: 0.68 }, { opacity: 1 }], {
      duration: 170,
    });
  if (unavailable) say("تعذّر حفظ العدد في هذا المتصفح");
}
let startY,
  swiped = false;
const counter = $("#counter");
counter.onpointerdown = (e) => {
  startY = e.clientY;
  swiped = false;
};
counter.onpointerup = (e) => {
  if (e.pointerType === "touch" && Math.abs(startY - e.clientY) > 45) {
    swiped = true;
    add();
  }
};
counter.onclick = (e) => {
  if (!swiped || !e.detail) add();
};
$("#undo").onclick = () => add(-1);
document.addEventListener("keydown", (e) => {
  if (
    e.code === "Space" &&
    !dialog.open &&
    (e.target === document.body || e.target === $("#counter"))
  ) {
    e.preventDefault();
    if (!e.repeat) add();
  }
});
for (const b of document.querySelectorAll("[data-size]"))
  b.onclick = () => {
    data.size = Number(b.dataset.size);
    save();
    draw();
  };
function stop(text) {
  const old = job;
  job = null;
  if (old) {
    old.stream?.getTracks().forEach((t) => t.stop());
    old.node?.disconnect();
    old.ctx?.close().catch(() => {});
    try {
      old.recognition?.abort();
    } catch {}
    clearTimeout(old.timeout);
    clearTimeout(old.settle);
    clearTimeout(old.finishTimer);
  }
  showPhrase(item().name);
  trace("");
  $("#mic").disabled = false;
  document.body.classList.remove("live");
  meter(0);
  modeLabel();
  if (text) say(text);
}
function begin(learning) {
  const active = { learning };
  job = active;
  document.body.classList.add("live");
  $("#action").textContent = "إلغاء";
  say("بانتظار إذن الميكروفون…");
  return active;
}
function sampleDone(list) {
  templates.set(data.idx, list);
  try {
    storePattern(item().name, list);
    unsaved.delete(data.idx);
  } catch {
    unsaved.add(data.idx);
  }
}
async function local(learning) {
  if (job) return;
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
    say("افتح الصفحة عبر HTTPS في متصفح يدعم الصوت، أو استخدم العدّ اليدوي");
    return;
  }
  const j = begin(learning),
    list = refs().slice();
  try {
    const ctx = (j.ctx = new AudioContext());
    const resume = ctx.resume().catch(() => {});
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
      },
    });
    if (job !== j) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    j.stream = stream;
    stream.getAudioTracks()[0].onended = () => {
      if (job === j) stop("انقطع اتصال الميكروفون");
    };
    await Promise.all([resume, ctx.audioWorklet.addModule("./frames.js")]);
    if (job !== j) return;
    say("التزم الهدوء لحظة لقياس ضوضاء المكان…");
    const node = (j.node = new AudioWorkletNode(ctx, "frames"));
    const emit = (type, value) => {
      if (job !== j) return;
      if (type === "ready") {
        j.ready = true;
        $("#action").textContent = "إيقاف الاستماع";
        say(learning ? "قل الذكر مرة ثم اسكت لحظة" : "أستمع إلى تكرار الذكر…");
        if (learning)
          j.timeout = setTimeout(() => {
            if (job === j) stop("انتهت المهلة. أعد المحاولة.");
          }, 65000);
      }
      if (type === "voice")
        say(learning ? "أستمع… اسكت لحظة عند انتهاء الذكر" : "أستمع…");
      if (type === "sample") {
        clearTimeout(j.timeout);
        sampleDone(list);
        const first = list.length === 1;
        learning = false;
        j.learning = false;
        const previous = j.detector;
        j.detector = new Detector(list, data.sense, emit);
        j.detector.ambient = previous.ambient;
        j.detector.noise = previous.noise;
        if (first) add();
        say(
          first
            ? "✓ احتُسب الذكر الأول · تابع التسبيح"
            : "تمّت إضافة المثال · تابع التسبيح",
        );
        if (unsaved.has(data.idx)) trace("تعذّر حفظ النمط على الجهاز");
      }
      if (type === "count") {
        add();
        say("تم العدّ · " + num(item().n));
        trace("✓ اكتمل النمط الصوتي");
      }
      if (type === "miss") {
        say("لم يُحتسب هذا الصوت");
        trace(
          !Number.isFinite(value)
            ? "تختلف المدة · حاول بنفس الإيقاع"
            : "النمط مختلف · تحقّق من الحساسية",
        );
      }
      if (type === "voice" && !learning) trace("أقارن النمط الصوتي…");
      if (type === "short" && !learning) trace("صوت قصير جدًا · لم يُحتسب");
      if (type === "short" && learning)
        stop("الصوت قصير أو خافت. اقترب من الميكروفون وحاول مجددًا.");
      if (type === "timeout") stop("الحد الأقصى للمثال دقيقة واحدة");
      if (type === "retry")
        stop("اختلف المثال عن السابق. كرّر الذكر نفسه بسرعة مقاربة.");
    };
    j.detector = new Detector(list, data.sense, emit, learning);
    let tick = 0;
    node.port.onmessage = ({ data: frame }) => {
      if (job !== j) return;
      if (tick++ % 3 === 0)
        meter(Math.sqrt(frame.reduce((s, x) => s + x * x, 0) / frame.length));
      j.detector.push(frame);
      if (learning && j.detector.tail >= 45) j.detector.finish();
    };
    ctx.createMediaStreamSource(stream).connect(node);
    node.connect(ctx.destination);
  } catch (e) {
    if (job === j)
      stop(
        e.name === "NotAllowedError"
          ? "تعذّر الوصول للميكروفون. اسمح به من إعدادات الموقع."
          : "لم يعمل الميكروفون. تحقّق من الجهاز أو استخدم العدّ اليدوي.",
      );
  }
}
function speech() {
  if (!SR || job) return;
  const j = begin(false);
  let matcher = null;
  function lock() {
    clearTimeout(j.settle);
    if (job !== j || matcher || !j.initial) return;
    const name = openingPhrase(j.initial.text).name;
    if (!name) return;
    selectPhrase(name, true);
    matcher = new ArabicMatches(name);
    apply(j.initial);
    j.initial = null;
  }
  function apply(event) {
    const n = matcher.accept(event);
    if (n) add(n);
    const last = event.results[event.results.length - 1];
    const text = last?.[0].transcript.trim() || "";
    trace(
      text ? "سُمِع: " + (text.length > 38 ? "…" : "") + text.slice(-38) : "",
    );
    if (matcher.revised) say("تغيّرت القراءة · تراجع إن زاد العدد");
    else if (n) say("✓ احتُسب " + num(n) + " · المجموع " + num(item().n));
    else if (matcher.partial)
      say(
        "بانتظار بقية الذكر · " +
          num(matcher.partial) +
          " من " +
          num(matcher.words.length),
      );
    else if (matcher.credited || matcher.confirmed)
      say("✓ تم العدّ · المجموع " + num(item().n));
    else say(text ? "لم يتطابق الذكر بعد" : "أستمع…");
  }
  j.lock = lock;
  function run() {
    if (job !== j) return;
    const r = (j.recognition = new SR());
    r.lang = "ar-SA";
    r.continuous = true;
    r.interimResults = true;
    matcher?.restart();
    r.onstart = () => {
      if (job === j) {
        j.started = Date.now();
        $("#action").textContent = "إيقاف الاستماع";
        say(
          matcher
            ? "أستمع إلى الكلمات العربية…"
            : "قل ذكرك الآن · سأحسب المرّة الأولى",
        );
      }
    };
    r.onspeechstart = () => {
      if (job === j && j.recognition === r) {
        say("وصل صوت · أنتظر الكلمات…");
        meter(0.07);
      }
    };
    r.onspeechend = () => {
      if (job === j && j.recognition === r) meter(0);
    };
    r.onresult = (e) => {
      if (job !== j || j.recognition !== r) return;
      if (matcher) {
        apply(e);
        return;
      }
      // Snapshot the mutable browser results before waiting for a phrase boundary.
      const results = Array.from(e.results, (r) => ({
        isFinal: r.isFinal,
        0: { transcript: r[0].transcript },
      }));
      const text = results
        .map((r) => r[0].transcript.trim())
        .join(" ")
        .trim();
      clearTimeout(j.settle);
      if (!normalize(text)) {
        j.initial = null;
        showPhrase("");
        return;
      }
      j.initial = { results, text };
      const candidate = openingPhrase(text);
      showPhrase(candidate.name);
      say("أستمع إلى الذكر الأوّل…");
      if (candidate.repeating) lock();
      else j.settle = setTimeout(lock, results.at(-1).isFinal ? 450 : 1150);
    };
    r.onerror = (e) => {
      if (
        job === j &&
        j.recognition === r &&
        !j.finishing &&
        e.error !== "no-speech"
      )
        stop(
          e.error === "not-allowed"
            ? "تحقّق من إذن الميكروفون"
            : "تعذّر التعرّف على الكلام. جرّب المطابقة المحليّة.",
        );
    };
    r.onend = () => {
      if (job !== j || j.recognition !== r) return;
      lock();
      if (j.finishing) {
        stop("توقف الاستماع · العدد " + num(item().n));
        return;
      }
      j.recognition = null;
      if (!j.started || Date.now() - j.started < 500) {
        stop("توقّف التعرّف. جرّب المطابقة المحليّة.");
        return;
      }
      j.started = 0;
      j.timeout = setTimeout(run, 120);
    };
    try {
      r.start();
    } catch {
      stop("تعذّر تشغيل التعرّف على الكلام");
    }
  }
  run();
}
$("#mic").onclick = () => {
  if (job) {
    const j = job;
    if (j.recognition && j.started) {
      j.finishing = true;
      $("#mic").disabled = true;
      say("أنتظر آخر الكلمات…");
      j.finishTimer = setTimeout(() => {
        if (job === j) {
          j.lock?.();
          stop();
        }
      }, 1500);
      try {
        j.recognition.stop();
      } catch {
        stop();
      }
      return;
    }
    if (j.detector && j.ready && (j.learning || j.detector.active))
      j.detector.finish();
    if (job === j) stop();
  } else if (SR && (!item().name || web)) speech();
  else {
    if (!item().name) {
      item().name = "ذِكْرِي";
      save();
      draw();
    }
    local(!refs().length);
  }
};
$("#reset").onclick = () => {
  stop();
  sheet("تصفير العدد");
  el(
    "p",
    item().name
      ? "هل تريد تصفير عدد «" + item().name + "»؟ لن يتغيّر نمط الصوت."
      : "هل تريد تصفير العدد؟",
  );
  btn(
    "تصفير",
    () => {
      item().n = 0;
      save();
      draw();
      dialog.close();
    },
    panel,
    "primary",
  );
  btn("إلغاء", () => dialog.close(), panel, "secondary");
};
function selectPhrase(name, browser) {
  const canonical = normalize(name);
  let i = data.items.findIndex(
    (x) => x.name && normalize(x.name) === canonical,
  );
  if (i < 0) i = data.items.push({ name, n: 0 }) - 1;
  data.idx = i;
  // Keep the original storage key even if a later transcript differs in spelling.
  if (browser) item().typed = true;
  useWeb(browser);
  draw();
  dialog.close();
}
function localName() {
  sheet("ذكر محليّ");
  el(
    "p",
    "اختر اسمًا لتستعيد النمط نفسه لاحقًا، أو اتركه فارغًا. لا تحتاج إلى كتابة الذكر.",
  );
  const input = el("input", "");
  input.placeholder = "اسم اختياري";
  input.maxLength = 90;
  input.setAttribute("aria-label", input.placeholder);
  btn(
    "متابعة",
    () => {
      const label = input.value.trim();
      if (label && !normalize(label)) {
        input.setCustomValidity("استخدم أحرفًا عربية");
        input.reportValidity();
        input.oninput = () => input.setCustomValidity("");
        return;
      }
      if (!label) {
        const name = "ذِكْرِي " + num(data.items.length + 1);
        data.idx =
          data.items.push({ name, n: 0, custom: true, typed: false }) - 1;
        useWeb(false);
        dialog.close();
        draw();
      } else {
        const exists = data.items.some(
          (x) => normalize(x.name) === normalize(label),
        );
        selectPhrase(label, false);
        if (!exists) {
          item().custom = true;
          item().typed = false;
          save();
        }
      }
      if (refs().length) local(false);
      else local(true);
    },
    panel,
    "primary",
  );
}
$("#palette").onclick = () => {
  stop();
  sheet("المظهر");
  const grid = el("div", "", panel, "grid");
  for (const [id, name] of Object.entries(themes)) {
    const b = btn(
      name,
      () => {
        data.theme = id;
        save();
        draw();
        dialog.close();
      },
      grid,
      "swatch",
    );
    b.dataset.theme = id;
    b.setAttribute("aria-pressed", id === data.theme);
  }
};
function settings() {
  stop();
  sheet("إعدادات الصوت");
  if (!item().name) {
    el("p", "اضغط ابدأ وقل الذكر مرة ثم تابع التكرار. لا يلزم تأكيد الكلمات.");
    btn("مطابقة محليّة دون تفريغ", localName);
    return;
  }
  btn("نمط محليّ آخر", localName);
  const l = btn("المطابقة المحليّة", () => {
    useWeb(false);
    draw();
    settings();
  });
  l.setAttribute("aria-pressed", !web);
  el(
    "small",
    "تحفظ خصائص صوتية فقط على هذا الجهاز. توقّف لحظة بعد أول ذكر. لا يوجد تفريغ نصّي. زيادة الحساسية تساعد عند فوات التكرار وقد تزيد العدّ الخطأ.",
  );
  const row = el("div", "", panel, "row");
  for (const [label, v] of [
    ["دقيقة", 0.8],
    ["متوازنة", 1],
    ["حسّاسة", 1.24],
  ]) {
    btn(
      label,
      () => {
        data.sense = v;
        save();
        settings();
      },
      row,
      "pick",
    ).setAttribute("aria-pressed", v === data.sense);
  }
  if (refs().length) {
    el(
      "small",
      (unsaved.has(data.idx)
        ? "النمط لهذه الجلسة فقط"
        : "النمط محفوظ لهذا الذكر على الجهاز") +
        " · " +
        num(refs().length) +
        " من ٣ أمثلة",
    );
    if (refs().length < 3)
      btn("إضافة مثال صوتي", () => {
        useWeb(false);
        dialog.close();
        local(true);
      });
    btn("نسيان النمط الصوتي", () => {
      try {
        storePattern(item().name, []);
      } catch {
        el("p", "تعذّر حذف النمط. تحقّق من إعدادات التخزين.");
        return;
      }
      templates.delete(data.idx);
      unsaved.delete(data.idx);
      useWeb(false);
      draw();
      dialog.close();
    });
  }
  const b = btn("التعرّف على الكلام العربي", () => {
    sheet("التعرّف عبر المتصفح");
    el(
      "p",
      "قد يرسل المتصفح صوتك إلى خوادم مزوّد الخدمة. سيتعرّف التطبيق على الذكر الأول تلقائيًا. سيُحفظ اختيار هذا الوضع لهذا الذكر حتى تغيّره، ولا يبدأ الاستماع إلا بضغطة منك.",
    );
    btn(
      "استخدام التعرّف عبر المتصفح",
      () => {
        useWeb(true);
        draw();
        dialog.close();
      },
      panel,
      "primary",
    );
    btn("رجوع", settings, panel, "secondary");
  });
  b.setAttribute("aria-pressed", web);
  b.disabled = !SR;
  el(
    "small",
    !SR
      ? "هذا المتصفح لا يدعم التعرّف على الكلام."
      : b.disabled
        ? "أضف الذكر بنصّه لتفعيل هذا الخيار."
        : "يتعرّف على ذكر جديد عند كل بدء، وقد يستخدم خوادم المتصفح.",
  );
  el(
    "small",
    "تُحفظ الأعداد والأسماء والأنماط المحلية في هذا المتصفح. يُحفظ نصّ الذكر الأول دون تسجيلات أو تفريغ جلسات العدّ. يتوقف الاستماع عند مغادرة الصفحة.",
  );
}
$("#settings").onclick = $("#mode").onclick = settings;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && job) stop("توقف الاستماع عند مغادرة الصفحة");
});
window.addEventListener("pagehide", () => stop());
draw();
