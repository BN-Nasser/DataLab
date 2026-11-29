// Shared error display: a clear card, an Arabic explanation when the app language is Arabic, and a reveal that scrolls the error into view.
import { esc as E, ic } from './util.js';
import { getLang } from './i18n.js';

const AR_PY = {
  NameError: ['اسم مش معرّف', 'بايثون شاف اسم عمره ما شافه. غالباً غلطة إملائية، أو متغير اتستخدم قبل ما يتعمل، أو import ناقص.', 'راجع إملاء الاسم، وتأكد إنك عرّفت المتغير في سطر قبله.'],
  SyntaxError: ['بايثون مش قادر يقرا السطر ده', 'الكود مش قواعد بايثون سليمة. أسباب شائعة: نقطتين : ناقصة بعد if/for/def، قوس أو تنصيص مش مقفول، أو = مكان ==.', 'بص على السطر المذكور والسطر اللي قبله، وراجع الأقواس والتنصيص.'],
  IndentationError: ['المسافات البادئة غلط', 'بايثون بيعتمد على المسافات في بداية السطر. الكتلة اللي تحت if أو for أو def لازم تتحرك 4 مسافات.', 'خلّي كل أسطر الكتلة بنفس عدد المسافات.'],
  TypeError: ['نوع بيانات غلط', 'خلطت نوعين ما ينفعش يتجمعوا أو استخدمت قيمة بطريقة مش مناسبة لنوعها (مثلاً نص + رقم).', 'حوّل النوع: int() أو str()، أو اطبع type(x) عشان تشوف بايثون شايف إيه.'],
  IndexError: ['رقم الموضع برّه القايمة', 'طلبت موضع مش موجود. قايمة فيها 3 عناصر مواضعها 0 و 1 و 2.', 'اتأكد من len(القايمة). العدّ بيبدأ من 0 و -1 هو آخر عنصر.'],
  KeyError: ['المفتاح مش موجود', 'الـ dict (أو عمود الـ DataFrame) مفيهوش المفتاح ده.', 'اطبع list(d.keys()) أو df.columns وراجع الإملاء والحروف الكبيرة. استخدم d.get(key) لتفادي الخطأ.'],
  ZeroDivisionError: ['قسمة على صفر', 'الرقم اللي بتقسم عليه قيمته 0.', 'اتأكد من القيمة قبل القسمة: if b != 0: ...'],
  AttributeError: ['الصفة أو الدالة مش موجودة', 'القيمة دي ملهاش الصفة اللي كتبتها بعد النقطة. غالباً إملاء غلط أو المتغير فيه None أو نوع تاني.', 'اطبع type(x) و dir(x) وراجع الإملاء.'],
  ModuleNotFoundError: ['المكتبة مش موجودة', 'في بايثون التطبيق المكتبات المدمجة بس (numpy و pandas و matplotlib و scipy و scikit-learn و seaborn و sqlite3 والمكتبة القياسية).', 'استخدم مكتبة من دي، أو اكتب الحل بدونها.'],
  ImportError: ['المكتبة مش موجودة', 'الاستيراد فشل. المتاح بس المكتبات المدمجة في التطبيق.', 'راجع اسم المكتبة واستخدم واحدة من المدمجة.'],
  ValueError: ['النوع صح بس القيمة غلط', 'مثلاً int("abc") بيفشل لأن abc مش رقم.', 'راجع القيمة اللي دخلت الدالة.'],
  FileNotFoundError: ['الملف مش موجود', 'الملفات بتبقى جوه المشروع (تبويب Files). راجع الاسم بالظبط.', 'اتأكد إنك عملت الملف أو استوردته في المشروع ده.'],
  RecursionError: ['الدالة بتنادي نفسها للأبد', 'الدالة العودية ملهاش حالة توقف.', 'ضيف حالة أساسية بترجّع من غير ما تنادي نفسها.'],
  AssertionError: ['فحص فشل', 'اختبار التمرين مانجحش.', 'اقرا الرسالة، واطبع نتايجك وقارنها بالمطلوب.'],
  EOFError: ['input() مالقتش بيانات', 'التطبيق مفيهوش لوحة إدخال لـ input(). بيقرا من مربع Input.', 'اكتب الإجابات في مربع Input (سطر لكل input()) وشغّل تاني.'],
};
export function arPy(type) { return AR_PY[type] || ['حصل خطأ في الكود', 'اقرا آخر سطر في رسالة الخطأ: بيقول إيه اللي حصل، ورقم السطر فوقه بيقول فين.', 'صلّح السطر المذكور وشغّل تاني.']; }

