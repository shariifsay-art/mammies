export type DevicePlatform = 'ios' | 'android' | 'desktop' | 'unknown';

export interface DeviceInfo {
  platform: DevicePlatform;
  isIOS: boolean;
  isAndroid: boolean;
  isMobile: boolean;
  isStandalone: boolean;
  browserName: string;
}

export interface StepInstruction {
  step: number;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  iconName: 'share' | 'plus' | 'download' | 'menu' | 'check';
}

/**
 * Detects device platform and standalone display mode from userAgent & media matchers.
 */
export function detectDevice(userAgentString?: string, isStandaloneArg?: boolean): DeviceInfo {
  const ua = (userAgentString || (typeof navigator !== 'undefined' ? navigator.userAgent : '')).toLowerCase();

  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isAndroid = /android/.test(ua);
  const isMobile = isIOS || isAndroid || /mobile|blackberry|iemobile|kindle|silk|opera mini/.test(ua);

  let platform: DevicePlatform = 'desktop';
  if (isIOS) platform = 'ios';
  else if (isAndroid) platform = 'android';
  else platform = 'desktop';

  let browserName = 'Browser';
  if (/crios|chrome/.test(ua) && !/edg/.test(ua)) browserName = 'Chrome';
  else if (/safari/.test(ua) && !/chrome|crios/.test(ua)) browserName = 'Safari';
  else if (/edg/.test(ua)) browserName = 'Edge';
  else if (/firefox|fxios/.test(ua)) browserName = 'Firefox';
  else if (/samsungbrowser/.test(ua)) browserName = 'Samsung Internet';

  let isStandalone = false;
  if (typeof isStandaloneArg === 'boolean') {
    isStandalone = isStandaloneArg;
  } else if (typeof window !== 'undefined') {
    const isMediaStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const isNavStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    isStandalone = isMediaStandalone || isNavStandalone;
  }

  return {
    platform,
    isIOS,
    isAndroid,
    isMobile,
    isStandalone,
    browserName,
  };
}

/**
 * Returns customized installation instructions depending on device platform.
 */
export function getInstallSteps(platform: DevicePlatform): StepInstruction[] {
  if (platform === 'ios') {
    return [
      {
        step: 1,
        titleAr: 'اضغط على زر المشاركة (Share)',
        titleEn: 'Tap the Share Button',
        descAr: 'في شريط سفلي بمتصفح سفاري (Safari)، اضغط على أيقونة المربع بسهم لأعلى.',
        descEn: 'In Safari toolbar at the bottom of the screen, tap the square with an arrow.',
        iconName: 'share',
      },
      {
        step: 2,
        titleAr: 'اختر "إضافة إلى الشاشة الرئيسية"',
        titleEn: 'Select "Add to Home Screen"',
        descAr: 'مرر للأسفل في قائمة الخيارات وانقر على خيار "إضافة إلى الصفحة الرئيسية" (Add to Home Screen).',
        descEn: 'Scroll down the share sheet and tap "Add to Home Screen".',
        iconName: 'plus',
      },
      {
        step: 3,
        titleAr: 'تأكيد التثبيت وفتح التطبيق',
        titleEn: 'Confirm and Open App',
        descAr: 'اضغط "إضافة" (Add) في الزاوية العلوية، وستظهر أيقونة التطبيق على شاشة هاتفك فوراً ويمكنك فتحه كتطبيق أصلي!',
        descEn: 'Tap "Add" in the top corner. The app icon will appear on your home screen and open in standalone mode!',
        iconName: 'check',
      },
    ];
  }

  if (platform === 'android') {
    return [
      {
        step: 1,
        titleAr: 'انقر على زر "تنزيل وتثبيت التطبيق"',
        titleEn: 'Tap "Install App" button',
        descAr: 'اضغط الزر الرئيسي المخصص لتنزيل التطبيق في هذه الصفحة لتفعيل التثبيت المباشر.',
        descEn: 'Click the primary Install App button to prompt direct system installation.',
        iconName: 'download',
      },
      {
        step: 2,
        titleAr: 'تأكيد التثبيت من نافذة المتصفح',
        titleEn: 'Confirm in Browser Prompt',
        descAr: 'ستظهر نافذة نظام أندرويد تطلب "تثبيت التطبيق" (Install App)، اضغط على "تثبيت" (Install).',
        descEn: 'A browser dialog will appear asking to Install. Tap "Install" to proceed.',
        iconName: 'plus',
      },
      {
        step: 3,
        titleAr: 'فتح التطبيق بدون متجر',
        titleEn: 'Open Installed App',
        descAr: 'ستجد التطبيق مثبتاً في قائمة تطبيقاتك وشاشتك الرئيسية، ويعمل حتى بدون اتصال بالإنترنت!',
        descEn: 'The app is now added to your home launcher and app drawer, functioning fully offline!',
        iconName: 'check',
      },
    ];
  }

  // Desktop
  return [
    {
      step: 1,
      titleAr: 'تثبيت التطبيق على جهاز الكمبيوتر',
      titleEn: 'Install on Desktop / Laptop',
      descAr: 'اضغط زر "تنزيل التطبيق" أو أيقونة التثبيت في شريط العنوان (Address Bar) بمتصفح Chrome أو Edge.',
      descEn: 'Click the Install App button or the install icon in your browser address bar.',
      iconName: 'download',
    },
    {
      step: 2,
      titleAr: 'أو افتحه على موبايلك عبر كود QR',
      titleEn: 'Or scan QR Code on Mobile',
      descAr: 'امسح كود الـ QR الموضح بكاميرا هاتفك لتفتح رابط التثبيت مباشرة وتنزله على الهاتف.',
      descEn: 'Scan the displayed QR code with your phone camera to open and install directly on mobile.',
      iconName: 'plus',
    },
    {
      step: 3,
      titleAr: 'تشغيل كنافذة مستقلة بدون شريط المتصفح',
      titleEn: 'Standalone App Window',
      descAr: 'يعمل التطبيق كنافذة حقيقية منفصلة مثل تطبيقات سطح المكتب السريعة.',
      descEn: 'Runs in a dedicated distraction-free window just like a native desktop app.',
      iconName: 'check',
    },
  ];
}

