import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { SessionUser } from './AuthGatePanel';

export type AppView = 'landing' | 'panel' | 'admin' | 'auth';

interface TopBarProps {
  activeView: AppView;
  currentUser: SessionUser | null;
  onNavigateView: (view: AppView, anchorId?: string) => void;
}

export function TopBar({ activeView, currentUser, onNavigateView }: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (view: AppView, anchorId?: string) => {
    setMobileMenuOpen(false);
    onNavigateView(view, anchorId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0D10]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('landing')}
          className="font-display text-lg font-bold tracking-tight text-white hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500 rounded-sm"
        >
          BasaltHost
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('landing', 'hardware')}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeView === 'landing' ? 'text-slate-300' : 'text-slate-400'
            }`}
          >
            Hardware
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('landing', 'configurator')}
            className="text-slate-300 hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Plans
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('landing', 'modpacks')}
            className="text-slate-300 hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Modpacks
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('panel')}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeView === 'panel' ? 'text-emerald-400 underline' : 'text-slate-300'
            }`}
          >
            Control Panel
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeView === 'admin' ? 'text-emerald-400 underline' : 'text-slate-300'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('auth')}
            className="hidden md:inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 max-w-[160px] truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            {currentUser ? (currentUser.role === 'admin' ? 'Admin Account' : currentUser.name) : 'Sign In'}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/5 min-h-[44px] min-w-[44px]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0F1318] px-6 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLinkClick('landing', 'hardware')}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-200 hover:text-white"
          >
            Hardware
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('landing', 'configurator')}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-200 hover:text-white"
          >
            Plans
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('landing', 'modpacks')}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-200 hover:text-white"
          >
            Modpacks
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('panel')}
            className="block w-full text-left py-2.5 text-sm font-medium text-emerald-400 hover:text-emerald-300"
          >
            Control Panel
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-200 hover:text-white"
          >
            Admin
          </button>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleLinkClick('auth')}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              {currentUser ? (currentUser.role === 'admin' ? 'Admin Account' : currentUser.name) : 'Sign In / Register'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