const AR_SQL = [
  [/no such table/i, 'الجدول ده مش موجود في القاعدة. راجع الاسم في تبويب Schema.'],
  [/no such column/i, 'العمود ده مش موجود. راجع إملاء الاسم، وإنه من الجدول الصح.'],
  [/relation .* does not exist/i, 'الجدول ده مش موجود في Postgres. أنشئه الأول بـ CREATE TABLE أو راجع الاسم.'],
  [/column .* does not exist/i, 'العمود ده مش موجود. راجع الإملاء وطريقة كتابة الحروف.'],
  [/syntax error/i, 'في غلطة في ترتيب الجملة أو إملاء كلمة. الترتيب الصح: SELECT ثم FROM ثم WHERE ثم GROUP BY ثم HAVING ثم ORDER BY ثم LIMIT. وراجع الفواصل.'],
  [/ambiguous column/i, 'اسم العمود موجود في أكتر من جدول. اكتبه كـ جدول.عمود أو استخدم alias.'],
  [/unrecognized token|unterminated/i, 'تنصيص مش مقفول أو رمز غريب. كل \' لازم يتقفل.'],
  [/incomplete input/i, 'الجملة ناقصة. دوّر على قوس مفتوح أو قيمة ناقصة.'],
  [/misuse of aggregate|aggregate functions are not allowed/i, 'استخدمت دالة تجميع (COUNT, SUM, ...) في مكان غلط. فلتر التجميعات بـ HAVING مش WHERE.'],
  [/UNIQUE constraint|duplicate key/i, 'الصف ده هيكرر قيمة لازم تبقى فريدة (غالباً المفتاح الأساسي).'],
  [/FOREIGN KEY/i, 'الصف المشار إليه مش موجود، أو لسه في صفوف بتشير عليه.'],
  [/NOT NULL|null value in column/i, 'عمود مطلوب اتساب فاضي.'],
  [/no such function|function .* does not exist/i, 'الدالة دي مش موجودة. في SQLite: SUBSTR مش SUBSTRING، و || لدمج النص، و strftime للتواريخ.'],
  [/values for \d+ columns|has \d+ columns but/i, 'عدد القيم مش مطابق لعدد الأعمدة.'],
  [/already exists/i, 'الاسم ده موجود بالفعل. استخدم اسم تاني أو IF NOT EXISTS.'],
  [/division by zero/i, 'قسمة على صفر.'],
];
export function arSql(msg) { for (const [re, t] of AR_SQL) if (re.test(msg)) return t; return 'حصل خطأ في جملة SQL. اقرا الرسالة بالإنجليزي فوق، وراجع الجملة بالترتيب.'; }

// x: { title, why, fix, line, raw, ar: {title, why, fix} | string }
export function errBox(x) {
  const isAr = getLang() === 'ar'; const a = x.ar && typeof x.ar === 'object' ? x.ar : null; const aStr = typeof x.ar === 'string' ? x.ar : '';
  const ar = (a || aStr) ? `<div class="errar" dir="rtl">${a ? `<b>${E(a.title || a[0] || '')}</b><div>${E(a.why || a[1] || '')}</div>${(a.fix || a[2]) ? `<div class="okc"><b>جرّب:</b> ${E(a.fix || a[2])}</div>` : ''}` : E(aStr)}</div>` : '';
  return `<div class="errbox" role="alert"><div class="errh"><span class="erri">${ic('warn')}</span><b>${E(x.title || 'Error')}</b>${x.line ? `<span class="mu xs">line ${x.line}</span>` : ''}</div>${x.why ? `<div class="errw">${E(x.why)}</div>` : ''}${x.fix ? `<div class="okc errf"><b>Try:</b> ${E(x.fix)}</div>` : ''}${ar}${x.raw ? `<details class="errraw"><summary>Technical details</summary><pre class="mono">${E(x.raw)}</pre></details>` : ''}</div>`;
}
export const errPlain = (msg, ar) => errBox({ title: 'Something went wrong', why: msg, ar });

// Scroll an element so it is clearly visible above the bottom navigation, and flash it once.
export function reveal(el) {
  if (!el) return;
  try {
    const nav = document.querySelector('.nav'); const navH = nav ? nav.getBoundingClientRect().height : 70;
    const r = el.getBoundingClientRect(); const vh = window.innerHeight; const top = 70;
    const sc = el.closest('.content') || document.scrollingElement;
    if (r.bottom > vh - navH - 12 || r.top < top) {
      const host = [el, ...(function* () { let p = el.parentElement; while (p) { yield p; p = p.parentElement; } })()].find(n => n.scrollHeight > n.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(n).overflowY));
      if (host && host !== document.body) { const hr = host.getBoundingClientRect(); host.scrollTop += (r.top - hr.top) - 90; } else window.scrollBy({ top: r.top - 90, behavior: 'smooth' });
    }
    el.classList.remove('errflash'); void el.offsetWidth; el.classList.add('errflash');
  } catch (e) { }
}
// Watch a message element: whenever new content mentions an error or a failed check, reveal it.
export function watchMsg(el) {
  if (!el || el._w) return; el._w = true;
  new MutationObserver(() => { if (el.querySelector('.err,.errbox,.explain')) reveal(el.querySelector('.errbox,.explain') || el); }).observe(el, { childList: true, subtree: true, characterData: true });
}
// Safety net: an unexpected failure is never silent.
export function installGlobalErrors(toast) {
  let last = 0;
  const show = m => { const now = Date.now(); if (now - last < 4000) return; last = now; try { toast('Error: ' + String(m).slice(0, 140)); } catch (e) { } };
  window.addEventListener('error', e => { if (e && e.message && !/ResizeObserver/.test(e.message)) show(e.message); });
  window.addEventListener('unhandledrejection', e => { const r = e && e.reason; if (r && r.stopped) return; show((r && r.message) || r || 'unknown'); });
}
