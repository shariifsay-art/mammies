import React from 'react';
import {
  Radar,
  Home,
  Baby,
  Users,
  Heart,
  User,
} from 'lucide-react';
import { Language } from '../utils/translations';

export type AppTab =
  | 'radar'
  | 'clinic'
  | 'home'
  | 'kids'
  | 'baby'
  | 'store'
  | 'agenda'
  | 'account'
  | 'alerts'
  | 'moms';

interface BottomNavBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  language: Language;
  hasSosAlert?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onSelectTab,
  language,
  hasSosAlert = false,
}) => {
  const isAr = language === 'ar';

  const tabs: Array<{
    id: AppTab;
    labelAr: string;
    shortLabelAr: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { id: 'home', labelAr: 'الرئيسية', shortLabelAr: 'الرئيسية', labelEn: 'Home', icon: Home },
    { id: 'radar', labelAr: 'رادار الأسرة', shortLabelAr: 'الرادار', labelEn: 'Radar', icon: Radar },
    { id: 'kids', labelAr: 'الأبناء', shortLabelAr: 'الأبناء', labelEn: 'Sons', icon: Users },
    { id: 'baby', labelAr: 'الرضيع', shortLabelAr: 'الرضيع', labelEn: 'Baby', icon: Baby },
    { id: 'moms', labelAr: 'الأم', shortLabelAr: 'الأم', labelEn: 'Mom', icon: Heart },
    { id: 'account', labelAr: 'الحساب', shortLabelAr: 'الحساب', labelEn: 'Account', icon: User },
  ];

  const resolvedActive =
    activeTab === 'alerts' || activeTab === 'store' || activeTab === 'clinic'
      ? 'account'
      : activeTab === 'agenda'
      ? 'kids'
      : activeTab;

  return (
    <nav
      aria-label={isAr ? 'شريط التنقل السفلي' : 'Bottom App Navigation'}
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#17191E]/95 backdrop-blur-md border-t border-[#E8ECF2] dark:border-white/10 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-16px_rgba(24,27,34,0.12)]"
    >
      <div className="max-w-2xl mx-auto px-1 h-16 grid grid-cols-6 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = resolvedActive === tab.id;
          const label = isAr ? tab.labelAr : tab.labelEn;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 cursor-pointer select-none px-0.5 ${
                isActive
                  ? 'text-[#F26E1B]'
                  : 'text-[#647082] dark:text-neutral-400 hover:text-[#181B22] dark:hover:text-white'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.35 : 1.9} />
                {tab.id === 'radar' && hasSosAlert && (
                  <span className="absolute -top-1 -end-1.5 w-2.5 h-2.5 rounded-full bg-[#BE123C] ring-2 ring-white dark:ring-[#17191E]" />
                )}
              </div>
              <span
                className={`text-[10px] sm:text-[11px] tracking-tight whitespace-nowrap leading-tight mt-0.5 ${
                  isActive ? 'font-bold' : 'font-semibold'
                }`}
              >
                {isAr ? (
                  <>
                    <span className="sm:hidden">{tab.shortLabelAr}</span>
                    <span className="hidden sm:inline">{tab.labelAr}</span>
                  </>
                ) : (
                  tab.labelEn
                )}
              </span>
              <span
                className={`w-1.5 h-1.5 rounded-full mt-0.5 transition-opacity duration-150 ${
                  isActive ? 'bg-[#F26E1B] opacity-100' : 'opacity-0'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
};

