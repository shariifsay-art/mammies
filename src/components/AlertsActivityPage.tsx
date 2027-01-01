import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  Bell,
  AlertTriangle,
  MapPin,
  Clock,
  Battery,
  ShieldOff,
  ShieldCheck,
  QrCode,
} from 'lucide-react';
import { db } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { Language } from '../utils/translations';

interface AlertsActivityPageProps {
  language: Language;
  onOpenRadar: (subTab?: 'monitor' | 'geofence' | 'screentime' | 'pair') => void;
}

type AlertFilter = 'all' | 'sos' | 'location' | 'screentime';

interface DerivedAlert {
  id: string;
  category: 'sos' | 'location' | 'screentime';
  title: string;
  body: string;
  timeLabel: string;
  tone: 'rose' | 'teal' | 'amber' | 'indigo';
  icon: 'sos' | 'map' | 'battery' | 'clock' | 'blocked';
}

export const AlertsActivityPage: React.FC<AlertsActivityPageProps> = ({
  language,
  onOpenRadar,
}) => {
  const { user, openAuthModal } = useFirebase();
  const isAr = language === 'ar';
  const [filter, setFilter] = useState<AlertFilter>('all');
  const [alerts, setAlerts] = useState<DerivedAlert[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setAlerts([]);
      return;
    }
    setLoading(true);
    const q = query(collection(db, 'children'), where('parentUid', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: DerivedAlert[] = [];
        snap.docs.forEach((docSnap) => {
          const d = docSnap.data();
          const name = String(d.name || (isAr ? 'الطفل' : 'Child'));
          const timeLabel = String(d.lastUpdatedLabel || (isAr ? 'اليوم' : 'Today'));
          const battery = Number(d.battery ?? 0);
          const isCharging = Boolean(d.isCharging);
          const used = Number(d.usedMinutes ?? 0);
          const allowed = Number(d.allowedMinutes ?? 120);
          const blockedCount = Array.isArray(d.blockedApps) ? d.blockedApps.length : 0;

          if (d.sosActive) {
            next.push({
              id: `${docSnap.id}-sos`,
              category: 'sos',
              title: isAr ? `نداء طوارئ SOS (${name})` : `SOS Emergency (${name})`,
              body: String(d.locationName || (isAr ? 'تم إرسال استغاثة فورية من هاتف الطفل.' : 'Urgent alert triggered from child phone.')),
              timeLabel: String(d.sosTime || timeLabel),
              tone: 'rose',
              icon: 'sos',
            });
          }

          if (allowed > 0 && used >= allowed) {
            next.push({
              id: `${docSnap.id}-time`,
              category: 'screentime',
              title: isAr ? `تجاوز وقت الشاشة (${name})` : `Screen Time Reached (${name})`,
              body: isAr
                ? `وصل الاستخدام اليومي إلى ${used} من ${allowed} دقيقة.`
                : `Daily usage reached ${used} of ${allowed} minutes.`,
              timeLabel,
              tone: 'amber',
              icon: 'clock',
            });
          }

          if (battery > 0 && battery < 25 && !isCharging) {
            next.push({
              id: `${docSnap.id}-bat`,
              category: 'location',
              title: isAr ? `انخفاض بطارية (${name})` : `Low Battery (${name})`,
              body: isAr
                ? `بطارية هاتف ${name} وصلت إلى ${battery}%.`
                : `${name}'s battery is down to ${battery}%.`,
              timeLabel,
              tone: 'rose',
              icon: 'battery',
            });
          }

          if (typeof d.locationName === 'string' && d.locationName.includes('GPS مباشر')) {
            next.push({
              id: `${docSnap.id}-loc`,
              category: 'location',
              title: isAr ? `تحديث موقع (${name})` : `Location Update (${name})`,
              body: d.locationName,
              timeLabel,
              tone: 'teal',
              icon: 'map',
            });
          }

          if (blockedCount > 0 && d.appLockActive) {
            next.push({
              id: `${docSnap.id}-apps`,
              category: 'screentime',
              title: isAr ? `سياسة تقييد التطبيقات (${name})` : `App Restriction Active (${name})`,
              body: isAr
                ? `تم تفعيل الحظر على ${blockedCount} تطبيقات/ألعاب.`
                : `Restrictions active on ${blockedCount} apps/games.`,
              timeLabel,
              tone: 'indigo',
              icon: 'blocked',
            });
          }
        });
        setAlerts(next);
        setLoading(false);
      },
      () => {
        setAlerts([]);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user, isAr]);

  const counts = {
    all: alerts.length,
    sos: alerts.filter((a) => a.category === 'sos').length,
    location: alerts.filter((a) => a.category === 'location').length,
    screentime: alerts.filter((a) => a.category === 'screentime').length,
  };

  const filtered = filter === 'all' ? alerts : alerts.filter((a) => a.category === filter);

  const renderIcon = (alert: DerivedAlert) => {
    const toneClass =
      alert.tone === 'rose'
        ? 'bg-[#FDF0F2] dark:bg-rose-500/15 text-[#BE123C] dark:text-rose-300'
        : alert.tone === 'teal'
        ? 'bg-[#EBF7F5] dark:bg-teal-500/15 text-[#0F766E] dark:text-teal-300'
        : alert.tone === 'indigo'
        ? 'bg-[#EEF2FB] dark:bg-indigo-500/15 text-[#4338CA] dark:text-indigo-300'
        : 'bg-[#FFF5EB] dark:bg-orange-500/15 text-[#E06D10] dark:text-orange-300';

    const Icon =
      alert.icon === 'sos'
        ? AlertTriangle
        : alert.icon === 'map'
        ? MapPin
        : alert.icon === 'battery'
        ? Battery
        : alert.icon === 'blocked'
        ? ShieldOff
        : Clock;

    return (
      <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${toneClass}`}>
        <Icon className="w-5 h-5" strokeWidth={2.05} />
      </span>
    );
  };

  return (
    <section className="py-5 sm:py-7 px-3 sm:px-6 lg:px-8 max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#181B22] dark:text-white tracking-tight">
            {isAr ? 'التنبيهات والنشاط' : 'Alerts & Activity'}
          </h1>
          <p className="text-xs text-[#647082] dark:text-neutral-400 mt-0.5">
            {isAr
              ? 'ملخص لحظي لتنبيهات الطوارئ والموقع ووقت الشاشة لهواتف أطفالكِ'
              : 'Live summary of SOS, location, battery & screen time events'}
          </p>
        </div>
        <span className="w-10 h-10 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/15 text-[#E06D10] flex items-center justify-center shrink-0">
          <Bell className="w-5 h-5" strokeWidth={2.05} />
        </span>
      </div>

      {/* Filter Chips matching Mockup 4 Screen 4 */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all' as const, label: isAr ? `الكل (${counts.all})` : `All (${counts.all})` },
          { id: 'sos' as const, label: isAr ? `طوارئ SOS (${counts.sos})` : `SOS (${counts.sos})` },
          { id: 'location' as const, label: isAr ? `الموقع (${counts.location})` : `Location (${counts.location})` },
          { id: 'screentime' as const, label: isAr ? `وقت الشاشة (${counts.screentime})` : `Screen (${counts.screentime})` },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id)}
            className={`min-h-[38px] px-4 rounded-full text-xs font-black transition cursor-pointer border ${
              filter === chip.id
                ? 'orange-luxury-accent border-transparent text-white'
                : 'bg-white dark:bg-[#17191E] border-[#E8ECF2] dark:border-white/10 text-[#525B6B] dark:text-neutral-300 hover:border-[#F26E1B]/45'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Alert List or Serene Empty State */}
      {!user ? (
        <div className="mammies-soft-card rounded-3xl p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/15 text-[#E06D10] flex items-center justify-center mx-auto">
            <Bell className="w-7 h-7" />
          </div>
          <h2 className="text-base font-black text-[#181B22] dark:text-white">
            {isAr ? 'سجّلي الدخول لعرض تنبيهات أسرتكِ' : 'Sign in to view your family alerts'}
          </h2>
          <p className="text-xs text-[#647082] dark:text-neutral-400 max-w-sm mx-auto leading-relaxed">
            {isAr
              ? 'ستظهر هنا تنبيهات الطوارئ والموقع والبطارية ووقت الشاشة فور ربط هاتف طفلكِ.'
              : 'SOS, location, low battery and screen time alerts appear here once a child device is linked.'}
          </p>
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="min-h-[44px] px-6 rounded-2xl orange-luxury-accent text-white text-xs font-black cursor-pointer"
          >
            {isAr ? 'تسجيل الدخول الآن' : 'Sign In'}
          </button>
        </div>
      ) : loading ? (
        <div className="mammies-soft-card rounded-3xl p-8 text-center text-xs font-bold text-[#647082]">
          {isAr ? 'جارٍ تحديث سجل التنبيهات...' : 'Loading alerts...'}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mammies-soft-card rounded-3xl p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#EBF7F5] dark:bg-teal-500/15 text-[#0F766E] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-base font-black text-[#181B22] dark:text-white">
            {isAr ? 'كل شيء هادئ ومطمئن الآن' : 'Everything looks calm right now'}
          </h2>
          <p className="text-xs text-[#647082] dark:text-neutral-400 max-w-sm mx-auto leading-relaxed">
            {isAr
              ? 'لا توجد تنبيهات نشطة في هذا القسم. يمكنكِ ربط هاتف جديد أو متابعة حالة الأجهزة من رادار الأسرة.'
              : 'No active alerts in this category. Link a child phone or check live status in Family Radar.'}
          </p>
          <button
            type="button"
            onClick={() => onOpenRadar('pair')}
            className="min-h-[44px] px-5 rounded-2xl bg-white dark:bg-white/10 border border-[#E8ECF2] dark:border-white/15 hover:border-[#F26E1B]/50 text-[#181B22] dark:text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#F26E1B]" />
            <span>{isAr ? 'إدارة وربط الأجهزة' : 'Manage Devices'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((alert) => (
            <button
              key={alert.id}
              type="button"
              onClick={() =>
                onOpenRadar(alert.category === 'screentime' ? 'screentime' : 'monitor')
              }
              className="w-full mammies-soft-card rounded-2xl p-4 flex items-start gap-3.5 text-start hover:border-[#F26E1B]/45 transition cursor-pointer"
            >
              {renderIcon(alert)}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-sm font-black text-[#181B22] dark:text-white leading-snug">
                  {alert.title}
                </div>
                <p className="text-xs text-[#525B6B] dark:text-neutral-300 leading-relaxed">
                  {alert.body}
                </p>
                <div className="text-[11px] font-bold text-[#8A94A6] dark:text-neutral-500">
                  {alert.timeLabel}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
