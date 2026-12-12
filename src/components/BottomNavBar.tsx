import React from 'react';
import {
  Radar,
  Stethoscope,
  Home,
  Baby,
  BookOpen,
} from 'lucide-react';
import { Language } from '../utils/translations';
import appIconMark from '../assets/images/mammies_icon_mark.jpg';

export type AppTab = 'radar' | 'clinic' | 'home' | 'kids' | 'baby' | 'store' | 'agenda';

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

  const sideTabs: Array<{
    id: AppTab;
    labelAr: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    position: 'start' | 'end';
  }> = [
    { id: 'radar', labelAr: 'رادار الأسرة', labelEn: 'Family Radar', icon: Radar, position: 'start' },
    { id: 'clinic', labelAr: 'الطبيبة', labelEn: 'Doctor', icon: Stethoscope, position: 'start' },
    { id: 'kids', labelAr: 'الأطفال', labelEn: 'Kids', icon: BookOpen, position: 'end' },
    { id: 'baby', labelAr: 'الرضيع', labelEn: 'Baby', icon: Baby, position: 'end' },
  ];

  const renderTabButton = (tab: (typeof sideTabs)[number]) => {
    const Icon = tab.icon;
    const isActive = activeTab === tab.id;
    const label = isAr ? tab.labelAr : tab.labelEn;

    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => onSelectTab(tab.id)}
        aria-label={label}
        aria-current={isActive ? 'page' : undefined}
        className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 cursor-pointer select-none px-1 ${
          isActive
            ? 'text-[#FF7900]'
            : 'text-neutral-600 dark:text-neutral-300 hover:text-[#111114] dark:hover:text-white'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2.15} />
          {tab.id === 'radar' && hasSosAlert && (
            <span className="absolute -top-1 -end-1.5 w-2.5 h-2.5 rounded-full bg-rose-600 ring-2 ring-white dark:ring-[#111114]" />
          )}
        </div>
        <span className="text-[10px] sm:text-[11px] font-extrabold tracking-tight whitespace-nowrap leading-none mt-0.5">
          {label}
        </span>
      </button>
    );
  };

  const isHomeActive = activeTab === 'home';

  return (
    <nav
      aria-label={isAr ? 'شريط التنقل السفلي' : 'Bottom App Navigation'}
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#111114]/95 backdrop-blur-md border-t border-neutral-200 dark:border-white/10 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-xl mx-auto px-2 h-16 grid grid-cols-5 items-center">
        {sideTabs.slice(0, 2).map(renderTabButton)}

        {/* Center Anchor: Home Hub with Mammies Brand Emblem */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-label={isAr ? 'الرئيسية' : 'Home'}
          aria-current={isHomeActive ? 'page' : undefined}
          className="relative flex flex-col items-center justify-center cursor-pointer select-none group min-h-[48px]"
        >
          <span
            className={`-mt-4 w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center transition-transform duration-150 shadow-md border-2 ${
              isHomeActive
                ? 'border-[#FF7900] scale-105 shadow-[#FF7900]/35'
                : 'border-white dark:border-[#27272A] opacity-90 group-hover:opacity-100'
            }`}
          >
            <img
              src={appIconMark}
              alt=""
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <span className="sr-only">
              <Home className="w-5 h-5" />
            </span>
          </span>
          <span
            className={`text-[11px] font-black tracking-tight whitespace-nowrap leading-none mt-1 ${
              isHomeActive
                ? 'text-[#FF7900]'
                : 'text-neutral-700 dark:text-neutral-200'
            }`}
          >
            {isAr ? 'الرئيسية' : 'Home'}
          </span>
        </button>

        {sideTabs.slice(2, 4).map(renderTabButton)}
      </div>
    </nav>
  );
};
