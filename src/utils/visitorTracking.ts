import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../firebase';

export type AudienceGender = 'female' | 'male' | 'unspecified';
export type DeviceCategory = 'android' | 'ios' | 'desktop';

const GENDER_STORAGE_KEY = 'mammies_audience_gender';

declare global {
  interface Window {
    fbq?: ((...args: any[]) => void) & {
      callMethod?: (...args: any[]) => void;
      queue?: any[];
      loaded?: boolean;
      version?: string;
      push?: (...args: any[]) => void;
    };
    _fbq?: any;
    ttq?: any;
    TiktokAnalyticsObject?: string;
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
    __mammiesMetaPixelInit?: string;
    __mammiesTiktokPixelInit?: string;
    __mammiesGoogleTagInit?: string;
  }
}

export function getSavedAudienceGender(): AudienceGender {
  try {
    const params = new URLSearchParams(window.location.search);
    const utmGender = (params.get('utm_gender') || '').toLowerCase();
    if (utmGender === 'female' || utmGender === 'male') {
      localStorage.setItem(GENDER_STORAGE_KEY, utmGender);
      return utmGender;
    }
    const stored = localStorage.getItem(GENDER_STORAGE_KEY);
    if (stored === 'female' || stored === 'male') return stored;
  } catch {
    // ignore storage errors
  }
  return 'unspecified';
}

export function setSavedAudienceGender(gender: 'female' | 'male') {
  try {
    localStorage.setItem(GENDER_STORAGE_KEY, gender);
  } catch {
    // ignore
  }
}

export function detectDeviceCategory(uaInput?: string): DeviceCategory {
  const ua = (uaInput ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')).toLowerCase();
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  return 'desktop';
}

export function isLikelyBotUserAgent(uaInput?: string): boolean {
  const ua = (uaInput ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')).toLowerCase();
  if (!ua) return true;
  return /(bot|crawler|spider|preview|facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|slackbot|discordbot|headlesschrome|lighthouse|pingdom|uptime|vercel|curl|wget|python-requests|go-http-client|meta-externalagent|bytespider|tiktokspider|bingpreview|google-inspectiontool)/i.test(
    ua
  );
}

export function detectCountryLabel(): string {
  try {
    const lang = (navigator.language || 'ar').toLowerCase();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Riyadh')) return 'السعودية 🇸🇦';
    if (tz.includes('Dubai')) return 'الإمارات 🇦🇪';
    if (tz.includes('Kuwait')) return 'الكويت 🇰🇼';
    if (tz.includes('Qatar')) return 'قطر 🇶🇦';
    if (tz.includes('Bahrain')) return 'البحرين 🇧🇭';
    if (tz.includes('Amman')) return 'الأردن 🇯🇴';
    if (tz.includes('Cairo')) return 'مصر 🇪🇬';
    if (tz.includes('Casablanca') || tz.includes('Algiers') || tz.includes('Tunis')) {
      return 'المغرب العربي 🌍';
    }
    if (lang.startsWith('ar')) return 'مصر 🇪🇬';
    return 'دولية 🌍';
  } catch {
    return 'مصر 🇪🇬';
  }
}

export function detectReferrerLabel(): string {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const utmSource = (searchParams.get('utm_source') || '').trim();
    const hasFb =
      searchParams.has('fbclid') || document.referrer.toLowerCase().includes('facebook');
    const hasIg = document.referrer.toLowerCase().includes('instagram');
    const hasTt =
      searchParams.has('ttclid') || document.referrer.toLowerCase().includes('tiktok');

    if (utmSource) return `حملة: ${utmSource}`;
    if (hasFb) return 'فيسبوك (Facebook)';
    if (hasIg) return 'إنستغرام (Instagram)';
    if (hasTt) return 'تيك توك (TikTok)';
    if (document.referrer) return document.referrer;
  } catch {
    // ignore
  }
  return 'زيارة مباشرة (Direct)';
}

export function parseVisitorLeadContact(
  rawInput: string
): { contact: string; contactType: 'whatsapp' | 'email' } | null {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return null;

  if (trimmed.includes('@')) {
    const lower = trimmed.toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lower) && lower.length <= 120) {
      return { contact: lower, contactType: 'email' };
    }
    return null;
  }

  let digits = trimmed.replace(/[^\d]/g, '');
  if (!digits) return null;

  // Normalize Egyptian 01XXXXXXXXX -> 201XXXXXXXXX for one-click WhatsApp links
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `2${digits}`;
  } else if (digits.startsWith('00') && digits.length > 10) {
    digits = digits.slice(2);
  }

  if (digits.length >= 8 && digits.length <= 18) {
    return { contact: digits, contactType: 'whatsapp' };
  }
  return null;
}

