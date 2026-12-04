import React, { useMemo, useRef, useState } from 'react';
import {
  Terminal,
  Send,
  Copy,
  Check,
  Sparkles,
  AlertTriangle,
  Trash2,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { getPwaEnvironmentStatus, getPwaLogs } from '../utils/pwaDiagnostics';

interface DevMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

interface ProjectDevAssistantProps {
  appUrl: string;
  usersCount: number;
  visitorsCount: number;
  activeSosCount: number;
}

const STARTER_PROMPTS = [
  'فحص سبب عدم ظهور التحديثات الجديدة في نسخة الموبايل PWA',
  'اشرح لي أسهل خطوات استضافة تطبيق mamiz مجاناً من الموبايل',
  'صياغة طلب تعديل جديد للرادار أو الصفحة الرئيسية لنسخه ولصقه',
  'كيف أرفع عدد المشتركين وأربط إعلانات Meta وTikTok في التطبيق؟',
];

export const ProjectDevAssistant: React.FC<ProjectDevAssistantProps> = ({
  appUrl,
  usersCount,
  visitorsCount,
  activeSosCount,
}) => {
  const { user, appConfig } = useFirebase();
  const [messages, setMessages] = useState<DevMessage[]>([
    {
      id: 'welcome-dev',
      role: 'model',
      text:
        'أهلاً بك في مساعد تطوير وصيانة مشروع mamiz 🛠️\n\n' +
        'أنا مخصص حصرياً لسياق تطبيق mamiz (الأكواد، إعدادات Firebase، الـ PWA والكاش، الاستضافة المجانية، وحل الأعطال).\n\n' +
        'ملاحظة مهمة: أنا أقرأ حالة التطبيق الحالية وأجهز لك الحلول أو مواصفات التعديل بدقة، وعندما تريد تنفيذ تعديل فعلي في ملفات الكود اضغط زر «نسخ ملخص التعديل» أسفل الرد وأرسله في محادثة التطوير الرئيسية.',
      timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const liveSnapshot = useMemo(() => {
    const env = getPwaEnvironmentStatus();
    const logs = getPwaLogs();
    const lastError = [...logs]
      .reverse()
      .find((entry) => entry.type === 'error' || entry.type === 'unhandledrejection');

    return {
      currentUrl: env.url || appUrl,
      isStandalonePwa: env.isStandalone,
      isOnline: env.isOnline,
      pwaLogsCount: logs.length,
      recentPwaError: lastError ? lastError.message : '',
      usersCount,
      visitorsCount,
      activeSosCount,
      maintenanceMode: Boolean(appConfig.maintenanceMode),
      proMonthlyPriceEgp: appConfig.proMonthlyPriceEgp,
      supportWhatsapp: appConfig.customerServiceWhatsapp || '01100460241',
      metaPixelConfigured: Boolean(appConfig.metaPixelId),
      tiktokPixelConfigured: Boolean(appConfig.tiktokPixelId),
    };
  }, [appUrl, appConfig, usersCount, visitorsCount, activeSosCount]);

  const scrollToBottom = () => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 60);
  };

  const handleSend = async (customText?: string) => {
    const trimmed = (customText ?? input).trim();
    if (!trimmed || isSending) return;

    setErrorMsg(null);
    const userMsg: DevMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!customText) setInput('');
    setIsSending(true);
    scrollToBottom();

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-owner-passcode': 'mammies2026',
      };
      if (user) {
        try {
          const token = await user.getIdToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        } catch {
          // Owner passcode header covers unlocked dashboard sessions
        }
      }

      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome-dev')
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/dev-assistant', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload.slice(0, -1),
          appContext: liveSnapshot,
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setErrorMsg(data.error || 'تعذر الحصول على رد من مساعد تطوير mamiz. حاول مجدداً.');
        setIsSending(false);
        return;
      }

      const modelMsg: DevMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, modelMsg]);
      scrollToBottom();
    } catch {
      setErrorMsg('حدث خطأ في الاتصال بالسيرفر. تأكد من الإنترنت وحاول مرة أخرى.');
    } finally {
      setIsSending(false);
    }
  };

  const handleCopyForDevChat = async (msg: DevMessage) => {
    const previousUserMsg =
      [...messages]
        .reverse()
        .find((m) => m.role === 'user' && Number(m.id.split('-')[1] || 0) <= Number(msg.id.split('-')[1] || Date.now()))
        ?.text || '';

    const formatted = [
      '=== طلب تعديل / صيانة لمشروع mamiz ===',
      previousUserMsg ? `طلب المالك: ${previousUserMsg}` : '',
      `الرد والمواصفات المقترحة:\n${msg.text}`,
      '--- بيانات البيئة الحية ---',
      `الرابط: ${liveSnapshot.currentUrl}`,
      `وضع PWA: ${liveSnapshot.isStandalonePwa ? 'مثبت (Standalone)' : 'متصفح'} | سجلات PWA: ${liveSnapshot.pwaLogsCount}`,
      `المشتركون: ${liveSnapshot.usersCount} | الزوار: ${liveSnapshot.visitorsCount} | واتساب الدعم: ${liveSnapshot.supportWhatsapp}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 2500);
    } catch {
      setErrorMsg('تعذر النسخ التلقائي — يمكنك تحديد النص ونسخه يدوياً.');
    }
  };

  const handleResetChat = () => {
    setErrorMsg(null);
    setMessages((prev) => prev.slice(0, 1));
  };

  return (
    <div className="rounded-3xl bg-gradient-to-b from-[#0F296D] via-[#1E3A8A] to-[#172554] border border-blue-400/45 text-white shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-blue-300/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-2xl bg-blue-500/30 border border-blue-300/40 flex items-center justify-center shrink-0">
            <Terminal className="w-5 h-5 text-sky-200" strokeWidth={2.35} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-white">
                صندوق محادثة تطوير وصيانة مشروع mamiz
              </h3>
              <span className="text-[11px] font-bold text-sky-200">
                • مخصص لسياق التطبيق فقط
              </span>
            </div>
            <p className="text-xs text-blue-100/90 mt-1 leading-relaxed">
              لحل الأعطال البرمجية، مراجعة الاستضافة والتحديثات، وتجهيز طلبات التعديل ونسخها لمحادثة التنفيذ.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetChat}
          className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-blue-300/25 text-xs font-bold text-blue-50 flex items-center gap-1.5 cursor-pointer transition self-start sm:self-center shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>محادثة جديدة</span>
        </button>
      </div>

      {/* Live App Context Bar */}
      <div className="px-4 py-2.5 bg-black/25 border-b border-blue-300/15 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-bold text-sky-100">
        <span className="flex items-center gap-1">
          <Wrench className="w-3.5 h-3.5 text-sky-300" />
          <span>الحالة: {liveSnapshot.isOnline ? 'متصل' : 'أوفلاين'}</span>
        </span>
        <span>الوضع: {liveSnapshot.isStandalonePwa ? 'PWA مثبت' : 'متصفح'}</span>
        <span>سجلات PWA: {liveSnapshot.pwaLogsCount}</span>
        <span>واتساب الدعم: {liveSnapshot.supportWhatsapp}</span>
        <span>
          Pixels: {liveSnapshot.metaPixelConfigured || liveSnapshot.tiktokPixelConfigured ? 'مفعّل' : 'غير مضاف'}
        </span>
      </div>

      {/* Quick Starter Chips */}
      <div className="px-4 pt-3 pb-2 flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isSending}
            onClick={() => handleSend(prompt)}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-blue-300/25 text-[11px] font-bold text-sky-50 text-right cursor-pointer transition disabled:opacity-50"
          >
            <Sparkles className="w-3 h-3 inline me-1 text-sky-300" />
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Messages Feed */}
      <div
        ref={scrollRef}
        className="px-4 py-3 space-y-3 max-h-[360px] overflow-y-auto bg-slate-950/35"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-start' : 'items-end'}`}
          >
            <div
              className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[#2563EB] text-white border border-blue-300/40'
                  : 'bg-slate-900/90 text-slate-100 border border-blue-400/30'
              }`}
            >
              <div>{msg.text}</div>

              <div className="mt-2 pt-1.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] text-blue-200/80">
                <span>{msg.timestamp}</span>
                {msg.role === 'model' && msg.id !== 'welcome-dev' && (
                  <button
                    type="button"
                    onClick={() => handleCopyForDevChat(msg)}
                    className="px-2.5 py-1 rounded-lg bg-blue-600/80 hover:bg-blue-500 text-white font-bold flex items-center gap-1 cursor-pointer transition"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-300" />
                        <span>تم النسخ للصق في محادثة التطوير</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>نسخ ملخص التعديل لمحادثة التطوير</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {isSending && (
          <div className="flex justify-end">
            <div className="px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-blue-400/30 text-xs text-sky-200 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>جارٍ تحليل سياق مشروع mamiz وصياغة الرد...</span>
            </div>
          </div>
        )}
      </div>

      {/* Explicit Error Banner (Zero Fake Fallback) */}
      {errorMsg && (
        <div className="mx-4 mt-2 p-2.5 rounded-xl bg-rose-950/70 border border-rose-400/40 text-rose-100 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 sm:p-4 bg-black/25 border-t border-blue-300/20 flex items-end gap-2"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          rows={2}
          placeholder="اكتب مشكلة في تطبيق mamiz، أو التعديل الذي تريده، أو سؤالاً عن الاستضافة..."
          className="flex-1 p-2.5 rounded-xl bg-slate-950/80 border border-blue-400/35 text-white placeholder-blue-200/55 text-xs sm:text-sm resize-none focus:outline-none focus:border-sky-300"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition shrink-0 shadow-sm"
        >
          <Send className="w-4 h-4" />
          <span>إرسال</span>
        </button>
      </form>
    </div>
  );
};
