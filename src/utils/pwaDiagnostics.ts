/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PwaLogEntry {
  timestamp: string;
  type: 'error' | 'unhandledrejection' | 'sw' | 'cache' | 'watchdog' | 'info';
  message: string;
  details?: Record<string, unknown> | string | null;
  url?: string;
  userAgent?: string;
}

export interface PwaEnvironmentStatus {
  isServiceWorkerSupported: boolean;
  isCachesSupported: boolean;
  isOnline: boolean;
  isStandalone: boolean;
  isBypassActive: boolean;
  url: string;
}

export const MAMMIES_PWA_STORAGE_KEY = 'mammies_pwa_logs';

declare global {
  interface Window {
    __MAMMIES_PWA_LOGS__?: PwaLogEntry[];
    __MAMMIES_MOUNTED__?: boolean;
    __MAMMIES_SLOW_NET_TIMER__?: ReturnType<typeof setTimeout> | number;
    __MAMMIES_SLOW_NET_TIMER_2__?: ReturnType<typeof setTimeout> | number;
    __MAMMIES_WATCHDOG_TIMER__?: ReturnType<typeof setTimeout> | number;
    __MAMMIES_CLEAR_CACHE_AND_RELOAD__?: () => Promise<void>;
  }
}

/**
 * Checks if Service Worker bypass query parameter is active in the current URL
 */
export function isBypassSwActive(searchString?: string): boolean {
  if (typeof searchString !== 'string') {
    if (typeof window === 'undefined') return false;
    searchString = window.location.search;
  }
  return /[?&](bypass_sw=1|clean_cache=|safe_mode=1)/.test(searchString);
}

/**
 * Reads all stored PWA diagnostic logs from memory and localStorage
 */
export function getPwaLogs(): PwaLogEntry[] {
  const memoryLogs: PwaLogEntry[] =
    typeof window !== 'undefined' && Array.isArray(window.__MAMMIES_PWA_LOGS__)
      ? window.__MAMMIES_PWA_LOGS__
      : [];

  let storedLogs: PwaLogEntry[] = [];
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(MAMMIES_PWA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          storedLogs = parsed;
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }

  // Deduplicate by timestamp + message
  const combined = [...storedLogs, ...memoryLogs];
  const seen = new Set<string>();
  const unique: PwaLogEntry[] = [];

  for (const item of combined) {
    if (!item || !item.message) continue;
    const key = `${item.timestamp || ''}_${item.type}_${item.message}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  return unique.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}

/**
 * Adds an entry to PWA diagnostic logs
 */
export function addPwaLog(
  type: PwaLogEntry['type'],
  message: string,
  details?: Record<string, unknown> | string | null
): PwaLogEntry {
  const entry: PwaLogEntry = {
    timestamp: new Date().toISOString(),
    type,
    message: String(message),
    details: details || null,
    url: typeof window !== 'undefined' ? window.location.href : '',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  };

  if (typeof window !== 'undefined') {
    if (!window.__MAMMIES_PWA_LOGS__) {
      window.__MAMMIES_PWA_LOGS__ = [];
    }
    window.__MAMMIES_PWA_LOGS__.push(entry);
    if (window.__MAMMIES_PWA_LOGS__.length > 100) {
      window.__MAMMIES_PWA_LOGS__ = window.__MAMMIES_PWA_LOGS__.slice(-100);
    }
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const existing = getPwaLogs();
      existing.push(entry);
      const trimmed = existing.slice(-60);
      localStorage.setItem(MAMMIES_PWA_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage write errors
    }
  }

  return entry;
}

/**
 * Clears all PWA diagnostic logs
 */
export function clearPwaLogs(): void {
  if (typeof window !== 'undefined') {
    window.__MAMMIES_PWA_LOGS__ = [];
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(MAMMIES_PWA_STORAGE_KEY);
    } catch {}
  }
}

/**
 * Inspects the current browser environment for PWA capabilities
 */
export function getPwaEnvironmentStatus(): PwaEnvironmentStatus {
  if (typeof window === 'undefined') {
    return {
      isServiceWorkerSupported: false,
      isCachesSupported: false,
      isOnline: true,
      isStandalone: false,
      isBypassActive: false,
      url: '',
    };
  }

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  return {
    isServiceWorkerSupported: 'serviceWorker' in navigator,
    isCachesSupported: 'caches' in window,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    isStandalone,
    isBypassActive: isBypassSwActive(window.location.search),
    url: window.location.href,
  };
}

/**
 * Formats a comprehensive diagnostic report suitable for copying and debugging
 */
export function formatDiagnosticReport(
  logs: PwaLogEntry[],
  env: PwaEnvironmentStatus
): string {
  const lines: string[] = [
    '=== تقرير تشخيص وأخطاء تطبيق ماميز (Mammies PWA Diagnostic Report) ===',
    `تاريخ التقرير: ${new Date().toLocaleString('ar-EG')}`,
    `الرابط الحالي (URL): ${env.url || 'N/A'}`,
    `حالة الاتصال بالإنترنت: ${env.isOnline ? 'متصل (Online)' : 'غير متصل (Offline)'}`,
    `دعم Service Worker: ${env.isServiceWorkerSupported ? 'مدعوم' : 'غير مدعوم'}`,
    `دعم Cache API: ${env.isCachesSupported ? 'مدعوم' : 'غير مدعوم'}`,
    `وضع التشغيل المستقل (Standalone): ${env.isStandalone ? 'نعم (تطبيق PWA)' : 'لا (متصفح عادي)'}`,
    `وضع تجاوز الكاش (Bypass): ${env.isBypassActive ? 'مفعّل' : 'غير مفعّل'}`,
    '--------------------------------------------------',
    `عدد سجلات الأخطاء والإنذارات: ${logs.length}`,
    '--------------------------------------------------',
  ];

  if (logs.length === 0) {
    lines.push('لا توجد أخطاء مسجلة حالياً. التطبيق يعمل بصورة طبيعية.');
  } else {
    logs.forEach((log, index) => {
      lines.push(`[${index + 1}] [${log.timestamp}] [${log.type.toUpperCase()}]`);
      lines.push(`الرسالة: ${log.message}`);
      if (log.details) {
        lines.push(
          `التفاصيل: ${
            typeof log.details === 'string'
              ? log.details
              : JSON.stringify(log.details, null, 2)
          }`
        );
      }
      lines.push('---');
    });
  }

  lines.push('==================================================');
  return lines.join('\n');
}

/**
 * Clears all Service Workers, Cache Storage, and force reloads the application
 */
export async function clearPwaCacheAndReload(bypassSw = false): Promise<void> {
  addPwaLog('cache', 'User initiated full PWA cache clearance and reload', {
    bypassSw,
  });

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch (err) {
    console.warn('Failed to unregister service workers:', err);
  }

  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cacheKeys = await caches.keys();
      await Promise.all(cacheKeys.map((key) => caches.delete(key)));
    }
  } catch (err) {
    console.warn('Failed to delete caches:', err);
  }

  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  } catch {}

  if (typeof window !== 'undefined') {
    const timestamp = Date.now();
    const url = new URL(window.location.href);
    url.searchParams.delete('clean_cache');
    url.searchParams.set(bypassSw ? 'bypass_sw' : 'clean_cache', String(timestamp));
    window.location.href = url.toString();
  }
}
