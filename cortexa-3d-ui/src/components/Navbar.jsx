import React from 'react';

const NAV_BUTTONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'graphs', label: 'Graphs & Voice' },
  { id: 'tutor', label: 'Live 3D Tutor' }
];

/**
 * Sticky multi-page navigation bar styled cleanly per active page, keeping every page light,
 * legible, and immediately switchable via prominent header buttons.
 */
export default function Navbar({ activePage, activeTopic, onNavigatePage, onLaunchTutor }) {
  const isMint = activePage === 'capabilities';
  const isGraphs = activePage === 'graphs';
  const isTutor = activePage === 'tutor';

  const headerShellClass = isMint
    ? 'border-b border-teal-200/90 bg-emerald-50/95 text-slate-900 shadow-sm backdrop-blur-xl'
    : isGraphs
      ? 'border-b border-indigo-200/90 bg-indigo-50/95 text-slate-900 shadow-sm backdrop-blur-xl'
      : isTutor
        ? 'border-b border-sky-200/90 bg-white/95 text-slate-900 shadow-sm backdrop-blur-xl'
        : 'border-b border-amber-200/80 bg-[#fffcf7]/95 text-slate-900 shadow-sm backdrop-blur-xl';

  const badgeClass = isMint
    ? 'border-teal-300 bg-white text-teal-900'
    : isGraphs || isTutor
      ? 'border-indigo-300 bg-indigo-50/80 text-indigo-900'
      : 'border-violet-300/80 bg-white text-violet-900';

  const pillClass = (isActive) => {
    if (isMint) {
      return isActive
        ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
        : 'border-teal-300/80 bg-white text-teal-900 hover:border-teal-500 hover:bg-teal-50';
    }
    if (isGraphs || isTutor) {
      return isActive
        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
        : 'border-indigo-200 bg-white text-indigo-900 hover:border-indigo-400 hover:bg-indigo-50';
    }
    return isActive
      ? 'border-violet-600 bg-violet-600 text-white shadow-sm'
      : 'border-violet-200 bg-white text-slate-800 hover:border-violet-400 hover:bg-violet-50';
  };

  return (
    <header className={`sticky top-0 z-50 w-full transition-colors duration-300 ${headerShellClass}`}>
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <button
          type="button"
          onClick={() => onNavigatePage('overview')}
          className="flex cursor-pointer items-center gap-2.5 rounded-lg py-1"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 font-mono text-xs font-black text-white shadow-md shadow-indigo-500/30">
            CX
          </span>
          <span
            className={`font-display text-base font-black tracking-[0.18em] sm:text-lg ${
              isMint
                ? 'bg-gradient-to-r from-slate-900 via-teal-700 to-sky-700 bg-clip-text text-transparent'
                : isGraphs || isTutor
                  ? 'bg-gradient-to-r from-indigo-950 via-indigo-700 to-cyan-700 bg-clip-text text-transparent'
                  : 'bg-gradient-to-r from-slate-900 via-violet-800 to-amber-700 bg-clip-text text-transparent'
            }`}
          >
            CORTEXA
          </span>
          {activeTopic && (
            <span
              className={`hidden rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider lg:inline-block ${badgeClass}`}
            >
              {activeTopic.name} · {activeTopic.complexity}
            </span>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {NAV_BUTTONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigatePage(item.id)}
              aria-current={activePage === item.id ? 'page' : undefined}
              className={`min-h-[36px] cursor-pointer rounded-full border px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition sm:px-3.5 ${pillClass(
                activePage === item.id
              )}`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => onLaunchTutor()}
            className="btn-gradient-primary min-h-[38px] cursor-pointer rounded-full px-4 py-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] transition"
          >
            Launch Tutor
          </button>
        </div>
      </nav>
    </header>
  );
}
