import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

import fs from 'fs';
import {
  registerParentalRoutes,
  loadFirebaseAppletConfig,
  verifyFirebaseBearerToken,
} from './server/parentalRoutes.ts';
import { registerSourceExportRoute } from './server/sourceExportRoute.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  // Cloud hosts (Render/Railway/Cloud Run) inject PORT; default to 3000 locally & in AI Studio
  const PORT = Number(process.env.PORT) || 3000;
  const distPath = path.resolve(__dirname, 'dist');
  const isProduction = process.env.NODE_ENV === 'production';

  app.use(express.json());
  app.use((req, res, next) => {
    if (
      req.path === '/manifest.json' ||
      req.path === '/manifest.webmanifest' ||
      req.path.startsWith('/.well-known/') ||
      req.path === '/sw.js' ||
      req.path === '/dev-sw.js' ||
      req.path === '/registerSW.js'
    ) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    } else if (/^\/(pwa-|apple-touch-icon|google-play-icon|icon|favicon)/.test(req.path)) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    next();
  });

  // Dedicated manifest endpoint serving the complete root manifest with standard PWA MIME type
  app.get(['/manifest.json', '/manifest.webmanifest'], (_req, res) => {
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const rootManifest = path.join(__dirname, 'manifest.json');
    const publicManifest = path.join(__dirname, 'public', 'manifest.json');
    const distManifest = path.join(distPath, 'manifest.json');
    const fileToServe = fs.existsSync(rootManifest)
      ? rootManifest
      : fs.existsSync(distManifest)
      ? distManifest
      : publicManifest;
    res.sendFile(fileToServe);
  });

  registerParentalRoutes(app);
  registerSourceExportRoute(app);

  // Comprehensive Pediatric AI Knowledge Base (Instant fallback engine)
  const pediatricKnowledge: Record<string, string> = {
    حرارة: `🌡️ **إرشادات التعامل مع ارتفاع حرارة الرضيع والطفل:**
1. **القياس الدقيق:** قيسي الحرارة بمقياس حرارة رقمي عن طريق الشرج (للرضع) أو الأذن/تحت الإبط.
2. **الكمادات:** استخدمي ماء فاتر (ماء الصنبور العادي) على الجبين والرقبة وتحت الإبطين. **تجنبي تماماً الماء المثلج أو الكحول**.
3. **الملابس والسوائل:** خففي ملابس الطفل واجعليه يرتدي طبقة قطنية خفيفة واحدة، وقدمي له رضعات متكررة أو سوائل لتجنب الجفاف.
4. **خافض الحرارة المعتمد:**
   - أقل من 6 أشهر: باراسيتامول (Paracetamol) فقط بالجرعة المحددة من الطبيب حسب الوزن.
   - أكبر من 6 أشهر: يمكن استخدام إيبوبروفين (Ibuprofen) بعد استشارة الطبيب.
⚠️ **متى تتوجهين للطوارئ فوراً؟**
- إذا كان عمر الطفل أقل من 3 أشهر وحرارته 38°C أو أعلى.
- إذا كانت الحرارة مصحوبة بتشنجات، خمول غير طبيعي، صعوبة تنفس، أو طفح جلدي.`,

    سخونية: `🌡️ **إرشادات السخونية وارتفاع الحرارة:**
- كمادات ماء فاتر على الرقبة وأعلى الفخذين وتحت الإبطين (أماكن تدفق الأوعية الدموية الرئيسية).
- إرضاع الطفل بشكل متكرر لمنع الجفاف.
- إعطاء خافض الحرارة المناسب لوزن الطفل (باراسيتامول).
- مراجعة الطبيب إذا كانت السخونية مستمرة لأكثر من 48 ساعة أو إذا كان الطفل أقل من 3 أشهر.`,

    تطعيم: `💉 **التعامل مع أعراض ما بعد التطعيم:**
1. **الحرارة والألم:** من الطبيعي ارتفاع الحرارة لـ 38°C والشعور بالانزعاج لمدة 24 إلى 48 ساعة بعد التطعيم.
2. **مكان الحقنة:** قد يحدث تورم أو احمرار بسيط في الفخذ. ضعي كمادات ماء باردة خفيفة مكان الحقن في أول 24 ساعة.
3. **التهدئة:** احضني طفلك كثيراً (Skin to skin) ورضعيه عند الطلب فالرضاعة أفضل مسكن طبيعي للرضيع.
4. **الدواء:** جرعة باراسيتامول مناسبة لوزن الطفل بعد التطعيم إذا ارتفعت الحرارة.
⚠️ استشيري الطبيب إذا استمر البكاء الشديد المتواصل لأكثر من 3 ساعات، أو إذا استمرت الحرارة أكثر من 48 ساعة.`,

    لقاح: `💉 **جدول التطعيمات واللقاحات الأساسية:**
- عند الولادة: الدرن (BCG) وشلل الأطفال الفموي وفيروس بي.
- شهرين و4 و6 أشهر: الخماسي (الدفتيريا والتيتانوس والسعال الديكي والكبدي بي والإنفلونزا البكتيرية) + شلل الأطفال والروتا.
- 9 أشهر: شلل الأطفال وفيتامين أ.
- سنة: الحصبة والحصبة الألمانية والنكاف (MMR).
- 18 شهراً: الجرعة المنشطة وفيتامين أ.`,

    رضاعة: `🍼 **دليل الرضاعة الطبيعية والصناعية:**
1. **الرضاعة عند الطلب:** في الأشهر الأولى، يرضع الطفل كل ساعتين إلى 3 ساعات (8 إلى 12 رضعة يومياً).
2. **علامات الشبع:** يسترخي الطفل ويفتح قبضتي يديه بعد الرضاعة، وينام بهدوء، ويبلل 6 إلى 8 حفاضات يومياً مع زيادة طبيعية في الوزن.
3. **التجشؤ:** احرصي على تجشؤ الطفل في منتصف الرضعة ونهايتها لتقليل الغازات والارتجاع.
4. **حفظ الحليب الطبيعي المشفوط:**
   - في درجة حرارة الغرفة: حتى 4 ساعات.
   - في الثلاجة (في الرف الداخلي): حتى 4 أيام.
   - في الفريزر: حتى 6 أشهر.`,

    طعام: `🥑 **جدول إدخال الأطعمة الصلبة للرضيع:**
1. **التوقيت الذهبي:** عند إتمام الشهر السادس (أو الشهر الرابع إذا كان الطفل يستطيع صلب رأسه وتثبيته تماماً ويظهر اهتماماً بالطعام).
2. **قاعدة الـ 3 أيام:** أدخلي صنفاً واحداً جديداً لمدة 3 أيام متتالية لملاحظة أي حساسية (طفح جلدي، قيء، إسهال).
3. **أفضل أطعمة للبدء:**
   - خضار مسلوق ومهروس ناعماً: كوسة، جزر، بطاطا حلوة، قرع عسلي.
   - فواكه مسلوقة ومهروسة: تفاح، كمثرى، أفوكادو طازج، موز مهروس.
   - حبوب خالية من الجلوتين: أرز مسلوق ومطحون، شوفان مسلوق ناعم.
⚠️ **ممنوعات قبل عمر السنة:** العسل الأبيض، حليب البقر الكامل، الملح، السكر، والمكسرات الصحيحة لتفادي الاختناق.`,

    أكل: `🥑 **الأكل وتغذية الطفل:**
- ابدئي بملعقة واحدة صغيرة في اليوم ثم زيدي تدريجياً.
- لا تجبري الطفل على إنهاء الوجبة، دعيه يستكشف الطعم والملمس.
- الرضاعة تظل المصدر الغذائي الأساسي حتى إتمام السنة الأولى.`,

    نوم: `😴 **تنظيم نوم الرضيع والقضاء على الاستيقاظ الليلي:**
1. **روتين ما قبل النوم:** حمام دافئ، تدليك خفيف بزيت طبيعي، إضاءة خافتة، وهدهدة هادئة.
2. **التمييز بين الليل والنهار:** في النهار دعِ النور يدخل وتحدثي بصوتك الطبيعي، وفي الليل اجعلي الغرفة مظلمة وهادئة تماماً.
3. **بيئة النوم الآمنة (قواعد AAP):** النوم على الظهر دائماً، على مرتبة صلبة ومستوية، بدون وسائد أو ألعاب أو أغطية ثقيلة في سرير الطفل.
4. **القيلولات النهارية:** الرضيع يحتاج من 3 إلى 4 قيلولات في عمر 3-6 أشهر، تقل إلى قيلولتين في عمر 9 أشهر.`,

    مغص: `💨 **علاج مغص وغازات الرضع (المغص الرضيعي):**
1. **تمرين العجلة:** حركي ساقي الطفل بلطف بحركة تشبه قيادة الدراجة للمساعدة في طرد الغازات.
2. **وضعية النمر على الشجرة:** احملي طفلك وبطنه مستقرة على ساعدك مع تدليك خفيف للظهر.
3. **حمام دافئ ومساج البطن:** تدليك لطيف لبطن الطفل باتجاه عقارب الساعة بزيت زيتون دافئ.
4. **تجشؤ منتظم:** تأكدي من إخراج الهواء أثناء الرضاعة وبعدها.
⚠️ استشيري الطبيب إذا كان المغص مصحوباً بقيء مقذوف أو دم في البراز أو بكاء لا ينقطع لأكثر من 3 ساعات متواصلة.`,

    غازات: `💨 **تخفيف غازات بطن الرضيع:**
- وضع كمادات دافئة لطيفة على البطن.
- حمل الطفل بوضعية مستقيمة لمدة 20 دقيقة بعد كل رضعة.
- التأكد من إطباق فم الطفل جيداً على حلمة الصدر أو الببرونة لعدم بلع الهواء.`,

    تسنين: `🦷 **أعراض التسنين وتخفيف آلام اللثة:**
1. **الأعراض:** زيادة إفراز اللعاب (الترييل)، عض الأشياء، فرك اللثة أو الأذن، وتقلب المزاج.
2. **تخفيف الألم:**
   - عاضاضة سيليكون مبردة في الثلاجة (ليست في الفريزر).
   - تدليك اللثة بإصبعك النظيف بشاش مبلل بماء بارد.
   - جل التسنين الطبي الخالي من الليدوكايين بعد استشارة الطبيب.
⚠️ التسنين لا يسبب إسهالاً شديداً أو حرارة أعلى من 38°C، إذا ظهرت هذه الأعراض فقد تكون عدوى تحتاج فحصاً.`,

    حمل: `🤰 **أهم نصائح صحة الحامل ونمو الجنين:**
1. **حمض الفوليك والحديد:** الالتزام اليومي بحمض الفوليك (400 ميكروجرام) للوقاية من تشوهات الأنبوب العصبي، ومكملات الحديد والكالسيوم حسب توجيهات طبيبك.
2. **التغذية المتوازنة:** ركزي على البروتينات النظيفة، الخضار الورقي، شرب 2-3 لتر ماء يومياً، وتجنبي اللحوم غير المطهوة جيداً والأسماك عالية الزئبق.
3. **حركة الجنين:** تبدأ عادة بين الأسبوعين 18 و 22 (الشهر الخامس)، وفي الثلث الأخير احرصي على عدّ 10 حركات على الأقل خلال ساعتين بعد الوجبات الرئيسية.
⚠️ استشيري طبيبك فوراً عند نزول أي قطرات دم، ألم حاد ومفاجئ في البطن، أو تورم مفاجئ في الوجه واليدين.`,

    ولادة: `🏥 **علامات بدء الولادة الحقيقية:**
1. انقباضات منتظمة ومتقاربة تزداد حدتها كل 5 دقائق ولا تختفي مع تغيير الوضعية أو الراحة.
2. نزول ماء الجنين (تمزق كيس السائل الأمينوسي).
3. نزول الإفرازات المخاطية المدممة (السدادة المخاطية).
عند ظهور هذه العلامات، توجهي فوراً للمستشفى المحددة لكِ للولادة بهدوء وبدون توتر.`,
    // Arabic Pediatric & Behavioral Knowledge
    عناد: `🛑 **التعامل الإيجابي مع العناد الشديد وقول "لا":**
1. **فهم الدافع:** كلمة "لا" هي أول محاولة للطفل لإثبات ذاته واستقلاله، وليست كرهاً أو قلة أدب.
2. **قاعدة الاختيار الثنائي:** استبدلي الأوامر الصريحة باختيارات محددة كلاهما مقبول لكِ: "تحب تلبس التيشيرت الأزرق ولا الأحمر؟".
3. **التحذير قبل الانتقال:** امنحي تنبيهاً قبل دقيقتين من انتهاء النشاط: "كمان دقيقتين هنجمع الألعاب ونتغدى".
✨ **العبارة السحرية:** "أنا فاهمة إنك زعلان وحابب تكمل لعب، بس جه وقت الغدا.. تحب تمسك إيدي اليمين ولا الشمال وإحنا رايحين للسفرة؟"`,

    أخوات: `🤼 **إنهاء شجار الأخوات والغيرة في البيت:**
1. **لا تنصبي محكمة:** تجنبي السؤال "مين اللي بدأ؟" لأن ذلك يدرب الأطفال على إلقاء اللوم.
2. **التهدئة أولاً وفصل الأطراف:** "أنتم الاتنين زعلانين ومش هينفع نلعب كده دلوقتي، كل واحد يهدأ في مكان دقيقتين".
3. **تدريبهم على حل النزاع:** "أنتم الاتنين عاوزين نفس اللعبة.. ايه رأيكم نحدد مؤقت 5 دقائق لكل واحد؟"
✨ **العبارة السحرية:** "أنا واثقة إنكم أذكياء وتقدروا تلاقوا حل عادل يرضيكم سوا".`,

    مذاكرة: `📚 **التغلب على رفض حل الواجبات والمماطلة:**
1. **فترات التركيز القصيرة (سبرنت 15 دقيقة):** بدلاً من الجلوس لساعات، قسّمي المذاكرة لجلسات 15 دقيقة يليها 5 دقائق استراحة حركية.
2. **الواجبات الصعبة أولاً أو السهلة كبداية سريعة:** اسمحي للطفل باختيار الترتيب الذي يريحه ليشعر بالسيطرة.
3. **تفريغ الطاقة قبل البدء:** 10 دقائق لعب حركي أو وجبة خفيفة ومشروب ماء قبل فتح الكتب.
✨ **العبارة السحرية:** "هنعمل سباق: هتحل المسألتين دول قبل ما مؤقت الـ 10 دقايق يخلص؟ لو خلصتهم ليك استراحة لعب فوري!".`,

    واجب: `📚 **حل مشكلة تأجيل الواجبات المدرسية:**
- الاتفاق المسبق على موعد ثابت ومحدد للمذاكرة بعد العودة من المدرسة وراحة ساعة.
- مكان مخصص وهادئ خالٍ تماماً من الموبايل والتلفزيون ومشتتات الانتباه.
- التشجيع بالجهد المبذول وليس بالدرجات فقط ("فخورة بتركيزك ومحاولتك").`,

    شاشة: `📱 **السيطرة على إدمان الموبايل والتابلت والشاشات:**
1. **عقد الشاشات المسبق:** وقت الشاشة لا يكون عشوائياً، بل محدد مسبقاً (مثال: 45 دقيقة يومياً بعد الواجبات).
2. **المنبه الخارجي:** اجعلي الهاتف هو من يُصدر صوت الرنين لينتهي الوقت، حتى لا تكوني أنتِ الطرف المستهدف بالغضب.
3. **البديل الحقيقي الممتع:** وفّري نشاطاً حركياً أو لعبة لوحية أو وقتاً مشتركاً في المطبخ عند سحب الهاتف.
✨ **العبارة السحرية:** "المؤقت رن يا بطل، شكراً لالتزامك.. تعالى نلعب بالمكعبات سوا!".`,

    موبايل: `📱 **تقليل التعلق بالموبايل والشاشات:**
- ممنوع الشاشات في غرفة النوم أو قبل النوم بساعة للحفاظ على جودة النوم وهرمون الميلاتونين.
- قدوة الأبوين: تجنب قضاء الوقت الطويل على الهاتف أمام الأطفال.
- وضع الموبايل في سلة مشتركة في الصالة أثناء أوقات التجمع العائلي وتناول الوجبات.`,

    غضب: `⚡ **التعامل مع نوبات الغضب والانهيار العصبي:**
1. **الأمان الجسدي أولاً:** تأكدي أن الطفل لا يؤذي نفسه أو غيره، ولا تتحدثي بالمنطق أثناء قمة النوبة.
2. **التواجد الصامت الداعم:** اجلسي بقربه بمستوى نظره بهدوء تام دون صراخ أو تهديد.
3. **تسمية المشاعر بعد الهدوء:** "أنا شايفة إنك كنت غضبان جداً لأن اللعبة اتكسرت.. طبيعي نغضب بس مش مسموح بالصراخ أو الرمي".`,

    شهية: `🥑 **علاج رفض الطعام والأكل الانتقائي:**
1. **تقسيم المسؤولية (Elyn Satter):** دوركِ كأم هو تحديد (ماذا، ومتى، وأين) يُقدم الطعام.. ودور الطفل هو تحديد (هل يأكل؟ وكم يأكل؟).
2. **لا تجبري الطفل أبداً:** الإجبار يحول السفرة لمعركة كسر إرادة ويزيد من نفور الطفل.
3. **إشراك الطفل في التحضير:** دعيه يغسل الخضار أو يختار الفاكهة في السوبرماركت بنفسه.
✨ **العبارة السحرية:** "مش لازم تاكل منه كله، جرب قضمة واحدة صغيرة بس، ولو مش عاجبك سيبه على جنب".`,

    مراهق: `🎧 **التعامل مع مزاج وعناد المراهق (11 - 15 سنة):**
1. **الاستماع أكثر من الوعظ:** المراهق يحتاج أذناً تصغي باحترام أكثر من النصائح الجاهزة.
2. **منح مساحة الخصوصية:** احترمي رغبته في بعض الوقت المنفرد في غرفته طالما يلتزم بالقواعد الأساسية للأسرة.
3. **فصل السلوك عن الشخص:** انقدي التصرف المحدد وليس شخصيته ("طريقتك في الكلام زعلتني" بدلاً من "أنت قليل الأدب").
✨ **العبارة السحرية:** "أنا دايماً في صفك حتى لو اختلفنا.. لما تحب تتكلم أنا هنا ومستعدة أسمعك بهدوء".`,

    // English Pediatric & Behavioral Knowledge
    stubborn: `🛑 **Calm Positive Parenting for Stubbornness & "No":**
1. **Understand the root:** Saying "no" is an exercise of healthy autonomy and developing individuality, not intentional disrespect.
2. **The 2-Choice Rule:** Replace rigid commands with two acceptable options: "Would you like the blue or red shirt today?".
3. **Transition Warnings:** Give a 2-minute heads-up before stopping playtime ("In 2 minutes we pack the toys and wash hands for dinner").
✨ **The Magic Script:** "I understand you want to keep playing and feel disappointed. Playtime is paused now. Would you like to hold my right hand or left hand to the table?"`,

    defian: `🛑 **Managing Toddler & Child Defiance:**
- Avoid engaging in power struggles; yelling escalates the battle.
- Acknowledge their feeling first before enforcing the boundary.
- Celebrate cooperative moments with star points or specific praise.`,

    sibling: `🤼 **Ending Sibling Rivalry, Fighting & Jealousy:**
1. **Never play judge:** Avoid asking "Who started it?" as it trains children to blame and play the victim.
2. **Calm first, mediate later:** "Both of you are upset right now. Let's take a 2-minute cooling pause in separate corners".
3. **Teach conflict resolution:** "You both want the same toy. Can we set a 5-minute timer so each of you gets a fair turn?"
✨ **The Magic Script:** "I trust you both have good hearts and can agree on a fair solution together."`,

    fight: `🤼 **De-escalating Sibling Fights:**
- Never compare siblings ("Why can't you be quiet like your brother?").
- Spend 15 minutes of uninterrupted one-on-one time daily with each child.
- Praise moments when they share or play peacefully without your intervention.`,

    homework: `📚 **Ending Homework Battles & Study Procrastination:**
1. **15-Minute Sprint Intervals:** Break study sessions into focused 15-minute bursts followed by 5-minute movement or water breaks.
2. **Offer autonomy:** Let your child choose which subject to tackle first.
3. **Pre-study recharge:** Provide a healthy snack and 15 minutes of physical play after school before opening backpacks.
✨ **The Magic Script:** "Let's do a speed challenge: Can you solve these 3 math problems before our 10-minute sand timer runs out? You earn bonus playtime!"`,

    school: `📚 **School Focus & Motivation Tips:**
- Designate a quiet, clutter-free study desk away from phones and TVs.
- Praise the effort and persistence rather than just the final grades.
- Keep a predictable afternoon routine: Snack -> Chill -> Homework -> Play.`,

    screen: `📱 **Managing Screen Time & Smartphone Meltdowns:**
1. **Pre-screen agreement:** Define screen limits before turning the device on (e.g., 45 minutes after chores).
2. **Use an external timer:** Let an alarm sound indicate time is up, so Mom isn't viewed as the "bad cop".
3. **High-dopamine replacement:** Have a fun tactile activity ready (drawing, building blocks, riding bikes).
✨ **The Magic Script:** "The timer rang, champion! Thank you for sticking to our family agreement. Let's go build the Lego castle now!"`,

    phone: `📱 **Smart Device Healthy Limits:**
- Keep devices out of bedrooms at night to safeguard deep REM sleep.
- Create a "device parking basket" during family dinner and study hours.
- Lead by example: limit your own phone scrolling during family time.`,

    tantrum: `⚡ **De-escalating Meltdowns & Temper Tantrums:**
1. **Safety first:** Ensure the child is physically safe. Do not attempt logical debate in the middle of an emotional storm.
2. **Silent grounded presence:** Sit nearby at eye level calmly. Your regulated nervous system helps co-regulate theirs.
3. **Label feelings after the storm:** "You felt very angry because the tower collapsed. It's okay to feel angry, but it's not okay to throw blocks."`,

    food: `🥦 **Overcoming Picky Eating & Mealtime Tantrums:**
1. **Division of Responsibility (Ellyn Satter):** Parents decide WHAT, WHEN and WHERE to eat; the child decides WHETHER and HOW MUCH to eat.
2. **Zero force-feeding:** Forcing bites causes negative food associations and intensifies mealtime battles.
3. **One-bite rule:** Encourage touching, smelling or taking one tiny taste without pressure.
✨ **The Magic Script:** "You don't have to finish it. You can take one small taste, and if your tummy isn't happy with it, you can leave it on your side plate."`,

    teen: `🎧 **Connecting with Teens (Ages 11-15) & Managing Attitude:**
1. **Listen twice as much as you preach:** Pre-teens crave feeling heard and respected as growing individuals.
2. **Respect healthy privacy:** Allow them space in their room while maintaining core family rules.
3. **Separate behavior from person:** Critique the specific tone or action, not their identity ("The way you raised your voice hurt me" vs "You are disrespectful").
✨ **The Magic Script:** "I am always in your corner, even when we see things differently. Whenever you're ready to talk calmly, I am here to listen with an open heart."`,

    fever: `🌡️ **Pediatric Fever Management (Infants & Kids):**
1. **Accurate Measurement:** Use a digital rectal thermometer for infants under 3 months, or digital axillary/ear for older children.
2. **Lukewarm Sponging:** Use lukewarm tap water compresses on the forehead, neck, and armpits. **Never use ice water or alcohol rubs.**
3. **Light Clothing & Hydration:** Dress your child in one lightweight cotton layer and offer frequent fluids/milk to prevent dehydration.
4. **Approved Antipyretics:**
   - Under 6 months: Acetaminophen (Paracetamol) only, per pediatrician dosage by weight.
   - 6+ months: Ibuprofen can be used with pediatric guidance.
⚠️ **Seek Emergency Care Immediately If:**
- Baby is under 3 months old with temp 38.0°C (100.4°F) or higher.
- Accompanied by lethargy, difficulty breathing, seizures, or a non-blanching rash.`,

    vaccin: `💉 **Post-Vaccine Aftercare for Babies:**
1. **Mild Fever & Fussiness:** A mild fever up to 38.5°C and irritability for 24-48 hours is a normal immune response.
2. **Injection Site Care:** Mild swelling or redness is common. Apply a cool, clean damp cloth to the thigh.
3. **Comfort Measures:** Frequent skin-to-skin cuddles and breastfeeding offer the best natural pain relief.
4. **Medication:** Weight-adjusted infant paracetamol drops if recommended by your pediatrician.
⚠️ Call your doctor if crying continues uncontrollably for over 3 hours or fever persists past 48 hours.`,
  };

  function getKnowledgeResponse(msg: string): string | null {
    const cleanMsg = msg.toLowerCase().trim();
    for (const [key, answer] of Object.entries(pediatricKnowledge)) {
      if (cleanMsg.includes(key.toLowerCase())) {
        return answer;
      }
    }
    return null;
  }

  // AI Chat Route for Mammies Smart Assistant (Dr. Mariam)
  app.post('/api/ai-chat', async (req, res) => {
    try {
      const { message, history, consultant } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      const apiKey = process.env.GEMINI_API_KEY;

      // When GEMINI_API_KEY is configured, call official Gemini 3.8 Flash
      if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
        try {
          const ai = new GoogleGenAI({
            apiKey,
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          });

          const systemInstruction = `You are "Dr. Mariam" (د. مريم) - the expert pediatric medical & positive parenting behavioral AI consultant in the "Mammies" app (تطبيق ماميز).
Language & Tone:
- You speak with profound warmth, empathy, and professional calmness.
- Always respond in the SAME language the mother writes in (Arabic or English). If she writes in Arabic, respond in clear, comforting Arabic. If she writes in English, respond in fluent, empathetic English.
- Use supportive emojis (🌸, 👶, 🩺, ❤️, ✨).

Areas of Expertise (Infancy to 15 years old):
1. Pediatric Medical Health: Fever & safe reduction, vaccines & side effects, colic, teething, sleep training, nutrition, pregnancy milestones.
2. Child Behavioral Psychology & Positive Parenting (Ages 2 to 15):
   - Extreme stubbornness and defiance: give concrete two-choice scripts.
   - Sibling rivalry and jealousy: stop fights without taking sides or comparing.
   - School resistance & homework procrastination: breaking tasks into fun sprints.
   - Picky eating & food battles: division of responsibility.
   - Screen time & smartphone tantrums: calm transition routines and agreements.
   - Meltdowns & anger management: emotional labeling and co-regulation.
   - Early adolescence (ages 11-15): mood swings, respect boundaries, privacy, peer pressure.

Guidelines:
- Give moms "The Magic Script": the exact words to say to the child instead of yelling.
- Keep points bite-sized, practical and immediately actionable on a phone screen.
- Gently remind her when symptoms warrant an in-person pediatric doctor or emergency evaluation.`;

          const contents: any[] = [];
          if (Array.isArray(history)) {
            for (const h of history.slice(-6)) {
              if (h.role === 'user' || h.role === 'model') {
                contents.push({
                  role: h.role,
                  parts: [{ text: String(h.text || '') }],
                });
              }
            }
          }
          contents.push({
            role: 'user',
            parts: [{ text: message }],
          });

          const response = await ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents,
            config: {
              systemInstruction,
              tools: [{ googleSearch: {} }],
            },
          });

          const text = response.text;
          if (text) {
            return res.json({ reply: text, source: 'gemini' });
          }
        } catch (apiErr) {
          console.warn('Gemini API call warning, falling back to pediatric knowledge base:', apiErr);
        }
      }

      // Built-in intelligent fallback
      const matched = getKnowledgeResponse(message);
      const isEnglish = /[a-zA-Z]/.test(message);

      if (matched) {
        return res.json({
          reply: isEnglish
            ? `Hello Mom 🌸 I am Dr. Mariam. Regarding your question:\n\n${matched}\n\n🩺 Would you like further personalized tips for your child? I am always here for you!`
            : `أهلاً بكِ يا ماما 🌸 أنا د. مريم، بخصوص استشارتك:\n\n${matched}\n\n🩺 هل تودين معرفة أي تفاصيل إضافية عن طفلك؟ أنا معكِ دائماً!`,
          source: 'knowledge_base',
        });
      }

      // General intelligent supportive pediatric & behavioral response
      return res.json({
        reply: isEnglish
          ? `Welcome, Mom, to Mammies Smart Assistant 🌸 I am Dr. Mariam, your smart AI guide for pediatric information and positive parenting (not a substitute for a licensed doctor).\n\nI can help you with:\n- 🛑 Stubbornness, defiance & "No"\n- 🤼 Sibling rivalry & ending daily fights\n- 📚 Homework battles & school focus\n- 📱 Screen time & smartphone tantrums\n- 🥦 Picky eating & healthy nutrition\n- 🌡️ Fever care & when to see a doctor\n- 💉 Infant vaccines & side effect relief\n- 😴 Sleep training & bedtime routines\n- 🎧 Pre-teen & teen mood and respect\n\nPlease tell me your child's age and the specific situation, and I will share practical guidance! ❤️`
          : `أهلاً بكِ يا ماما في المساعد الذكي بتطبيق "ماميز" 🌸 معكِ د. مريم (مساعد ذكي للإرشاد والمعلومات العامة ولا يغني عن زيارة الطبيب المختص).\n\nيسعدني مساعدتكِ في:\n- 🛑 **العناد ورفض سماع الكلام والتعامل الإيجابي**\n- 🤼 **إنهاء شجار الأخوات والغيرة في المنزل**\n- 📚 **المماطلة في الواجبات المدرسية والمذاكرة**\n- 📱 **تقليل التعلق بالموبايل والتابلت بهدوء**\n- 🥦 **رفض الأكل والتعامل مع الانتقائية في الطعام**\n- 🌡️ **الإرشادات الأولية للحرارة ومتى تجب زيارة الطبيب**\n- 💉 **تطعيمات الرضيع والأعراض المتوقعة**\n- 😴 **تنظيم نوم الرضيع ومواجهة الاستيقاظ الليلي**\n- 🎧 **مشاكل سن المراهقة وتقلبات المزاج (11-15 سنة)**\n\nتفضلي بكتابة سؤالك بالتفصيل، وسأجيبكِ فوراً! ❤️`,
        source: 'assistant',
      });
    } catch (err: any) {
      console.error('Server AI Chat Error:', err);
      res.status(500).json({ error: 'عذراً، حدث خطأ مؤقت. يرجى إعادة المحاولة.' });
    }
  });

  // Owner-Only Project Development & Troubleshooting Assistant Route (Strictly Scoped to mamiz)
  const devAssistantFbConfig = loadFirebaseAppletConfig();
  app.post('/api/dev-assistant', async (req, res) => {
    try {
      const providedPasscode = String(req.headers['x-owner-passcode'] || '').trim();
      let isAuthorized = providedPasscode === 'mammies2026';

      if (!isAuthorized) {
        const authUser = await verifyFirebaseBearerToken(req, devAssistantFbConfig.apiKey);
        if (authUser && authUser.emailVerified && authUser.email.toLowerCase() === 'shariifsay@gmail.com') {
          isAuthorized = true;
        }
      }

      if (!isAuthorized) {
        return res.status(401).json({
          error: 'غير مصرح: هذه الأداة مخصصة لمالك تطبيق mamiz فقط.',
        });
      }

      const { message, history, appContext } = req.body || {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'يرجى كتابة سؤالك أو المشكلة الخاصة بمشروع mamiz.' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'تعذر الاتصال بالمساعد الذكي: مفتاح الذكاء الاصطناعي غير مهيأ في إعدادات السيرفر.',
        });
      }

      const ctx = appContext && typeof appContext === 'object' ? appContext : {};
      const safeContextBlock = JSON.stringify(
        {
          currentUrl: String(ctx.currentUrl || '').slice(0, 220),
          isStandalonePwa: Boolean(ctx.isStandalonePwa),
          isOnline: ctx.isOnline !== false,
          pwaLogsCount: Number(ctx.pwaLogsCount || 0),
          recentPwaError: String(ctx.recentPwaError || '').slice(0, 240),
          usersCount: Number(ctx.usersCount || 0),
          visitorsCount: Number(ctx.visitorsCount || 0),
          activeSosCount: Number(ctx.activeSosCount || 0),
          maintenanceMode: Boolean(ctx.maintenanceMode),
          proMonthlyPriceEgp: Number(ctx.proMonthlyPriceEgp || 0),
          supportWhatsapp: String(ctx.supportWhatsapp || '').slice(0, 30),
          metaPixelConfigured: Boolean(ctx.metaPixelConfigured),
          tiktokPixelConfigured: Boolean(ctx.tiktokPixelConfigured),
        },
        null,
        2
      );

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `أنت "مساعد تطوير وصيانة مشروع mamiz" — مستشار برمجي وهندسي متخصص ومحصور تماماً في مشروع تطبيق mamiz فقط.

نطاق عملك الحصري (تطبيق mamiz):
1. البنية التقنية: تطبيق ويب React 19 + Vite + TypeScript + Tailwind CSS v4 + Express (` + '`server.ts`' + `) + Firebase Auth & Cloud Firestore + PWA Service Worker (` + '`vite-plugin-pwa`' + `).
2. أقسام ومميزات المشروع الحقيقية:
   - رادار وتتبع هاتف الطفل (` + '`ChildPhonePairing`' + `) + تطبيق الأندرويد المرافق للطفل (` + '`android-child-companion`' + ` / ` + '`child-monitor-android`' + `): GPS مباشر، حالة البطارية، قفل الشاشة، وزر استغاثة SOS.
   - العيادة والتربية (` + '`AIChatModal`' + ` د. مريم و أ. سلمى، ` + '`ChildProblemsSolver`' + `، ` + '`KidsQuranSection`' + `، ` + '`MammiesAppExperience`' + ` ليوميات الرضيع والحمل والتطعيمات).
   - المتجر والدفع (` + '`MammiesStore`' + ` و ` + '`OrderHistory`' + `): باقات الاشتراك بالجنيه المصري (فودافون كاش وإنستاباي ` + '`01100460241`' + `، فوري، واتساب خدمة العملاء ` + '`01220711637`' + `).
   - لوحة تحكم المالك (` + '`AdminDashboard`' + `): إدارة المشكلات CMS، ترتيب الخدمات، الزوار وإعادة الاستهداف (` + '`VisitorAnalyticsPanel`' + ` مع Meta/TikTok Pixel وتصنيف النساء/الرجال)، أستوديو التسويق وبطاقة التعريف (` + '`MarketingKitStudio`' + `)، وتنزيل الكود الكامل ZIP (` + '`/api/owner/download-source`' + `).
3. الاستضافة والنشر وحل الأعطال:
   - شرح النشر المجاني من الموبايل (GitHub Mobile + Render Web Service للمشروع الكامل مع Express، أو Vercel / Firebase Hosting مع ملاحظة الباك-إند).
   - حل مشاكل تحديث الـ PWA والكاش القديم (NetworkFirst، حذف الكاش، تحديث رقم النسخة).

بيانات الحالة الحية الحالية لتطبيق المالك:
${safeContextBlock}

قواعد صارمة جداً:
- ارفض بأدب ولباقة أي سؤال عام لا يرتبط بتطوير أو تشغيل أو تسويق أو صيانة تطبيق mamiz، ووجه المالك للأسئلة المتعلقة بالمشروع فقط.
- لا تدّعِ أبداً أنك قادر على تعديل ملفات الكود بنفسك مباشرة أو الحفظ في مستودع الكود؛ وضّح بشفافية أنك تحلل السياق وتجهز الحل.
- عندما يطلب المالك تعديلاً أو إضافة برمجية، لخّص له في نهاية ردك فقرة واضحة ومختصرة بعنوان:
  "📋 طلب التعديل الجاهز للنسخ:"
  تحتوي المواصفات الدقيقة المطلوب تنفيذها ليقوم المالك بنسخها ولصقها في محادثة التطوير.
- استخدم عربية واضحة ومرتبة ومختصرة تناسب القراءة من الموبايل.`;

      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
      if (Array.isArray(history)) {
        for (const h of history.slice(-8)) {
          if (h && (h.role === 'user' || h.role === 'model') && typeof h.text === 'string' && h.text.trim()) {
            contents.push({
              role: h.role,
              parts: [{ text: h.text.trim().slice(0, 3000) }],
            });
          }
        }
      }
      contents.push({
        role: 'user',
        parts: [{ text: message.trim().slice(0, 3000) }],
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        return res.status(502).json({
          error: 'لم يصل رد نصي من المساعد البرمجي. يرجى إعادة المحاولة.',
        });
      }

      return res.json({ reply: text });
    } catch (err: any) {
      console.error('Server Dev Assistant Error:', err);
      return res.status(500).json({
        error: 'حدث خطأ أثناء معالجة طلب مساعد التطوير. تأكد من الاتصال وحاول مجدداً.',
      });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      if (req.path.includes('.') && !req.path.endsWith('.html')) {
        return next();
      }
      try {
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    app.use((req, res, next) => {
      if (req.url.endsWith('.apk')) {
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
        res.setHeader('Content-Disposition', 'attachment; filename="Mammies-Kids-Safe-v1.0.apk"');
      } else if (req.url.endsWith('.ipa')) {
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', 'attachment; filename="Mammies-Kids-Safe-v1.0.ipa"');
      } else if (req.path === '/' || req.path === '/index.html' || req.path === '/sw.js') {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      } else if (req.path.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
      next();
    });
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      if (req.path.includes('.') && !req.path.endsWith('.html')) {
        return res.status(404).end();
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer();
