import { GoogleGenAI } from '@google/genai';
import {
  HttpHandlerResult,
  HttpLikeRequest,
  loadFirebaseAppletConfig,
  normalizeJsonBody,
  verifyFirebaseBearerToken,
} from './parentalCore.ts';

const OWNER_EMAIL = 'shariifsay@gmail.com';
const UNAVAILABLE_MESSAGE = 'المساعد غير متاح الآن، حاولي لاحقًا';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function handleAiChatRequest(req: HttpLikeRequest): Promise<HttpHandlerResult> {
  try {
    const body = normalizeJsonBody(req.body);
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const history = Array.isArray(body.history) ? body.history : [];
    const consultant = body.consultant === 'salma' ? 'salma' : 'mariam';

    if (!message) {
      return { status: 400, body: { error: 'يرجى كتابة الرسالة أولاً.' } };
    }

    const ai = createGeminiClient();
    if (!ai) {
      return {
        status: 503,
        body: { error: UNAVAILABLE_MESSAGE },
      };
    }

    const systemInstruction =
      consultant === 'salma'
        ? `You are "Ms. Salma" (أ. سلمى) — the family & social positive parenting assistant in "ماميز (Mammies)".
Language & Tone:
- Speak with deep empathy, warmth, and respect.
- Reply in the SAME language the mother uses (Arabic or English).
- Focus on shielding children from family tension, sibling fairness, handling bullying, maternal burnout prevention, and respectful communication with teens.
- Provide practical, bite-sized steps and a clear "Magic Script" (العبارة السحرية) she can say today.
- Clarify gently that guidance is educational and does not replace a licensed specialist when needed.`
        : `You are "Dr. Mariam" (د. مريم) — the pediatric information & positive parenting AI assistant in "ماميز (Mammies)".
Language & Tone:
- Speak with profound warmth, empathy, and professional calmness.
- Reply in the SAME language the mother writes in (Arabic or English).
- Use supportive emojis (🌸, 👶, 🩺, ❤️, ✨).
- Cover infant care, fever guidance, vaccines, colic, sleep, picky eating, homework battles, sibling rivalry, screen habits, and teens (11-15).
- Give practical steps and "The Magic Script" (العبارة السحرية) instead of yelling.
- Remind her clearly when symptoms require an in-person pediatrician or emergency evaluation.`;

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const h of history.slice(-6)) {
      if (
        h &&
        typeof h === 'object' &&
        ((h as { role?: string }).role === 'user' || (h as { role?: string }).role === 'model') &&
        typeof (h as { text?: unknown }).text === 'string' &&
        (h as { text: string }).text.trim()
      ) {
        contents.push({
          role: (h as { role: 'user' | 'model' }).role,
          parts: [{ text: (h as { text: string }).text.trim().slice(0, 3000) }],
        });
      }
    }
    contents.push({
      role: 'user',
      parts: [{ text: message.slice(0, 3000) }],
    });

    const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
    let replyText = '';
    let lastErr: unknown = null;

    for (const modelName of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction,
            },
          });
          const candidate = response.text?.trim();
          if (candidate) {
            replyText = candidate;
            break;
          }
        } catch (err) {
          lastErr = err;
          const status =
            err && typeof err === 'object' && 'status' in err
              ? Number((err as { status?: unknown }).status)
              : 0;
          if (status === 400 || status === 401 || status === 403) {
            throw err;
          }
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 650));
          }
        }
      }
      if (replyText) break;
    }

    if (!replyText) {
      if (lastErr) {
        console.error('Gemini AI Chat Error after retries:', lastErr);
      }
      return {
        status: 503,
        body: { error: UNAVAILABLE_MESSAGE },
      };
    }

    return {
      status: 200,
      body: { reply: replyText, source: 'gemini' },
    };
  } catch (err) {
    console.error('Gemini AI Chat Error:', err);
    return {
      status: 503,
      body: { error: UNAVAILABLE_MESSAGE },
    };
  }
}

