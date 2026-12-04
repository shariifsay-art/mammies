/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Wifi,
  WifiOff,
  Cpu,
  Layers,
} from 'lucide-react';
import {
  getPwaLogs,
  clearPwaLogs,
  clearPwaCacheAndReload,
  formatDiagnosticReport,
  getPwaEnvironmentStatus,
  PwaLogEntry,
  PwaEnvironmentStatus,
} from '../utils/pwaDiagnostics';

interface PwaDiagnosticModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PwaDiagnosticModal: React.FC<PwaDiagnosticModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [logs, setLogs] = useState<PwaLogEntry[]>([]);
  const [env, setEnv] = useState<PwaEnvironmentStatus | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLogs(getPwaLogs());
      setEnv(getPwaEnvironmentStatus());
      setIsCopied(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!env) return;
    const report = formatDiagnosticReport(logs, env);
    try {
      await navigator.clipboard.writeText(report);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
    } catch {
      // Fallback copy
      const ta = document.createElement('textarea');
      ta.value = report;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
    }
  };

  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);

  const handleCheckForUpdates = async () => {
    setIsCheckingUpdate(true);
    setUpdateStatus('جاري البحث عن تحديثات جديدة والتأكد من أحدث إصدار...');
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const reg of registrations) {
          await reg.update();
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      setUpdateStatus('✨ التطبيق محدث لأحدث إصدار! يتم الآن تطبيق التحديثات فوراً...');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch {
      setUpdateStatus('جاري إعادة تحميل أحدث ملفات التطبيق...');
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  const handleClearCache = async () => {
    setIsCleaning(true);
    await clearPwaCacheAndReload(false);
  };

  const handleSafeMode = async () => {
    setIsCleaning(true);
    await clearPwaCacheAndReload(true);
  };

  const handleClearLogsOnly = () => {
    clearPwaLogs();
    setLogs([]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-diag-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200"
      dir="rtl"
    >
      <div className="relative w-full max-w-xl rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 sm:p-7 shadow-2xl space-y-5 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center font-bold text-lg">
              🛡️
            </div>
            <div>
              <h3
                id="pwa-diag-title"
                className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-100"
              >
                تشخيص PWA وأدوات الكاش والذاكرة
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                فحص أداء Service Worker وتفاصيل التخزين المؤقت وحل مشكلات التعليق
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
            aria-label="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Grid */}
        {env && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 space-y-1">
              <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
                {env.isOnline ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                )}
                <span>الاتصال</span>
              </div>
              <p className="font-bold text-stone-800 dark:text-stone-200">
                {env.isOnline ? 'متصل أونلاين' : 'غير متصل (أوفلاين)'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 space-y-1">
              <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
                <Cpu className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>Service Worker</span>
              </div>
              <p className="font-bold text-stone-800 dark:text-stone-200">
                {env.isServiceWorkerSupported ? 'مدعوم ونشط' : 'غير مدعوم'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 space-y-1">
              <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
                <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>وضع التشغيل</span>
              </div>
              <p className="font-bold text-stone-800 dark:text-stone-200">
                {env.isStandalone ? 'PWA مستقل' : 'متصفح ويب'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 space-y-1">
              <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>عدد السجلات</span>
              </div>
              <p className="font-bold text-stone-800 dark:text-stone-200">
                {logs.length} سجل
              </p>
            </div>
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handleCheckForUpdates}
            disabled={isCheckingUpdate}
            className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
            <span>
              {updateStatus || '🔄 التحقق من وجود تحديثات وتطبيقها فوراً'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleClearCache}
            disabled={isCleaning}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#1E40AF] text-white font-bold text-sm shadow-md hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>
              {isCleaning
                ? 'جاري تنظيف الكاش وإعادة التشغيل...'
                : '🧹 تنظيف الكاش بالكامل وإعادة تشغيل التطبيق'}
            </span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSafeMode}
              className="py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>تشغيل الوضع الآمن (تجاوز كاش PWA)</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="py-2.5 px-3 rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800/70 text-stone-700 dark:text-stone-200 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isCopied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-600 font-bold">تم نسخ التقرير!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-stone-500" />
                  <span>نسخ تقرير الأخطاء والتشخيص</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Logs Preview List */}
        <div className="space-y-2 border-t border-stone-200 dark:border-stone-800 pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-stone-800 dark:text-stone-200">
              سجلات الأخطاء والإنذارات ({logs.length})
            </span>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={handleClearLogsOnly}
                className="text-stone-400 hover:text-rose-500 transition cursor-pointer"
              >
                مسح السجلات فقط
              </button>
            )}
          </div>

          <div className="max-h-48 overflow-y-auto rounded-2xl bg-stone-900 text-stone-300 p-3 text-[11px] font-mono space-y-2.5 direction-ltr text-left">
            {logs.length === 0 ? (
              <p className="text-stone-500 text-center py-4">
                No errors recorded. Application lifecycle is clean.
              </p>
            ) : (
              logs.map((log, idx) => (
                <div
                  key={`${log.timestamp}-${idx}`}
                  className="border-b border-stone-800 pb-2 last:border-0 last:pb-0"
                >
                  <div className="flex items-center justify-between text-[10px] text-stone-400 mb-0.5">
                    <span
                      className={`font-bold px-1.5 py-0.5 rounded ${
                        log.type === 'error'
                          ? 'bg-rose-950 text-rose-300'
                          : log.type === 'watchdog'
                          ? 'bg-amber-950 text-amber-300'
                          : log.type === 'sw'
                          ? 'bg-sky-950 text-sky-300'
                          : 'bg-stone-800 text-stone-400'
                      }`}
                    >
                      {log.type.toUpperCase()}
                    </span>
                    <span>{log.timestamp ? log.timestamp.split('T')[1]?.slice(0, 8) : ''}</span>
                  </div>
                  <p className="text-stone-200 break-words">{log.message}</p>
                  {log.details && (
                    <pre className="text-[10px] text-stone-400 mt-1 whitespace-pre-wrap">
                      {typeof log.details === 'string'
                        ? log.details
                        : JSON.stringify(log.details)}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
