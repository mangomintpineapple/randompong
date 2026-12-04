import React from 'react';
import { Settings2, Shuffle } from 'lucide-react';

export type AppTab = 'grouping' | 'ladder' | 'timer';

interface HeaderProps {
  activeTab: AppTab;
  hasStudents: boolean;
  onSelectTab: (tab: AppTab) => void;
  onOpenSettings: () => void;
  onShuffleAll: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  hasStudents,
  onSelectTab,
  onOpenSettings,
  onShuffleAll,
}) => {
  const navItems: { id: AppTab; label: string }[] = [
    { id: 'grouping', label: '모둠 편성' },
    { id: 'ladder', label: '사다리타기' },
    { id: 'timer', label: '타이머·시계' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand wordmark + concise feature tagline */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('grouping');
          }}
          className="inline-flex items-baseline gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-md px-1"
        >
          <span className="font-display text-xl font-bold tracking-tight text-slate-900">
            랜덤퐁
          </span>
          <span className="hidden lg:inline text-xs font-medium text-slate-400">
            모둠 편성 · 사다리 · 모래시계 정밀시계
          </span>
        </a>

        {/* Zone 2: Clean single-line nav links */}
        <nav
          aria-label="주요 기능"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-md px-1 ${
                  isActive
                    ? 'text-slate-900 font-semibold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-1 right-1 -bottom-[13px] h-0.5 bg-slate-900 rounded-full"
                  />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 py-2 text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-md px-1"
          >
            <Settings2 className="w-4 h-4" />
            <span>그룹 설정</span>
          </button>
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="그룹 설정 열기"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Settings2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeTab !== 'grouping') {
                onSelectTab('grouping');
              } else {
                onShuffleAll();
              }
            }}
            disabled={activeTab === 'grouping' && !hasStudents}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <Shuffle className="w-4 h-4" />
            <span>
              {activeTab === 'grouping' ? '무작위 팀 배정' : '모둠 편성하기'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