/**
 * Validates manifest parameters according to PWA guidelines
 */
export function validateManifestSummary(manifest: {
  short_name?: string;
  start_url?: string;
  display?: string;
  icons?: Array<{ sizes: string; purpose?: string }>;
}) {
  const issues: string[] = [];

  if (!manifest.short_name || manifest.short_name.length > 12) {
    issues.push('short_name should be <= 12 characters to avoid home screen truncation');
  }

  if (manifest.display !== 'standalone' && manifest.display !== 'fullscreen') {
    issues.push('display should be standalone or fullscreen');
  }

  const has192 = manifest.icons?.some((i) => i.sizes === '192x192');
  const has512 = manifest.icons?.some((i) => i.sizes === '512x512');
  if (!has192 || !has512) {
    issues.push('Manifest must contain at least 192x192 and 512x512 icons');
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
}

/**
 * Generates an easy-to-read pairing code for linking Mom's phone to Child's phone
 */
export function generatePairingCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = 'MOM-';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Validates a pairing code format (e.g. MOM-XXXX or 6 alphanumeric characters)
 */
export function verifyPairingCode(code: string): boolean {
  if (!code) return false;
  const clean = code.trim().toUpperCase();
  return /^MOM-[A-Z0-9]{4}$/.test(clean) || /^[A-Z0-9]{6}$/.test(clean);
}

export type SafeZoneType = 'home' | 'school' | 'club' | 'unknown_area';

/**
 * Determines whether a child is currently in a designated safe zone based on distance
 */
export function calculateSafeZoneStatus(distanceFromHomeMeters: number): {
  zone: SafeZoneType;
  labelAr: string;
  isSafe: boolean;
} {
  if (distanceFromHomeMeters <= 60) {
    return { zone: 'home', labelAr: 'داخل منطقة المنزل الآمنة 🏠', isSafe: true };
  }
  if (distanceFromHomeMeters <= 350) {
    return { zone: 'school', labelAr: 'في محيط المدرسة / الحضانة 🏫', isSafe: true };
  }
  if (distanceFromHomeMeters <= 700) {
    return { zone: 'club', labelAr: 'في منطقة النادي / الحديقة ⚽', isSafe: true };
  }
  return { zone: 'unknown_area', labelAr: 'خارج النطاق المعتاد ⚠️', isSafe: false };
}

/**
 * Calculates remaining screen time and locked status for the child
 */
export function calculateScreenTime(allowedMinutes: number, usedMinutes: number): {
  remainingMinutes: number;
  percentUsed: number;
  isLocked: boolean;
} {
  const remaining = Math.max(0, allowedMinutes - usedMinutes);
  const percent = Math.min(100, Math.round((usedMinutes / Math.max(1, allowedMinutes)) * 100));
  return {
    remainingMinutes: remaining,
    percentUsed: percent,
    isLocked: remaining <= 0,
  };
}

/**
 * Normalizes an Android APK URL so a GitHub Release tag page URL
 * (e.g. https://github.com/user/repo/releases/tag/latest-apk) resolves
 * directly to the 1-tap downloadable APK asset.
 */
export function normalizeApkDownloadUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl || '').trim();
  if (!/^https:\/\/.+/i.test(trimmed)) return '';
  const ghTagMatch = trimmed.match(
    /^https:\/\/github\.com\/([^/\s]+)\/([^/\s]+)\/releases\/tag\/([^/?#\s]+)\/?$/i
  );
  if (ghTagMatch) {
    const [, owner, repo, tag] = ghTagMatch;
    return `https://github.com/${owner}/${repo}/releases/download/${tag}/mammies-unified-v1.1.apk`;
  }
  return trimmed;
}


