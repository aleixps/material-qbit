import React from 'react';
import { Layers, Search, Settings, Tag } from 'lucide-react';
import { useQbit } from '../context/QbitContext';
import type { ActivePage } from '../types/qbit';

const ITEMS: Array<{ id: ActivePage; label: string; icon: React.ReactNode }> = [
  { id: 'torrents', label: 'Torrents', icon: <Layers className="w-4 h-4" /> },
  { id: 'search', label: 'Search', icon: <Search className="w-4 h-4" /> },
  { id: 'categories', label: 'Labels', icon: <Tag className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

export const MobileBottomNav: React.FC = () => {
  const { activePage, setActivePage } = useQbit();

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 h-15 bg-surface-container/95 backdrop-blur-md border-t border-outline-variant grid grid-cols-4 px-2">
      {ITEMS.map((item) => {
        const active = activePage === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActivePage(item.id)}
            className="flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <span
              className={`h-7 w-14 rounded-full flex items-center justify-center transition-colors ${
                active
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant'
              }`}
            >
              {item.icon}
            </span>
            <span
              className={`text-[10px] ${
                active ? 'text-on-surface font-semibold' : 'text-on-surface-variant font-medium'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
