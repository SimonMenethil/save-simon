import React from 'react';
import { Map as MapIcon, Shield, User } from 'lucide-react';
import { NavTab } from '../types/game';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const tabs: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'map', label: 'Карта', icon: <MapIcon className="w-5 h-5" /> },
    { id: 'profile', label: 'Профиль', icon: <User className="w-5 h-5" /> },
    { id: 'heroes', label: 'Герои', icon: <Shield className="w-5 h-5" /> },
  ];

  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-0 inset-x-0 z-30 bg-[#fff9f0]/95 border-t border-[#e3cbb3] h-16 px-4 flex items-center justify-center shadow-[0_-4px_20px_rgba(92,59,49,0.08)]"
    >
      <div className="w-full max-w-md grid grid-cols-3 gap-2">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTab(t.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-2xl text-xs font-bold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#fde7c5] text-[#7c3f16] border border-[#e3ac6b] shadow-sm'
                  : 'text-[#876758] hover:text-[#3c241d] hover:bg-[#f6ead9] border border-transparent'
              }`}
            >
              {t.icon}
              <span className="mt-0.5">{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