export async function submitVisitorLead(options: {
  contactInput: string;
  name?: string;
  source?: string;
}): Promise<{ ok: boolean; errorAr?: string; contactType?: 'whatsapp' | 'email' }> {
  const parsed = parseVisitorLeadContact(options.contactInput);
  if (!parsed) {
    return {
      ok: false,
      errorAr: 'يرجى إدخال رقم واتساب صحيح (مثال: 01012345678) أو بريد إلكتروني صحيح.',
    };
  }

  const cleanName = String(options.name || '').trim().slice(0, 80);
  const cleanSource = String(options.source || 'home_gift_banner').trim().slice(0, 60) || 'home_gift_banner';
  const country = String(detectCountryLabel()).slice(0, 80);
  const deviceType = detectDeviceCategory();

  const payload: Record<string, any> = {
    contact: parsed.contact,
    contactType: parsed.contactType,
    source: cleanSource,
    country,
    deviceType,
    createdAt: serverTimestamp(),
  };
  if (cleanName) {
    payload.name = cleanName;
  }

  await addDoc(collection(db, 'visitor_leads'), payload);

  if (typeof window !== 'undefined') {
    try {
      if (window.fbq && window.__mammiesMetaPixelInit) {
        window.fbq('track', 'Lead', { content_name: cleanSource });
      }
      if (window.ttq && window.__mammiesTiktokPixelInit) {
        window.ttq.track('SubmitForm', { content_name: cleanSource });
      }
      if (window.gtag && window.__mammiesGoogleTagInit) {
        window.gtag('event', 'generate_lead', { event_category: cleanSource });
      }
    } catch {
      // ignore pixel event errors
    }
  }

  return { ok: true, contactType: parsed.contactType };
}

export async function logVisitorHit(options?: {
  interestSection?: string;
  audienceGender?: AudienceGender;
  user?: User | null;
}) {
  if (typeof window === 'undefined') return;
  try {
    const ua = String(navigator.userAgent || '').slice(0, 350);
    if (isLikelyBotUserAgent(ua)) return;
    const referrer = String(detectReferrerLabel()).slice(0, 350);
    const country = String(detectCountryLabel()).slice(0, 60);
    const url = String(window.location.href || '').slice(0, 500);
    const deviceType = detectDeviceCategory(ua);
    const gender = options?.audienceGender ?? getSavedAudienceGender();

    let interest = (options?.interestSection || '').trim();
    if (!interest) {
      const params = new URLSearchParams(window.location.search);
      interest = params.get('tab') || (params.get('pair') ? 'radar' : 'home');
    }

    const payload: Record<string, any> = {
      timestamp: serverTimestamp(),
      userAgent: ua || 'Unknown',
      referrer,
      country,
      url,
      deviceType,
      interestSection: interest.slice(0, 60),
      audienceGender: gender,
    };

    const u = options?.user;
    const isPasswordAccount = Boolean(u?.providerData?.some((p) => p.providerId === 'password'));
    if (u && (u.emailVerified || isPasswordAccount) && u.email) {
      payload.visitorUid = u.uid.slice(0, 128);
      payload.visitorName = (u.displayName || u.email.split('@')[0] || 'مستخدم').slice(0, 100);
      payload.visitorEmail = u.email.slice(0, 200);
    }

    await addDoc(collection(db, 'visitors'), payload);
  } catch {
    // Never interrupt UX if analytics write fails
  }
}

