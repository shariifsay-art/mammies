import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  Clock,
  MapPin,
  ShieldOff,
  Plus,
  Smartphone,
  Battery,
  Settings2,
} from 'lucide-react';
import { db } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { Language } from '../utils/translations';

interface KidsOverviewTabProps {
  language: Language;
  onOpenRadar: (subTab: 'monitor' | 'geofence' | 'screentime' | 'apps' | 'sos' | 'battery' | 'pair') => void;
}

interface ChildSummary {
  id: string;
  name: string;
  deviceName: string;
  isOnline: boolean;
  battery: number;
  isCharging: boolean;
  usedMinutes: number;
  allowedMinutes: number;
  locationName: string;
  blockedCount: number;
}

export const KidsOverviewTab: React.FC<KidsOverviewTabProps> = ({
  language,
  onOpenRadar,
}) => {
  const { user, openAuthModal } = useFirebase();
  const isAr = language === 'ar';
  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setChildren([]);
      return;
    }
    setLoading(true);
    const q = query(collection(db, 'children'), where('parentUid', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setChildren(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || (isAr ? 'طفلي' : 'Child')),
              deviceName: String(data.deviceName || (isAr ? 'هاتف ذكي' : 'Smartphone')),
              isOnline: Boolean(data.isOnline),
              battery: Math.max(0, Math.min(100, Number(data.battery ?? 0))),
              isCharging: Boolean(data.isCharging),
              usedMinutes: Math.max(0, Number(data.usedMinutes ?? 0)),
              allowedMinutes: Math.max(0, Number(data.allowedMinutes ?? 120)),
              locationName: String(data.locationName || (isAr ? 'بانتظار GPS' : 'Awaiting GPS')),
              blockedCount: Array.isArray(data.blockedApps) ? data.blockedApps.length : 0,
            };
          })
        );
        setLoading(false);
      },
      () => {
        setChildren([]);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user, isAr]);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0) return isAr ? `${h} س ${m} د` : `${h}h ${m}m`;
    return isAr ? `${m} دقيقة` : `${m} min`;
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4">
      {!user ? (
        <div className="mammies-soft-card mammies-frame-orange rounded-3xl p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/15 border border-[#F3CFAF] dark:border-orange-500/30 text-[#E06D10] flex items-center justify-center mx-auto">
            <Smartphone className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-[#181B22] dark:text-white">
            {isAr ? 'سجّل الدخول لعرض بطاقات أبنائك' : 'Sign in to view your children'}
          </h3>
          <p className="text-xs text-[#647082] dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
            {isAr
              ? 'بعد التسجيل وربط هاتف ابنك بالكود ستظهر هنا بطاقة متكاملة لكل ابن (البطارية، وقت الشاشة، الموقع، والتطبيقات المقيدة).'
              : 'Link your child phone to see a live card with battery, screen time, location, and restricted apps.'}
          </p>
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="min-h-[44px] px-6 rounded-2xl orange-luxury-accent text-white text-xs font-black cursor-pointer"
          >
            {isAr ? 'ابدأ الآن — 3 أيام مجاناً' : 'Start 3-Day Free Trial'}
          </button>
        </div>
      ) : loading ? (
        <div className="mammies-soft-card rounded-3xl p-8 text-center text-xs font-bold text-[#647082]">
          {isAr ? 'جارٍ تحميل بيانات الأبناء...' : 'Loading children...'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {children.map((child) => (
            <div key={child.id} className="mammies-soft-card mammies-frame-orange rounded-3xl p-5 space-y-4 transition">
              {/* Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/15 border border-[#F8DEC7] dark:border-orange-500/30 text-[#E06D10] text-lg font-black flex items-center justify-center shrink-0">
                    {child.name[0]}
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-black text-[#181B22] dark:text-white truncate">
                      {child.name}
                    </div>
                    <div className="text-[11px] font-bold text-[#647082] dark:text-neutral-400 flex items-center gap-1.5 flex-wrap">
                      <span className={child.isOnline ? 'text-[#0F766E] dark:text-teal-400' : ''}>
                        {child.isOnline ? (isAr ? 'متصل' : 'Online') : isAr ? 'غير متصل' : 'Offline'}
                      </span>
                      <span>·</span>
                      <span className="truncate">{child.deviceName}</span>
                      {child.battery > 0 && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                            <Battery className="w-3 h-3" />
                            {child.battery}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3 Compact Pastel Metric Boxes matching Mockup 4 Screen 1 */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/10 space-y-1">
                  <Clock className="w-4 h-4 text-[#E06D10] mx-auto" />
                  <div className="text-[10px] font-bold text-[#647082] dark:text-neutral-400">
                    {isAr ? 'وقت الشاشة اليوم' : 'Screen Today'}
                  </div>
                  <div className="text-xs font-black text-[#181B22] dark:text-white tabular-nums">
                    {formatDuration(child.usedMinutes)}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#EBF7F5] dark:bg-teal-500/10 space-y-1">
                  <MapPin className="w-4 h-4 text-[#0F766E] mx-auto" />
                  <div className="text-[10px] font-bold text-[#647082] dark:text-neutral-400">
                    {isAr ? 'الموقع' : 'Location'}
                  </div>
                  <div className="text-xs font-black text-[#181B22] dark:text-white truncate">
                    {child.locationName.includes('GPS مباشر')
                      ? isAr
                        ? 'محدد GPS'
                        : 'GPS Active'
                      : isAr
                      ? 'بانتظار الإذن'
                      : 'Pending'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#EEF2FB] dark:bg-indigo-500/10 space-y-1">
                  <ShieldOff className="w-4 h-4 text-[#4338CA] mx-auto" />
                  <div className="text-[10px] font-bold text-[#647082] dark:text-neutral-400">
                    {isAr ? 'التطبيقات' : 'Apps'}
                  </div>
                  <div className="text-xs font-black text-[#181B22] dark:text-white tabular-nums">
                    {child.blockedCount > 0
                      ? isAr
                        ? `${child.blockedCount} محظورة`
                        : `${child.blockedCount} blocked`
                      : isAr
                      ? 'آمنة'
                      : 'Safe'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenRadar('apps')}
                className="w-full min-h-[42px] rounded-2xl bg-white dark:bg-white/5 border border-[#E8ECF2] dark:border-white/10 hover:border-[#F26E1B]/50 text-[#181B22] dark:text-white text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Settings2 className="w-4 h-4 text-[#F26E1B]" />
                <span>{isAr ? 'تعديل الملف وإدارة التطبيقات' : 'Edit Profile & Controls'}</span>
              </button>
            </div>
          ))}

          {/* Add New Child Card matching Mockup 4 Screen 1 */}
          <button
            type="button"
            onClick={() => onOpenRadar('pair')}
            className="rounded-3xl border-2 border-dashed border-[#D5DCE6] dark:border-white/15 hover:border-[#F26E1B] bg-white/70 dark:bg-[#17191E]/60 p-8 flex flex-col items-center justify-center text-center gap-2.5 transition cursor-pointer min-h-[210px]"
          >
            <span className="w-12 h-12 rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/15 text-[#F26E1B] flex items-center justify-center">
              <Plus className="w-6 h-6" />
            </span>
            <div className="text-sm font-black text-[#181B22] dark:text-white">
              {isAr ? 'إضافة ابن جديد للرادار' : 'Add New Child to Radar'}
            </div>
            <div className="text-xs text-[#647082] dark:text-neutral-400">
              {isAr ? 'اربطي هاتفاً جديداً باستخدام كود الأسرة أو الـ QR' : 'Pair using Family Code or QR'}
            </div>
          </button>
        </div>
      )}
    </div>
  );
};
