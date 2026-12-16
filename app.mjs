import { Detector, ArabicMatches, normalize } from "./detector.mjs";
const $ = (q) => document.querySelector(q),
  root = document.documentElement;
const num = (x) => String(x).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const names = [
  "أَسْتَغْفِرُ اللّٰهَ",
  "سُبْحَانَ اللّٰهِ",
  "الْحَمْدُ لِلّٰهِ",
  "اللّٰهُ أَكْبَرُ",
  "لَا إِلٰهَ إِلَّا اللّٰهُ",
  "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ",
  "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ",
];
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
  items: names.map((name) => ({ name, n: 0 })),
  idx: 0,
  size: 33,
  theme: "blue",
  sense: 1,
};
try {
  data = JSON.parse(localStorage.getItem(key)) || data;
} catch {}
const item = () => data.items[data.idx];
const dialog = $("dialog"),
  panel = $("#panel");
let templates = new Map(),
  job = null,
  web = false,
  unavailable = false;
const refs = () => templates.get(data.idx) || [];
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
  $("#mode").textContent = web
    ? "التعرّف على الكلام العربي · تغيير"
    : "مطابقة محليّة · إعدادات الصوت";
  if (job) return;
  $("#action").textContent =
    web || refs().length ? "ابدأ الاستماع" : "عرّف المسبحة بصوتك";
  say(
    unavailable
      ? "تعذّر حفظ العدد في هذا المتصفح"
      : web
        ? "التعرّف على الكلام عبر المتصفح"
        : refs().length
          ? "جاهز للاستماع · النمط مؤقت لهذه الصفحة"
          : "ردّد ذكرك مرة لتحديد نمطه الصوتي",
  );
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
  $("#phrase").textContent = item().name;
  $("#choose").classList.toggle("long", item().name.length > 30);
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
  }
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
  stop();
  templates.set(data.idx, list);
  modeLabel();
  sheet("تم التقاط النمط");
  el(
    "p",
    "عدد الأمثلة: " +
      num(list.length) +
      " من ٣. " +
      (list.length < 3
        ? "لتحسين المطابقة، أضف مثالًا آخر بإيقاعك الطبيعي."
        : "يمكنك الآن تكرار الذكر دون التوقف بين كل مرتين."),
  );
  btn(
    "ابدأ الاستماع",
    () => {
      dialog.close();
      local(false);
    },
    panel,
    "primary",
  );
  if (list.length < 3)
    btn(
      "إضافة مثال صوتي",
      () => {
        dialog.close();
        local(true);
      },
      panel,
      "secondary",
    );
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
    const detector = (j.detector = new Detector(
      list,
      data.sense,
      (type, value) => {
        if (job !== j) return;
        if (type === "ready") {
          j.ready = true;
          $("#action").textContent = learning
            ? "إنهاء المثال"
            : "إيقاف الاستماع";
          say(
            learning
              ? "الآن ردّد الذكر مرة كاملة ثم اضغط «إنهاء المثال»"
              : "أستمع إلى تكرار الذكر…",
          );
          if (learning)
            j.timeout = setTimeout(() => {
              if (job === j) stop("انتهت المهلة. أعد المحاولة.");
            }, 65000);
        }
        if (type === "voice")
          say(learning ? "أستمع… اضغط «إنهاء المثال» عند الفراغ" : "أستمع…");
        if (type === "sample") sampleDone(list);
        if (type === "count") {
          add();
          say("تم العدّ · أستمع للتكرار التالي");
        }
        if (type === "miss") say("لم يتطابق الصوت · ما زلت أستمع");
        if (type === "short" && learning)
          stop("الصوت قصير أو خافت. اقترب من الميكروفون وحاول مجددًا.");
        if (type === "timeout") stop("الحد الأقصى للمثال دقيقة واحدة");
        if (type === "retry")
          stop("اختلف المثال عن السابق. كرّر الذكر نفسه بسرعة مقاربة.");
      },
      learning,
    ));
    let tick = 0;
    node.port.onmessage = ({ data: frame }) => {
      if (job !== j) return;
      if (tick++ % 3 === 0)
        meter(Math.sqrt(frame.reduce((s, x) => s + x * x, 0) / frame.length));
      detector.push(frame);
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
function learn() {
  sheet("التعرّف على نمط صوتك");
  el(
    "p",
    "اختر أيّ ذكر، قصيرًا أو طويلًا. لا يلزم كتابة كلماته. يطابق العدّ المحلي النغمة والإيقاع، ولا يتحقّق من معنى الكلمات.",
  );
  el(
    "p",
    "انتظر إشارة البدء، وردّد الذكر مرة واحدة، ثم اضغط «إنهاء المثال». يمكنك التوقف للتنفس أثناءه. المدة القصوى دقيقة.",
  );
  el(
    "small",
    "لا يُحفظ تسجيل صوتي ولا يُرسل الصوت. يزول النمط المؤقت عند تحديث الصفحة.",
  );
  btn(
    "بدء المثال · " + item().name,
    () => {
      dialog.close();
      local(true);
    },
    panel,
    "primary",
  );
  btn(
    "اختيار ذكر آخر أو إضافة ذكر خاص",
    () => $("#choose").click(),
    panel,
    "secondary",
  );
}
function speech() {
  if (!SR || job) return;
  const j = begin(false);
  const matcher = new ArabicMatches(item().name);
  function run() {
    if (job !== j) return;
    const r = (j.recognition = new SR());
    r.lang = "ar-SA";
    r.continuous = true;
    r.interimResults = false;
    matcher.seen.clear();
    r.onstart = () => {
      if (job === j) {
        j.started = Date.now();
        $("#action").textContent = "إيقاف الاستماع";
        say("أستمع إلى الكلمات العربية…");
      }
    };
    r.onresult = (e) => {
      if (job !== j || r !== j.recognition) return;
      const n = matcher.accept(e);
      if (n) add(n);
      say(n ? "تم العدّ · " + num(n) : "أستمع إلى بقية الذكر…");
    };
    r.onerror = (e) => {
      if (job === j && e.error !== "no-speech")
        stop(
          e.error === "not-allowed"
            ? "تحقّق من إذن الميكروفون"
            : "تعذّر التعرّف على الكلام. جرّب المطابقة المحليّة.",
        );
    };
    r.onend = () => {
      if (job !== j) return;
      if (!j.started || Date.now() - j.started < 500) {
        stop("توقّف التعرّف. جرّب المطابقة المحليّة.");
        return;
      }
      j.started = 0;
      j.timeout = setTimeout(run, 400);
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
    if (j.detector && j.ready && (j.learning || j.detector.active))
      j.detector.finish();
    if (job === j) stop();
  } else if (web) speech();
  else if (refs().length) local(false);
  else learn();
};
$("#reset").onclick = () => {
  stop();
  sheet("تصفير العدد");
  el("p", "هل تريد تصفير عدد «" + item().name + "»؟ لن يتغيّر نمط الصوت.");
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
function choose(i) {
  data.idx = i;
  if (item().custom && !item().typed) web = false;
  save();
  draw();
  dialog.close();
}
$("#choose").onclick = () => {
  stop();
  sheet("اختيار الذكر");
  el(
    "small",
    "لذكرٍ طويل أو غير مدرج، أضفه باسم تختاره أو اترك الحقل فارغًا ثم عرّف المسبحة بصوتك.",
  );
  const f = el("form", ""),
    input = el("input", "", f);
  input.placeholder = "نصّ الذكر أو اسم اختياري";
  input.setAttribute("aria-label", input.placeholder);
  input.type = "text";
  input.maxLength = 500;
  el("button", "إضافة ذكر خاص", f, "secondary");
  f.onsubmit = (e) => {
    e.preventDefault();
    const s = input.value.trim();
    let i = s ? data.items.findIndex((x) => x.name === s) : -1;
    if (i === -1)
      i =
        data.items.push({
          name: s || "ذِكْرِي " + num(data.items.length - names.length + 1),
          n: 0,
          custom: true,
          typed: Boolean(normalize(s)),
        }) - 1;
    choose(i);
  };
  data.items.forEach((x, i) => {
    const b = btn("", () => choose(i));
    el("span", x.name, b);
    el("b", num(x.n), b);
    b.setAttribute("aria-pressed", i === data.idx);
  });
};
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
  const l = btn("المطابقة المحليّة", () => {
    web = false;
    draw();
    settings();
  });
  l.setAttribute("aria-pressed", !web);
  el(
    "small",
    "تعمل بالأمثلة الصوتية من دون تفريغ أو إرسال. زيادة الحساسية تساعد عند فوات التكرار وقد تزيد العدّ الخطأ.",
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
    if (refs().length < 3)
      btn("إضافة مثال صوتي", () => {
        web = false;
        dialog.close();
        local(true);
      });
    btn("نسيان النمط الصوتي", () => {
      templates.delete(data.idx);
      web = false;
      draw();
      dialog.close();
    });
  }
  const b = btn("التعرّف على الكلام العربي", () => {
    sheet("التعرّف عبر المتصفح");
    el(
      "p",
      "قد يرسل المتصفح صوتك إلى خوادم مزوّد الخدمة. يلزم اختيار الذكر بنصّه الكامل. لا يتطلّب التطبيق مفتاحًا أو اشتراكًا.",
    );
    btn(
      "استخدام التعرّف عبر المتصفح",
      () => {
        web = true;
        draw();
        dialog.close();
      },
      panel,
      "primary",
    );
    btn("رجوع", settings, panel, "secondary");
  });
  b.setAttribute("aria-pressed", web);
  b.disabled = !SR || (item().custom && !item().typed);
  el(
    "small",
    !SR
      ? "هذا المتصفح لا يدعم التعرّف على الكلام."
      : b.disabled
        ? "أضف الذكر بنصّه لتفعيل هذا الخيار."
        : "خيار إضافي قد يستخدم خوادم المتصفح. لا يعمل بالأسماء المختصرة.",
  );
  el(
    "small",
    "تُحفظ الأعداد والأسماء على هذا الجهاز فقط. يتوقف الاستماع عند مغادرة الصفحة.",
  );
}
$("#settings").onclick = $("#mode").onclick = settings;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && job) stop("توقف الاستماع عند مغادرة الصفحة");
});
window.addEventListener("pagehide", () => stop());
draw();
