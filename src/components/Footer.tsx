import { AppView } from './TopBar';

interface FooterProps {
  onNavigateView: (view: AppView, anchorId?: string) => void;
}

export function Footer({ onNavigateView }: FooterProps) {
  return (
    <footer className="border-t border-white/10 bg-[#0B0D10] text-slate-400">
      <div className="mx-auto max-w-7xl px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <p className="font-display text-base font-bold text-white">BasaltHost</p>
          <p className="mt-1 text-xs text-slate-400 max-w-md">
            Independent bare-metal Minecraft server infrastructure. Not an official Minecraft
            product, and not approved by or associated with Mojang or Microsoft.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-xs font-medium">
          <button
            type="button"
            onClick={() => onNavigateView('landing', 'hardware')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Hardware Specs
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('landing', 'configurator')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Server Plans
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('landing', 'modpacks')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Modpack Sizing
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('panel')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Control Panel
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('admin')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Admin
          </button>
        </nav>
      </div>
    </footer>
  );
}
