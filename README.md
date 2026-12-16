# المسبحة الرقمية

[افتح المسبحة](https://al-awrad.github.io/DigitalMisbaha/)

اختر ذكرًا من أعلى الشاشة، ثم اضغط على العدّاد للعدّ اليدوي، أو عرّف المسبحة بصوتك. يمكنك التبديل بين ٣٣ و٩٩ حبّة مع الاحتفاظ بالعدد والتراجع عن العدّ الزائد.

## العدّ بالصوت

١. لذكر غير موجود في القائمة، اضغط على اسم الذكر ثم «إضافة ذكر خاص». يمكنك ترك حقل الاسم فارغًا.

٢. اضغط على «عرّف المسبحة بصوتك» وابدأ المثال. اسمح بالميكروفون والتزم الصمت لحظة حتى تظهر إشارة البدء.

٣. ردّد الذكر كاملًا مرة واحدة ثم اضغط «إنهاء المثال». يمكن أن يمتد المثال إلى دقيقة واحدة. لنتيجة أفضل، أضف مثالين آخرين بالسرعة التي تذكر بها عادةً.

٤. اضغط «ابدأ الاستماع». إذا كان المثال «أستغفر الله» وقلت «أستغفر الله أستغفر الله أستغفر الله» فالعدد المتوقع ٣. قد يتأخر ظهور آخر تكرار قليلًا حتى ينتهي الصوت.

٥. عند تغيير الذكر أو الميكروفون، يمكنك نسيان النمط من إعدادات الصوت والبدء مجددًا.

**لتحسين الدقة** حافظ على مسافة ثابتة من الميكروفون. إذا فاتتك بعض التكرارات، جرّب الحساسية الأعلى أو اترك فاصلًا قصيرًا. إذا زاد العدد عن الصحيح، اختر المطابقة الأدق وابتعد عن الأصوات الأخرى. يمكن أن تتشابه عبارتان في النغمة والإيقاع، خصوصًا مع الضوضاء أو الهمس.

## الخصوصية

- المطابقة المحلية هي الوضع الافتراضي. يستخرج التطبيق خصائص طيفية من الصوت ويقارن تتابعها بأمثلتك باستخدام محاذاة زمنية ديناميكية. لا يرسل الصوت أو يحفظ تسجيلًا قابلًا للتشغيل. تبقى أنماط المقارنة في الذاكرة حتى تنساها أو تعيد تحميل الصفحة.
- تُحفظ أسماء الأذكار والأعداد والتفضيلات في المتصفح على جهازك. يتوقف الميكروفون عند مغادرة الصفحة.
- التعرّف على الكلام العربي خيار منفصل لمن يريد مطابقة الكلمات. يحتاج إلى نص الذكر وقد ينقل المتصفح الصوت إلى خوادم مزوّد الخدمة. لا يحتاج التطبيق إلى اشتراك أو مفتاح خدمة.
- استخدم اتصال HTTPS أو localhost للميكروفون. لا يلزم الميكروفون للعدّ اليدوي.

## Developer checks

Serve this directory as static files over HTTPS or localhost. There are no runtime package dependencies.

- Run `node --test detector.test.mjs` for Arabic transcript boundaries, duplicate final results, and silence.
- For the optional synthetic regression suite, copy detector.mjs and synthetic-check.mjs into a temporary folder. In that folder run `npm install --ignore-scripts @echogarden/espeak-ng-emscripten@0.3.5` followed by `node synthetic-check.mjs`. The synthesizer is only a test fixture. It is never loaded by the website.

These controlled tests exercise six Arabic phrases, isolated matches and nonmatches, continuous sequences at four speeds, and a longer phrase with an internal pause. They do not measure accuracy across real voices, dialects, rooms or devices.