export function initRetargetingPixels(
  metaPixelId?: string,
  tiktokPixelId?: string,
  googleTagId?: string
) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const cleanMeta = (metaPixelId || '').trim();
  if (/^\d{8,24}$/.test(cleanMeta) && window.__mammiesMetaPixelInit !== cleanMeta) {
    window.__mammiesMetaPixelInit = cleanMeta;
    try {
      if (!window.fbq) {
        const n: any = function (...args: any[]) {
          if (n.callMethod) {
            n.callMethod.apply(n, args);
          } else {
            n.queue.push(args);
          }
        };
        if (!window._fbq) window._fbq = n;
        n.push = n;
        n.loaded = true;
        n.version = '2.0';
        n.queue = [];
        window.fbq = n;

        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.appendChild(script);
      }
      const fbqFn = window.fbq;
      if (fbqFn) {
        fbqFn('init', cleanMeta);
        fbqFn('track', 'PageView');
      }
    } catch {
      // ignore ad-blocker errors
    }
  }

  const cleanTiktok = (tiktokPixelId || '').trim();
  if (/^[A-Za-z0-9_-]{8,36}$/.test(cleanTiktok) && window.__mammiesTiktokPixelInit !== cleanTiktok) {
    window.__mammiesTiktokPixelInit = cleanTiktok;
    try {
      if (!window.ttq) {
        window.TiktokAnalyticsObject = 'ttq';
        const ttq: any = (window.ttq = []);
        ttq.methods = [
          'page',
          'track',
          'identify',
          'instances',
          'debug',
          'on',
          'off',
          'once',
          'ready',
          'alias',
          'group',
          'enableCookie',
          'disableCookie',
        ];
        ttq.setAndDefer = function (t: any, e: string) {
          t[e] = function (...args: any[]) {
            t.push([e, ...args]);
          };
        };
        for (let i = 0; i < ttq.methods.length; i++) {
          ttq.setAndDefer(ttq, ttq.methods[i]);
        }
        ttq.load = function (id: string) {
          const script = document.createElement('script');
          script.type = 'text/javascript';
          script.async = true;
          script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(id)}&lib=ttq`;
          document.head.appendChild(script);
        };
      }
      window.ttq.load(cleanTiktok);
      window.ttq.page();
    } catch {
      // ignore ad-blocker errors
    }
  }

  const cleanGoogle = (googleTagId || '').trim().toUpperCase();
  if (/^(G|AW|GT)-[A-Z0-9]{4,24}$/.test(cleanGoogle) && window.__mammiesGoogleTagInit !== cleanGoogle) {
    window.__mammiesGoogleTagInit = cleanGoogle;
    try {
      if (!window.dataLayer) {
        window.dataLayer = [];
      }
      if (!window.gtag) {
        window.gtag = function (...args: any[]) {
          window.dataLayer!.push(args);
        };
        window.gtag('js', new Date());
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanGoogle)}`;
        document.head.appendChild(script);
      }
      window.gtag('config', cleanGoogle);
    } catch {
      // ignore ad-blocker errors
    }
  }
}

export type AppAnalyticsEvent =
  | 'app_open'
  | 'first_feature_click'
  | 'sign_in'
  | 'ai_message_sent'
  | 'share_click';

export async function trackAppEvent(
  eventType: AppAnalyticsEvent,
  eventLabel?: string,
  user?: User | null
) {
  if (typeof window === 'undefined') return;
  try {
    const ua = String(navigator.userAgent || '').slice(0, 350);
    if (isLikelyBotUserAgent(ua)) return;
    const referrer = String(detectReferrerLabel()).slice(0, 350);
    const country = String(detectCountryLabel()).slice(0, 60);
    const url = String(window.location.href || '').slice(0, 500);
    const deviceType = detectDeviceCategory(ua);
    const gender = getSavedAudienceGender();

    const payload: Record<string, any> = {
      timestamp: serverTimestamp(),
      userAgent: ua || 'Unknown',
      referrer,
      country,
      url,
      deviceType,
      interestSection: (eventLabel || eventType).slice(0, 60),
      audienceGender: gender,
      eventType,
      eventLabel: (eventLabel || eventType).slice(0, 80),
    };

    const isPasswordAccount = Boolean(user?.providerData?.some((p) => p.providerId === 'password'));
    if (user && (user.emailVerified || isPasswordAccount) && user.email) {
      payload.visitorUid = user.uid.slice(0, 128);
      payload.visitorName = (user.displayName || user.email.split('@')[0] || 'مستخدم').slice(0, 100);
      payload.visitorEmail = user.email.slice(0, 200);
    }

    await addDoc(collection(db, 'visitors'), payload);

    if (window.fbq && window.__mammiesMetaPixelInit) {
      window.fbq('trackCustom', eventType, { label: eventLabel || '' });
    }
    if (window.ttq && window.__mammiesTiktokPixelInit) {
      window.ttq.track(eventType, { content_name: eventLabel || eventType });
    }
    if (window.gtag && window.__mammiesGoogleTagInit) {
      window.gtag('event', eventType, { event_label: eventLabel || eventType });
    }
  } catch {
    // Never interrupt UX if analytics write fails
  }
}

export function trackSectionInterest(section: string) {
  if (typeof window === 'undefined') return;
  try {
    if (window.fbq && window.__mammiesMetaPixelInit) {
      window.fbq('trackCustom', 'ViewSection', { section });
    }
    if (window.ttq && window.__mammiesTiktokPixelInit) {
      window.ttq.track('ViewContent', { content_name: section });
    }
    if (window.gtag && window.__mammiesGoogleTagInit) {
      window.gtag('event', 'screen_view', { screen_name: section });
    }
  } catch {
    // ignore
  }
}