export async function handleDevAssistantRequest(req: HttpLikeRequest): Promise<HttpHandlerResult> {
  try {
    const fbConfig = loadFirebaseAppletConfig();
    const authUser = await verifyFirebaseBearerToken(req, fbConfig.apiKey);

    if (
      !authUser ||
      !authUser.emailVerified ||
      authUser.email.toLowerCase() !== OWNER_EMAIL
    ) {
      return {
        status: 401,
        body: {
          error: 'غير مصرح: هذه الأداة مخصصة لحساب Google المعتمد لمالك تطبيق ماميز (Mammies) فقط.',
        },
      };
    }

    const body = normalizeJsonBody(req.body);
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const history = Array.isArray(body.history) ? body.history : [];
    const appContext = body.appContext;

    if (!message) {
      return { status: 400, body: { error: 'يرجى كتابة سؤالك أو المشكلة الخاصة بمشروع ماميز (Mammies).' } };
    }

    const ai = createGeminiClient();
    if (!ai) {
      return {
        status: 503,
        body: { error: UNAVAILABLE_MESSAGE },
      };
    }

    const ctx =
      appContext && typeof appContext === 'object' ? (appContext as Record<string, unknown>) : {};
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

    const systemInstruction = `أنت "مساعد تطوير وصيانة مشروع ماميز (Mammies)" — مستشار برمجي وهندسي متخصص ومحصور تماماً في مشروع تطبيق ماميز (Mammies) فقط.

نطاق عملك الحصري (تطبيق ماميز Mammies):
1. البنية التقنية: تطبيق ويب React 19 + Vite + TypeScript + Tailwind CSS v4 + Vercel Serverless API (/api/*) + Express للتشغيل المحلي + Firebase Auth & Cloud Firestore + PWA Service Worker (vite-plugin-pwa).
2. أقسام ومميزات المشروع الحقيقية:
   - رادار ومتابعة هاتف الطفل (ChildPhonePairing) عبر تطبيق أندرويد منفصل للطفل (child-monitor-android / android-child-companion)، بينما هاتف الأم يستخدم الرابط كـ PWA.
   - العيادة والتربية الإيجابية (AIChatModal د. مريم وأ. سلمى، ChildProblemsSolver، KidsQuranSection، MammiesAppExperience ليوميات الرضيع والحمل والتطعيمات).
   - المتجر والدفع (MammiesStore و OrderHistory): باقات الاشتراك بالجنيه المصري، فودافون كاش وإنستاباي (01100460241)، وواتساب خدمة العملاء (01220711637).
   - لوحة تحكم المالك (AdminDashboard): إدارة المشكلات CMS، ترتيب الخدمات، تحليلات الزوار والأحداث (VisitorAnalyticsPanel)، وأستوديو التسويق (MarketingKitStudio).

بيانات الحالة الحية الحالية لتطبيق المالك:
${safeContextBlock}

قواعد صارمة جداً:
- ارفض بأدب ولباقة أي سؤال عام لا يرتبط بتطوير أو تشغيل أو تسويق أو صيانة تطبيق ماميز (Mammies).
- لا تدّعِ أبداً أنك قادر على تعديل ملفات الكود بنفسك مباشرة؛ وضّح بشفافية أنك تحلل السياق وتجهز الحل.
- عندما يطلب المالك تعديلاً برمجياً، لخّص له في نهاية ردك فقرة واضحة بعنوان: "📋 طلب التعديل الجاهز للنسخ:".
- استخدم عربية واضحة ومرتبة ومختصرة تناسب القراءة من الموبايل.`;

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const h of history.slice(-8)) {
      if (
        h &&
        typeof h === 'object' &&
        ((h as { role?: string }).role === 'user' || (h as { role?: string }).role === 'model') &&
        typeof (h as { text?: unknown }).text === 'string' &&
        (h as { text: string }).text.trim()
      ) {
        contents.push({
          role: (h as { role: 'user' | 'model' }).role,
          parts: [{ text: (h as { text: string }).text.trim().slice(0, 3000) }],
        });
      }
    }
    contents.push({
      role: 'user',
      parts: [{ text: message.slice(0, 3000) }],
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
      return {
        status: 503,
        body: { error: UNAVAILABLE_MESSAGE },
      };
    }

    return { status: 200, body: { reply: text } };
  } catch (err) {
    console.error('Server Dev Assistant Error:', err);
    return {
      status: 503,
      body: { error: UNAVAILABLE_MESSAGE },
    };
  }
}
