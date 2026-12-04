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

export type AppTab = 'radar' | 'clinic' | 'home' | 'kids' | 'baby' | 'store';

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
    { id: 'radar', labelAr: 'الرادار', labelEn: 'Radar', icon: Radar, position: 'start' },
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
            ? 'text-[#EA580C] dark:text-[#FF7900]'
            : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <Icon className="w-5 h-5" strokeWidth={2.25} />
          {tab.id === 'radar' && hasSosAlert && (
            <span className="absolute -top-1 -end-1.5 w-2.5 h-2.5 rounded-full bg-rose-600 ring-2 ring-[#FAF8F5] dark:ring-[#161412]" />
          )}
        </div>
        <span className="text-[11px] font-extrabold tracking-tight whitespace-nowrap leading-none mt-0.5">
          {label}
        </span>
      </button>
    );
  };

  const isHomeActive = activeTab === 'home';

  return (
    <nav
      aria-label={isAr ? 'شريط التنقل السفلي' : 'Bottom App Navigation'}
      className="fixed bottom-0 inset-x-0 z-40 bg-[#FAF8F5]/95 dark:bg-[#161412]/95 backdrop-blur-md border-t border-orange-900/15 dark:border-[#FF7900]/25 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-xl mx-auto px-2 h-16 grid grid-cols-5 items-center">
        {sideTabs.slice(0, 2).map(renderTabButton)}

        {/* Center Anchor: Home Hub with Chic Mammies Brand Emblem */}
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
                : 'border-white dark:border-[#2E2A27] opacity-90 group-hover:opacity-100'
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
                ? 'text-[#EA580C] dark:text-[#FF7900]'
                : 'text-stone-700 dark:text-stone-200'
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
