// src/components/shell/TabNav.tsx
type Tab = 'karte' | 'ranking';

interface TabNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export function TabNav({ activeTab, onTabChange }: TabNavProps) {
  return (
    <nav
      role="navigation"
      aria-label="Hauptnavigation"
      className="fixed top-0 left-0 right-0 z-50 glass-nav flex items-center gap-1 px-4 h-12"
    >
      <div role="tablist" className="flex items-center gap-1">
        {(['karte', 'ranking'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => onTabChange(tab)}
            className={[
              'px-4 py-2 text-base font-semibold rounded-t-lg transition-colors duration-150',
              activeTab === tab
                ? 'text-white border-b-2 border-[#38D9A9]'
                : 'text-white/50 hover:text-white/80',
            ].join(' ')}
          >
            {tab === 'karte' ? 'Karte' : 'Ranking'}
          </button>
        ))}
      </div>
    </nav>
  );
}
