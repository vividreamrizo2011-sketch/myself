import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  MODPACK_PRESETS,
  ModpackPreset,
  SERVER_SOFTWARE,
  SoftwareId,
} from '../lib/hostingData';
import { ImageWithFallback } from './ImageWithFallback';

interface HardwareAndSoftwareSectionProps {
  onApplyModpackPreset: (preset: ModpackPreset) => void;
}

export function HardwareAndSoftwareSection({
  onApplyModpackPreset,
}: HardwareAndSoftwareSectionProps) {
  const [activeTab, setActiveTab] = useState<'modpacks' | 'software'>('modpacks');

  return (
    <>
      {/* Section 2: Hardware & Network Architecture */}
      <section id="hardware" className="border-b border-white/10 bg-[#0B0D10] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-emerald-400 mb-2">
              02. Infrastructure & Mitigation
            </p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-white">
              Built for single-thread tick stability, not oversold vCPUs.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Marquee Capability 01 with 4:3 Hardware Blade Photo */}
            <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#13171D] overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 p-6 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-slate-400 mb-2">
                    01. Single-Thread Silicon <span aria-hidden="true">·</span> DDR5 ECC
                  </p>
                  <h3 className="font-display text-xl font-semibold text-white mb-3">
                    High-IPC Ryzen 9 7950X & 9950X3D compute blades
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-300">
                    Minecraft ticks entities, redstone, and chunk updates on a primary server
                    thread. Stacked 128 MB 3D V-Cache and 5600 MHz DDR5 memory cut Java G1GC
                    garbage-collection pauses when exploring newly generated terrain.
                  </p>
                </div>
                <p className="mt-5 font-mono text-xs text-slate-400 tabular-nums">
                  NVMe Gen4 / Gen5 RAID-10 <span aria-hidden="true">·</span> 0% CPU Steal Policy
                </p>
              </div>
              <div className="md:col-span-6 min-h-[220px] bg-[#0B0D10]">
                <ImageWithFallback
                  src="/src/assets/images/hardware_ryzen_blade_1796548143080.jpg"
                  alt="1U bare-metal server blade with copper vapor-chamber cooling, DDR5 ECC memory, and NVMe storage"
                  fallbackTitle="Ryzen 9 1U Compute Blade"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Capability 02: Anycast L4/L7 DDoS Mitigation */}
            <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#13171D] p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-slate-400 mb-2">
                  02. Anycast Scrubbing <span aria-hidden="true">·</span> Protocol Inspection
                </p>
                <h3 className="font-display text-xl font-semibold text-white mb-3">
                  Layer 4 & Layer 7 Minecraft DDoS filtering
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  Volumetric UDP floods and malicious Layer 7 handshake bot joins are dropped at
                  edge scrubbing centers before reaching your container. Origin node IPs remain
                  masked behind Anycast GRE tunnels with zero noticeable ping penalty.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs font-mono text-slate-300 tabular-nums">
                <span>Path.net + Magic Transit</span>
                <span>Up to 15 Tbps</span>
              </div>
            </div>

            {/* Capability 03: Docker Container Isolation */}
            <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#13171D] p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-slate-400 mb-2">
                  03. Pterodactyl Wings <span aria-hidden="true">·</span> Docker cgroups
                </p>
                <h3 className="font-display text-xl font-semibold text-white mb-3">
                  Isolated containers with automatic Java runtime switching
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  Every server runs inside an isolated Docker container with pinned memory and I/O
                  limits. Switch seamlessly between Java 8 (Forge 1.12.2), Java 17 (1.20.1), and
                  Java 21 (1.21.4) alongside sub-user SFTP permissions and scheduled tasks.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs font-mono text-slate-300">
                <span>Full SFTP + MariaDB</span>
                <span>Zero Noisy Neighbors</span>
              </div>
            </div>

            {/* Capability 04: Modrinth & CurseForge Manifests */}
            <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#13171D] overflow-hidden grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 min-h-[220px] bg-[#0B0D10] order-2 md:order-1">
                <ImageWithFallback
                  src="/src/assets/images/voxel_world_biome_1796548143406.jpg"
                  alt="Isometric voxel biome diorama showing basalt cliffs, mossy terraces, and lantern bridges"
                  fallbackTitle="Modpack World Pre-Generation"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="md:col-span-6 p-6 flex flex-col justify-between order-1 md:order-2">
                <div>
                  <p className="text-xs text-slate-400 mb-2">
                    04. Modpack Automation <span aria-hidden="true">·</span> Off-Site Snapshots
                  </p>
                  <h3 className="font-display text-xl font-semibold text-white mb-3">
                    Verified Modrinth & CurseForge manifest unpacking
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-300">
                    Broken modpack installers leave nested archives that boot into plain Vanilla.
                    Our panel unpacks official server manifests directly into your root directory,
                    stages loader jars, and runs scheduled off-site NVMe world backups.
                  </p>
                </div>
                <p className="mt-5 font-mono text-xs text-slate-400">
                  ATM10 <span aria-hidden="true">·</span> Better MC <span aria-hidden="true">·</span>{' '}
                  Cobblemon <span aria-hidden="true">·</span> RLCraft
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Modpack Sizing & Server Software Matrix */}
      <section id="modpacks" className="border-b border-white/10 bg-[#0E1116] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-medium text-emerald-400 mb-2">
                03. Sizing & Compatibility Guide
              </p>
              <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-white">
                Match your RAM and server jar before launch.
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Modpack and software views"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#13171D] p-1 self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'modpacks'}
                onClick={() => setActiveTab('modpacks')}
                className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'modpacks'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                Modpack RAM Sizing
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'software'}
                onClick={() => setActiveTab('software')}
                className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'software'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                Server Software Matrix
              </button>
            </div>
          </div>

          {activeTab === 'modpacks' ? (
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#13171D]">
              <div className="divide-y divide-white/10">
                {MODPACK_PRESETS.map((pack) => (
                  <div
                    key={pack.id}
                    className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                        <span>{pack.source}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{SERVER_SOFTWARE[pack.loader].name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{pack.mcVersion}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {pack.modCount > 0 ? `${pack.modCount} mods` : 'Plugin SMP'}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        {pack.name}
                      </h3>
                      <p className="text-sm text-slate-300 mt-1">{pack.summary}</p>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-6 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-slate-400">Minimum / Recommended</p>
                        <p className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                          {pack.minRamGb} GB / {pack.recommendedRamGb} GB RAM
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onApplyModpackPreset(pack)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1B212B] px-4 py-2.5 text-xs font-semibold text-white hover:border-emerald-500 hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Load into Configurator</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#13171D]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                    <th className="py-3.5 px-5">Server Jar</th>
                    <th className="py-3.5 px-5">Version</th>
                    <th className="py-3.5 px-5">Ecosystem</th>
                    <th className="py-3.5 px-5 text-right">Min RAM</th>
                    <th className="py-3.5 px-5">Architecture & Compatibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-sm">
                  {(Object.keys(SERVER_SOFTWARE) as SoftwareId[]).map((swId) => {
                    const sw = SERVER_SOFTWARE[swId];
                    return (
                      <tr key={sw.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-5 font-display font-semibold text-white whitespace-nowrap">
                          {sw.name}
                        </td>
                        <td className="py-4 px-5 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                          {sw.mcVersion}
                        </td>
                        <td className="py-4 px-5 text-xs text-emerald-400 capitalize whitespace-nowrap">
                          {sw.ecosystem}
                        </td>
                        <td className="py-4 px-5 font-mono text-xs text-slate-200 tabular-nums text-right whitespace-nowrap">
                          {sw.minRamGb} GB
                        </td>
                        <td className="py-4 px-5 text-xs text-slate-300 max-w-md">
                          {sw.summary} <span className="text-slate-400">{sw.note}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
