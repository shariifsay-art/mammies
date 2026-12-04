export type ParentalCommandType =
  | 'LOCK_SCREEN'
  | 'UNLOCK_SCREEN'
  | 'SET_TIME_LIMIT'
  | 'RING_ALARM'
  | 'BLOCK_APPS'
  | 'REQUEST_LOCATION';

export type DevicePlatform = 'web' | 'android' | 'ios';

export interface CommandSpec {
  type: ParentalCommandType;
  labelAr: string;
  labelEn: string;
  androidAction: string;
  requiresDeviceAdmin: boolean;
}

export const PARENTAL_COMMANDS_CATALOG: Record<ParentalCommandType, CommandSpec> = {
  LOCK_SCREEN: {
    type: 'LOCK_SCREEN',
    labelAr: 'قفل شاشة هاتف الطفل عن بُعد',
    labelEn: 'Lock Child Screen Remotely',
    androidAction: 'DEVICE_ADMIN_LOCK_NOW',
    requiresDeviceAdmin: true,
  },
  UNLOCK_SCREEN: {
    type: 'UNLOCK_SCREEN',
    labelAr: 'إلغاء قفل شاشة هاتف الطفل',
    labelEn: 'Unlock Child Screen',
    androidAction: 'DEVICE_ADMIN_UNLOCK',
    requiresDeviceAdmin: true,
  },
  SET_TIME_LIMIT: {
    type: 'SET_TIME_LIMIT',
    labelAr: 'تحديث الحد اليومي لاستخدام الشاشة',
    labelEn: 'Update Daily Screen Time Limit',
    androidAction: 'SCREEN_TIME_POLICY_UPDATE',
    requiresDeviceAdmin: false,
  },
  RING_ALARM: {
    type: 'RING_ALARM',
    labelAr: 'إطلاق رنين التنبيه بأعلى صوت',
    labelEn: 'Ring High-Volume Safety Alarm',
    androidAction: 'AUDIO_ALARM_RING',
    requiresDeviceAdmin: false,
  },
  BLOCK_APPS: {
    type: 'BLOCK_APPS',
    labelAr: 'تحديث قائمة التطبيقات المحظورة',
    labelEn: 'Update Blocked Apps Policy',
    androidAction: 'ACCESSIBILITY_APP_BLOCKLIST_UPDATE',
    requiresDeviceAdmin: false,
  },
  REQUEST_LOCATION: {
    type: 'REQUEST_LOCATION',
    labelAr: 'طلب تحديث الموقع والبطارية الآن',
    labelEn: 'Request Live GPS & Battery Ping',
    androidAction: 'FOREGROUND_GPS_PING',
    requiresDeviceAdmin: false,
  },
};

export interface MonitoredAppOption {
  id: string;
  nameAr: string;
  nameEn: string;
  androidPackage: string;
}

export const DEFAULT_MONITORED_APPS: MonitoredAppOption[] = [
  { id: 'youtube', nameAr: 'يوتيوب', nameEn: 'YouTube', androidPackage: 'com.google.android.youtube' },
  { id: 'tiktok', nameAr: 'تيك توك', nameEn: 'TikTok', androidPackage: 'com.zhiliaoapp.musically' },
  { id: 'roblox', nameAr: 'ألعاب روبلوكس', nameEn: 'Roblox', androidPackage: 'com.roblox.client' },
  { id: 'instagram', nameAr: 'إنستجرام', nameEn: 'Instagram', androidPackage: 'com.instagram.android' },
  { id: 'browser', nameAr: 'المتصفح', nameEn: 'Chrome Browser', androidPackage: 'com.android.chrome' },
];

export function isValidCommandType(value: unknown): value is ParentalCommandType {
  return typeof value === 'string' && value in PARENTAL_COMMANDS_CATALOG;
}

export function isValidPlatform(value: unknown): value is DevicePlatform {
  return value === 'web' || value === 'android' || value === 'ios';
}

export function sanitizeBlockedApps(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const unique = new Set<string>();
  for (const item of list) {
    if (typeof item === 'string') {
      const cleaned = item.trim().slice(0, 64);
      if (cleaned && /^[a-zA-Z0-9_.\-]+$/.test(cleaned)) {
        unique.add(cleaned);
      }
    }
    if (unique.size >= 30) break;
  }
  return Array.from(unique);
}

export function isRealFcmRegistrationToken(token: unknown): token is string {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (trimmed.length < 20 || trimmed.length > 512) return false;
  if (trimmed.startsWith('web-realtime-')) return false;
  return true;
}

export interface FcmDataMessageInput {
  fcmToken: string;
  commandId: string;
  childId: string;
  parentUid: string;
  commandType: ParentalCommandType;
  targetValue: string;
}

export function buildFcmDataMessage(input: FcmDataMessageInput) {
  const spec = PARENTAL_COMMANDS_CATALOG[input.commandType];
  return {
    message: {
      token: input.fcmToken,
      data: {
        type: 'MAMMIES_PARENTAL_COMMAND',
        commandId: input.commandId,
        childId: input.childId,
        parentUid: input.parentUid,
        commandType: input.commandType,
        androidAction: spec.androidAction,
        targetValue: String(input.targetValue || '').slice(0, 240),
        sentAt: new Date().toISOString(),
      },
      android: {
        priority: 'HIGH',
        ttl: '300s',
      },
      webpush: {
        headers: {
          Urgency: 'high',
          TTL: '300',
        },
        notification: {
          title: 'تطبيق ماميز · أمر حماية أسري',
          body: spec.labelAr,
          icon: '/pwa-192x192.png',
        },
      },
    },
  };
}
