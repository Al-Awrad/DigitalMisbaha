# المسبحة الرقمية الصوتية

[افتح المسبحة](https://al-awrad.github.io/DigitalMisbaha/)

## ابدأ بصوتك

١. اضغط «ابدأ» واسمح باستخدام الميكروفون إذا طلب المتصفح ذلك. قل الذكر بصوتك، ثم تابع تكراره دون الضغط على أي زر. تظهر الكلمات تلقائيًا وتُحتسب المرّة الأولى. إذا كان الذكر محفوظًا تُضاف المرّة الأولى إلى رصيده.

٢. للمساعدة على تمييز الذكر الطويل، اترك وقفة قصيرة بعد المرّة الأولى. إذا وصل أكثر من تكرار في نتيجة واحدة تحاول المسبحة فصل العبارة المتكرّرة وعدّها. قد يتأخّر العدّ حتى تصل الكلمات من المتصفح.

٣. لتغيير الذكر، أوقف الاستماع ثم اضغط «ابدأ» وقل الذكر الجديد. استخدم «تراجع» عند الحاجة أو «تصفير» للبدء من الصفر دون حذف النمط.

## طريقتان للاستماع

- **التعرّف على الكلام العربي** يطابق الكلمات بعد تجاهل التشكيل وفروق كتابة الألف وبعض الاختلافات الطفيفة. قد يرسل المتصفح الصوت إلى خوادم مزوّد الخدمة. لا يلزم اشتراك أو مفتاح خدمة.
- **المطابقة المحليّة** تقارن الخصائص الصوتية للأمثلة باستخدام محاذاة زمنية ديناميكية. لا ترسل الصوت ولا تفرّغ الكلمات. انتظر إشارة البدء وردّد الذكر مرة كاملة ثم اسكت نحو ثانية. تُحتسب تلقائيًا ويستمر العدّ دون تأكيد. تعرّف المسبحة بهذه الطريقة على النمط الصوتي دون عرض الكلمات. يمكنك إضافة مثالين آخرين لتحسين الدقة. مدة المثال القصوى دقيقة. اجعل سرعتك ومسافتك من الهاتف متقاربتين واستعمل حساسية أقل عند العدّ الزائد.

## الحفظ والخصوصية

يحفظ التطبيق نصّ الذكر الأول المكتشف تلقائيًا والعدد والتفضيلات في هذا المتصفح فقط. في الوضع المحلي يحفظ أيضًا نمطًا رقميًا مشتقًا من الصوت، دون تسجيل صوتي أو ملف قابل للتشغيل. النمط بيانات شخصية، ويمكن حذفه من «إعدادات الصوت» ثم «نسيان النمط الصوتي». لا يحفظ التطبيق تفريغ جلسات العدّ. مسح بيانات الموقع يزيل المحفوظات. يتوقف الاستماع عند مغادرة الصفحة.

استخدم HTTPS أو localhost للميكروفون. يمكنك العدّ يدويًا بالنقر أو السحب، والتبديل بين ٣٣ و٩٩ حبّة.

## Developer checks

Serve this directory as static files over HTTPS or localhost. There are no runtime package dependencies.

- Run `node --test detector.test.mjs` for Arabic transcript boundaries, duplicate final results, and silence.
- For the optional synthetic regression suite, copy detector.mjs and synthetic-check.mjs into a temporary folder. In that folder run `npm install --ignore-scripts @echogarden/espeak-ng-emscripten@0.3.5` followed by `node synthetic-check.mjs`. The synthesizer is only a test fixture. It is never loaded by the website.

These controlled tests exercise six Arabic phrases, isolated matches and nonmatches, continuous sequences at four speeds, and a longer phrase with an internal pause. They do not measure accuracy across real voices, dialects, rooms or devices.
