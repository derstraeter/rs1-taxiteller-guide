// src/components/shell/TabNav.tsx
type Tab = 'karte' | 'ranking';

interface TabNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onAddRestaurant: () => void;
}

export function TabNav({ activeTab, onTabChange, onAddRestaurant }: TabNavProps) {
  return (
    <nav
      role="navigation"
      aria-label="Hauptnavigation"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 px-2 py-1.5 bg-white/10 backdrop-blur-md border border-white/20 shadow-lg rounded-2xl"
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
              'px-5 py-2 text-sm font-semibold rounded-xl transition-all duration-150',
              activeTab === tab
                ? 'bg-white/20 text-white shadow-sm'
                : 'text-white/50 hover:text-white/80 hover:bg-white/10',
            ].join(' ')}
          >
            {tab === 'karte' ? 'Karte' : 'Ranking'}
          </button>
        ))}
      </div>
      <div className="w-px h-5 bg-white/20 mx-1" />
      <button
        type="button"
        aria-label="Restaurant manuell hinzufügen"
        onClick={onAddRestaurant}
        className="px-5 py-2 text-sm font-semibold rounded-xl transition-all duration-150 bg-white/10 text-white/70 border border-white/20 hover:bg-white/20 hover:text-white active:scale-95"
      >
        <span className="hidden sm:inline">+ Hinzufügen</span>
        <span className="sm:hidden">+</span>
      </button>
    </nav>
  );
}
