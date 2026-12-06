import { ArrowRight } from 'lucide-react';
import { ImageWithFallback } from './ImageWithFallback';

interface HeroSectionProps {
  onConfigureClick: () => void;
  onOpenPanelClick: () => void;
}

export function HeroSection({
  onConfigureClick,
  onOpenPanelClick,
}: HeroSectionProps) {
  return (
    <section className="border-b border-white/10 bg-[#0B0D10]">
      <div className="mx-auto max-w-7xl px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-slate-400 mb-4">
              Bare-Metal Ryzen 9 Nodes <span aria-hidden="true">·</span> Ashburn, Frankfurt, Singapore
            </p>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.08] mb-5"
              style={{
                fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                textWrap: 'balance',
              }}
            >
              Twenty ticks per second under heavy mod loads.
            </h1>

            <p className="text-base leading-relaxed text-slate-300 max-w-xl mb-8">
              High-frequency AMD Ryzen 9 7950X and 9950X3D servers paired with DDR5 ECC memory,
              PCIe NVMe RAID-10 storage, one-click Modrinth and CurseForge installers, and
              Anycast Layer 7 Minecraft DDoS filtering.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onConfigureClick}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <span>Configure Server</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenPanelClick}
                className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-[#13171D] px-5 py-3 text-sm font-medium text-slate-200 hover:bg-[#1B212B] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
              >
                Open Control Panel
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[260px] lg:min-h-[380px] overflow-hidden rounded-xl border border-white/10 bg-[#13171D]">
              <ImageWithFallback
                src="/src/assets/images/hero_basalt_datacenter_1796548143559.jpg"
                alt="BasaltHost bare-metal server hall housing high-density Ryzen compute racks"
                fallbackTitle="Bare-Metal Ryzen Compute Hall"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B0D10]/90 via-[#0B0D10]/20 to-transparent"
              />
              <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-200">
                <span className="font-medium">IAD-01 Ashburn Bare-Metal Facility</span>
                <span className="font-mono tabular-nums text-slate-300">
                  2x 10 Gbps Uplinks <span aria-hidden="true">·</span> 12 Tbps Anycast
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column hardware metric strip below the hero split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-white/10 rounded-xl bg-[#13171D] divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          <div className="p-5">
            <p className="text-xs text-slate-400 mb-1">Single-Thread Silicon</p>
            <p className="font-mono text-sm font-semibold text-white tabular-nums">
              Ryzen 9 9950X3D · 5.7 GHz
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-400 mb-1">Memory Bandwidth</p>
            <p className="font-mono text-sm font-semibold text-white tabular-nums">
              DDR5-5600 ECC · 128 MB L3
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-400 mb-1">Protocol Mitigation</p>
            <p className="font-mono text-sm font-semibold text-white tabular-nums">
              L4 + L7 Handshake Filter
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-400 mb-1">Container Isolation</p>
            <p className="font-mono text-sm font-semibold text-white tabular-nums">
              Docker Wings · Java 8/17/21
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
