# المسبحة الرقمية الصوتية

[افتح المسبحة](https://al-awrad.github.io/DigitalMisbaha/)

## ابدأ بصوتك

١. اضغط «تعلّم الذكر بصوتي» واسمح للمتصفح باستعمال الميكروفون. ردّد ذكرك مرة واحدة مهما كان طوله، ثم اضغط «انتهيت».

٢. راجع ما سمعه المتصفح. صحّح الكلمات عند الحاجة واضغط «اعتماد وبدء العدّ». لا يُحتسب مثال التعريف.

٣. كرّر الذكر. إذا كان ذكرك «أستغفر الله» وقلته ثلاث مرات، فالعدد المتوقع ٣. يعرض التطبيق آخر ما سمعه ويحتسب كل عبارة مكتملة فور وصولها من المتصفح. قد يرسل المتصفح عدة تكرارات دفعة واحدة. إذا تغيّرت القراءة بعد العدّ، تحقّق من المجموع واستخدم «تراجع» عند الحاجة.

٤. اضغط على الذكر أو علامة الجمع لتعليم المسبحة ذكرًا آخر. إذا سبق أن اعتمدت الذكر نفسه، يعود عدده السابق. في المرة التالية يمكنك استئناف آخر ذكر مباشرة. التصفير لا يحذف النمط.

## طريقتان للاستماع

- **التعرّف على الكلام العربي** يطابق الكلمات بعد تجاهل التشكيل وفروق كتابة الألف وبعض الاختلافات الطفيفة. قد يرسل المتصفح الصوت إلى خوادم مزوّد الخدمة. لا يلزم اشتراك أو مفتاح خدمة.
- **المطابقة المحليّة** تقارن الخصائص الصوتية للأمثلة باستخدام محاذاة زمنية ديناميكية. لا ترسل الصوت ولا تفرّغ الكلمات. أعطِ الذكر اسمًا ثابتًا للعودة إليه، وانتظر إشارة البدء وردّده مرة كاملة ثم اضغط «إنهاء المثال». يمكنك إضافة مثالين آخرين لتحسين الدقة. مدة المثال القصوى دقيقة. اجعل سرعتك ومسافتك من الهاتف متقاربتين واستعمل حساسية أقل عند العدّ الزائد.

## الحفظ والخصوصية

يحفظ التطبيق نصّ الذكر المعتمد والعدد والتفضيلات في هذا المتصفح فقط. في الوضع المحلي يحفظ أيضًا نمطًا رقميًا مشتقًا من الصوت، دون تسجيل صوتي أو ملف قابل للتشغيل. النمط بيانات شخصية، ويمكن حذفه من «إعدادات الصوت» ثم «نسيان النمط الصوتي». لا يحفظ التطبيق تفريغ جلسات العدّ. مسح بيانات الموقع يزيل المحفوظات. يتوقف الاستماع عند مغادرة الصفحة.

استخدم HTTPS أو localhost للميكروفون. يمكنك العدّ يدويًا بالنقر أو السحب، والتبديل بين ٣٣ و٩٩ حبّة.

## Developer checks

Serve this directory as static files over HTTPS or localhost. There are no runtime package dependencies.

- Run `node --test detector.test.mjs` for Arabic transcript boundaries, duplicate final results, and silence.
- For the optional synthetic regression suite, copy detector.mjs and synthetic-check.mjs into a temporary folder. In that folder run `npm install --ignore-scripts @echogarden/espeak-ng-emscripten@0.3.5` followed by `node synthetic-check.mjs`. The synthesizer is only a test fixture. It is never loaded by the website.

These controlled tests exercise six Arabic phrases, isolated matches and nonmatches, continuous sequences at four speeds, and a longer phrase with an internal pause. They do not measure accuracy across real voices, dialects, rooms or devices.
