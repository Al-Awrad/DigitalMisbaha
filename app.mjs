import { Detector, ArabicMatches, normalize } from "./detector.mjs?v=2";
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
  if (!item().name && !job) {
    $("#mode").textContent = "إعدادات الصوت";
    $("#action").textContent = SR ? "تعلّم الذكر بصوتي" : "تعلّم النمط الصوتي";
    say("قل ذكرك مرة، ثم كرّره للعدّ");
    return;
  }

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
          ? unsaved.has(data.idx)
            ? "تعذّر حفظ النمط · متاح لهذه الجلسة فقط"
            : "النمط محفوظ على الجهاز · " + num(refs().length) + " من ٣ أمثلة"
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
  $("#phrase").textContent = item().name || "ذِكْرٌ جَدِيدٌ";
  $("#choose").title = "تعلّم ذكر جديد";
  $("#choose").setAttribute(
    "aria-label",
    (item().name || "") + " · تعلّم ذكر جديد",
  );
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
    clearTimeout(old.enrollTimer);
    clearTimeout(old.finishTimer);
  }
  if (old?.enroll) $("#phrase").textContent = item().name || "ذِكْرٌ جَدِيدٌ";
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
  stop();
  templates.set(data.idx, list);
  try {
    storePattern(item().name, list);
    unsaved.delete(data.idx);
  } catch {
    unsaved.add(data.idx);
  }
  modeLabel();
  sheet(
    unsaved.has(data.idx)
      ? "تعذّر الحفظ · لهذه الجلسة فقط"
      : "حُفظ النمط على هذا الجهاز",
  );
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
    "ردّد ذكرك كاملًا، قصيرًا أو طويلًا. يطابق العدّ المحلي النغمة والإيقاع، ولا يتحقّق من معنى الكلمات.",
  );
  el(
    "p",
    "انتظر إشارة البدء، وردّد الذكر مرة واحدة، ثم اضغط «إنهاء المثال». يمكنك التوقف للتنفس أثناءه. المدة القصوى دقيقة.",
  );
  el(
    "small",
    "يُحفظ نمط رقمي لخصائص صوتك في هذا المتصفح دون تسجيل صوتي أو إرسال. يمكنك حذفه من إعدادات الصوت.",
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
    r.interimResults = true;
    matcher.restart();
    r.onstart = () => {
      if (job === j) {
        j.started = Date.now();
        $("#action").textContent = "إيقاف الاستماع";
        say("أستمع إلى الكلمات العربية…");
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
      const n = matcher.accept(e);
      if (n) add(n);
      const last = e.results[e.results.length - 1];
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
      else if (matcher.credited) say("تم العدّ · بانتظار تأكيد المتصفح");
      else if (matcher.confirmed)
        say("✓ تم التأكيد · المجموع " + num(item().n));
      else say(text ? "لم يتطابق الذكر بعد" : "أستمع…");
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
          if (j.enroll) review(j.text);
          else stop();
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
  } else if (!item().name) newDhikr();
  else if (web) speech();
  else if (refs().length) local(false);
  else learn();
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
function newDhikr() {
  stop();
  sheet("تعلّم ذكر جديد");
  if (SR) {
    el(
      "p",
      "قل الذكر مرة كاملة، ثم اضغط «انتهيت». ستظهر الكلمات لتراجعها قبل العدّ. مثال التعريف لا يُحتسب.",
    );
    el(
      "small",
      "يستخدم التفريغ العربي خدمة المتصفح التي قد ترسل الصوت إلى خوادمها. يحفظ التطبيق الذكر الذي تعتمده وعدده على هذا الجهاز فقط، دون تسجيل صوتي.",
    );
    btn(
      "ابدأ التعرف على ذكري",
      () => {
        dialog.close();
        enroll();
      },
      panel,
      "primary",
    );
  } else
    el(
      "p",
      "لا يدعم هذا المتصفح التفريغ العربي. يمكنك استخدام المطابقة المحلية أو العد اليدوي.",
    );
  btn("مطابقة محليّة دون إرسال الصوت", localName, panel, "secondary");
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
      else learn();
    },
    panel,
    "primary",
  );
}
function enroll() {
  if (job || !SR) return;
  const j = begin(true);
  j.enroll = true;
  j.text = "";
  const r = (j.recognition = new SR());
  r.lang = "ar-SA";
  r.continuous = true;
  r.interimResults = true;
  r.onstart = () => {
    if (job !== j) return;
    j.started = Date.now();
    $("#action").textContent = "انتهيت";
    say("ردّد ذكرك مرة واحدة ثم اضغط «انتهيت»");
    j.enrollTimer = setTimeout(() => {
      if (job === j && !j.finishing) $("#mic").click();
    }, 60000);
  };
  r.onresult = (e) => {
    if (job !== j) return;
    const text = Array.from(e.results, (res) => res[0].transcript.trim())
      .join(" ")
      .trim();
    if (!normalize(text)) return;
    j.text = text;
    trace(text.slice(-45));
    say("أكمل الذكر ثم اضغط «انتهيت»");
  };
  r.onerror = (e) => {
    if (job !== j || j.finishing) return;
    if (e.error === "no-speech" && j.text) return;
    stop(
      e.error === "not-allowed"
        ? "اسمح بالميكروفون في إعدادات الموقع"
        : "تعذّر سماع الذكر · حاول مجددًا أو استخدم المطابقة المحليّة",
    );
  };
  r.onend = () => {
    if (job === j) review(j.text);
  };
  try {
    r.start();
  } catch {
    stop("تعذّر بدء التعرّف العربي");
  }
}
function review(text) {
  stop();
  if (!normalize(text)) {
    say("لم تصل كلمات عربية · أعد المحاولة");
    return;
  }
  sheet("هل هذا ذكرك؟");
  const input = el("textarea", text);
  input.rows = 3;
  input.setAttribute("aria-label", "الذكر المسموع");
  el(
    "small",
    "يمكنك تصحيح الكلمات هنا. سيُستعاد العدد السابق إن كان الذكر محفوظًا.",
  );
  function accept(start) {
    const phrase = input.value.trim();
    if (!normalize(phrase)) {
      input.setCustomValidity("أدخل ذكرًا بالعربية");
      input.reportValidity();
      input.oninput = () => input.setCustomValidity("");
      return;
    }
    selectPhrase(phrase, true);
    if (start) speech();
  }
  btn("اعتماد وبدء العدّ", () => accept(true), panel, "primary");
  btn("اعتماد فقط", () => accept(false), panel, "secondary");
  btn(
    "إعادة المحاولة",
    () => {
      dialog.close();
      enroll();
    },
    panel,
    "secondary",
  );
}
$("#choose").onclick = newDhikr;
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
    btn("تعلّم ذكر جديد", newDhikr, panel, "primary");
    btn("مطابقة محليّة دون تفريغ", localName);
    return;
  }
  btn("تعلّم ذكر جديد", newDhikr);
  const l = btn("المطابقة المحليّة", () => {
    useWeb(false);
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
      "قد يرسل المتصفح صوتك إلى خوادم مزوّد الخدمة. يلزم اختيار الذكر بنصّه الكامل. سيُحفظ اختيار هذا الوضع لهذا الذكر حتى تغيّره، ولا يبدأ الاستماع إلا بضغطة منك.",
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
    "تُحفظ الأعداد والأسماء والأنماط المحلية في هذا المتصفح. يُحفظ النصّ المعتمد دون تسجيلات أو تفريغ جلسات العدّ. يتوقف الاستماع عند مغادرة الصفحة.",
  );
}
$("#settings").onclick = $("#mode").onclick = settings;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && job) stop("توقف الاستماع عند مغادرة الصفحة");
});
window.addEventListener("pagehide", () => stop());
draw();
