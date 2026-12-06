import { useState, FormEvent } from 'react';
import { AlertTriangle, Check, HardDrive, Shield, Cpu } from 'lucide-react';
import {
  BillingCycle,
  CPU_TIERS,
  CpuTierId,
  DATACENTER_REGIONS,
  MODPACK_PRESETS,
  ModpackId,
  PromoCoupon,
  RAM_OPTIONS_GB,
  SERVER_SOFTWARE,
  SoftwareId,
} from '../lib/hostingData';
import {
  calculateServerPricing,
  DeploymentInput,
  ServerConfig,
  ValidationResult,
  validateCouponCode,
  validateDeploymentForm,
} from '../lib/hostingLogic';

interface ServerConfiguratorProps {
  config: ServerConfig;
  coupons: Record<string, PromoCoupon>;
  onChangeConfig: (next: ServerConfig) => void;
  onDeployServer: (config: ServerConfig, input: DeploymentInput) => string;
  onOpenControlPanel: (serverId: string) => void;
}

export function ServerConfigurator({
  config,
  coupons,
  onChangeConfig,
  onDeployServer,
  onOpenControlPanel,
}: ServerConfiguratorProps) {
  const [serverName, setServerName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [couponDraft, setCouponDraft] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [deployedServerInfo, setDeployedServerInfo] = useState<{
    id: string;
    name: string;
    address: string;
  } | null>(null);

  const pricing = calculateServerPricing(config, coupons);
  const activeRegion =
    DATACENTER_REGIONS.find((r) => r.id === config.regionId) ?? DATACENTER_REGIONS[0];
  const activeSoftware = SERVER_SOFTWARE[config.software];
  const activeModpack = MODPACK_PRESETS.find((m) => m.id === config.modpack);

  const liveRamCheck = validateDeploymentForm(config, {
    serverName: serverName || 'Preview',
    subdomain: subdomain || 'preview-node',
    ownerEmail: ownerEmail || 'ops@example.com',
  });

  const handleSelectModpack = (modpackId: ModpackId) => {
    setDeployedServerInfo(null);
    if (modpackId === 'custom') {
      onChangeConfig({ ...config, modpack: 'custom' });
      return;
    }
    const preset = MODPACK_PRESETS.find((m) => m.id === modpackId);
    if (!preset) return;
    onChangeConfig({
      ...config,
      modpack: preset.id,
      software: preset.loader,
    });
  };

  const handleSelectSoftware = (softwareId: SoftwareId) => {
    setDeployedServerInfo(null);
    const matchingModpack =
      activeModpack && activeModpack.loader === softwareId ? config.modpack : 'custom';
    onChangeConfig({
      ...config,
      software: softwareId,
      modpack: matchingModpack,
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const input: DeploymentInput = {
      serverName,
      subdomain,
      ownerEmail,
    };
    const result = validateDeploymentForm(config, input);
    setValidation(result);
    if (!result.valid) return;

    const newServerId = onDeployServer(config, input);
    const cleanSub = subdomain.trim().toLowerCase();
    const portSuffix = config.dedicatedIp ? '' : ':25565';
    setDeployedServerInfo({
      id: newServerId,
      name: serverName.trim(),
      address: `play.${cleanSub}.basalthost.net${portSuffix}`,
    });
    setValidation(null);
  };

  const handleApplyCoupon = () => {
    const result = validateCouponCode(couponDraft, coupons);
    if (!result.valid || !result.coupon) {
      setCouponError(result.error ?? 'Invalid coupon code.');
      return;
    }
    setCouponError(null);
    setDeployedServerInfo(null);
    onChangeConfig({ ...config, couponCode: result.coupon.code });
  };

  const handleRemoveCoupon = () => {
    setCouponError(null);
    setCouponDraft('');
    setDeployedServerInfo(null);
    onChangeConfig({ ...config, couponCode: undefined });
  };

  return (
    <section id="configurator" className="border-b border-white/10 bg-[#0E1116] py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-emerald-400 mb-2">
              01. Server Configurator
            </p>
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-white">
              Allocate compute, memory, and location.
            </h2>
          </div>

          {/* Billing Cycle Segmented Control */}
          <div
            role="group"
            aria-label="Billing cycle"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#13171D] p-1 self-start"
          >
            {(
              [
                { id: 'monthly', label: 'Monthly' },
                { id: 'quarterly', label: 'Quarterly (-10%)' },
                { id: 'annual', label: 'Annual (-20%)' },
              ] as { id: BillingCycle; label: string }[]
            ).map((cycle) => {
              const active = config.billingCycle === cycle.id;
              return (
                <button
                  key={cycle.id}
                  type="button"
                  onClick={() => {
                    setDeployedServerInfo(null);
                    onChangeConfig({ ...config, billingCycle: cycle.id });
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cycle.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Hardware & Software Selection */}
          <div className="lg:col-span-8 space-y-8">
            {/* Step 1: Processor Tier */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">
                1. Compute Node Architecture
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(Object.keys(CPU_TIERS) as CpuTierId[]).map((tierId) => {
                  const tier = CPU_TIERS[tierId];
                  const selected = config.cpuTier === tierId;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        setDeployedServerInfo(null);
                        onChangeConfig({ ...config, cpuTier: tier.id });
                      }}
                      className={`text-left rounded-xl border p-5 transition-colors ${
                        selected
                          ? 'border-emerald-500 bg-[#161D22]'
                          : 'border-white/10 bg-[#13171D] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-4 mb-1.5">
                        <span className="font-display text-base font-semibold text-white">
                          {tier.name}
                        </span>
                        <span className="font-mono text-sm font-semibold text-emerald-400 tabular-nums whitespace-nowrap">
                          ${tier.pricePerGb.toFixed(2)} / GB
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-mono mb-2">
                        {tier.architecture} · {tier.ramSpec}
                      </p>
                      <p className="text-xs leading-relaxed text-slate-400">{tier.summary}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Memory Allocation */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-white">
                  2. DDR5 ECC Memory Allocation
                </h3>
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  {pricing.nvmeStorageGb} GB NVMe RAID-10 · {pricing.vcpuThreads} vCPU Threads included
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                {RAM_OPTIONS_GB.map((gb) => {
                  const selected = config.ramGb === gb;
                  return (
                    <button
                      key={gb}
                      type="button"
                      onClick={() => {
                        setDeployedServerInfo(null);
                        onChangeConfig({ ...config, ramGb: gb });
                      }}
                      className={`rounded-lg border py-3 px-2 text-center font-mono text-sm font-semibold tabular-nums transition-colors ${
                        selected
                          ? 'border-emerald-500 bg-emerald-600/20 text-white'
                          : 'border-white/10 bg-[#13171D] text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {gb} GB
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Datacenter Location */}
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">
                3. Anycast Datacenter Region
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {DATACENTER_REGIONS.map((region) => {
                  const selected = config.regionId === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => {
                        setDeployedServerInfo(null);
                        onChangeConfig({ ...config, regionId: region.id });
                      }}
                      className={`text-left rounded-xl border p-4 transition-colors ${
                        selected
                          ? 'border-emerald-500 bg-[#161D22]'
                          : 'border-white/10 bg-[#13171D] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-white">{region.city}</span>
                        <span className="font-mono text-xs text-emerald-400 tabular-nums">
                          {region.baseLatencyMs} ms
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        {region.code} <span aria-hidden="true">·</span> {region.ddosCapacity}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Modpack Preset & Server Software */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="modpack-preset-select"
                  className="block text-sm font-semibold text-white mb-2"
                >
                  4. One-Click Modpack Preset
                </label>
                <select
                  id="modpack-preset-select"
                  value={config.modpack}
                  onChange={(e) => handleSelectModpack(e.target.value as ModpackId)}
                  className="w-full rounded-lg border border-white/15 bg-[#13171D] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="custom">Custom Server Jar (No Modpack)</option>
                  {MODPACK_PRESETS.map((pack) => (
                    <option key={pack.id} value={pack.id}>
                      {pack.name} ({pack.mcVersion} · Rec. {pack.recommendedRamGb} GB)
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  {activeModpack
                    ? `${activeModpack.source} manifest · ${activeModpack.summary}`
                    : 'Choose a bare Paper, Purpur, Folia, Fabric, or NeoForge runtime on the right.'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="software-jar-select"
                  className="block text-sm font-semibold text-white mb-2"
                >
                  5. Server Software Runtime
                </label>
                <select
                  id="software-jar-select"
                  value={config.software}
                  onChange={(e) => handleSelectSoftware(e.target.value as SoftwareId)}
                  className="w-full rounded-lg border border-white/15 bg-[#13171D] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  {(Object.keys(SERVER_SOFTWARE) as SoftwareId[]).map((swId) => {
                    const sw = SERVER_SOFTWARE[swId];
                    return (
                      <option key={sw.id} value={sw.id}>
                        {sw.name} ({sw.mcVersion})
                      </option>
                    );
                  })}
                </select>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  {activeSoftware.summary} {activeSoftware.note}
                </p>
              </div>
            </div>

            {/* Dedicated IP Option */}
            <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#13171D] p-4 cursor-pointer hover:border-white/25 transition-colors">
              <input
                type="checkbox"
                checked={config.dedicatedIp}
                onChange={(e) => {
                  setDeployedServerInfo(null);
                  onChangeConfig({ ...config, dedicatedIp: e.target.checked });
                }}
                className="mt-0.5 h-4 w-4 rounded border-white/30 bg-[#0B0D10] accent-emerald-600"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white">
                    Dedicated IPv4 Address (Default Port 25565)
                  </span>
                  <span className="font-mono text-xs text-emerald-400 tabular-nums">
                    +$3.00 / mo
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Players connect without typing a port suffix and your SRV DNS record resolves directly.
                </p>
              </div>
            </label>
          </div>

          {/* Right 4 Columns: Order Summary & Provisioning Form */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 rounded-xl border border-white/10 bg-[#13171D] p-6">
            <div className="flex items-baseline justify-between gap-3 pb-5 border-b border-white/10">
              <div>
                <p className="text-xs text-slate-400">Monthly Equivalent</p>
                <p
                  data-testid="configurator-price"
                  className="font-display text-3xl font-bold text-white tabular-nums mt-0.5"
                >
                  ${pricing.effectiveMonthly.toFixed(2)}
                  <span className="text-sm font-normal text-slate-400"> / mo</span>
                </p>
              </div>
              {pricing.discountPercent > 0 && (
                <span className="font-mono text-xs font-medium text-emerald-400 tabular-nums">
                  {pricing.discountPercent}% off · ${pricing.totalBilled.toFixed(2)} billed
                </span>
              )}
            </div>

            {/* Hardware Allocation List */}
            <dl className="py-5 space-y-2.5 border-b border-white/10 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-400 flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-slate-500" />
                  <span>Processor</span>
                </dt>
                <dd className="font-mono text-slate-200">{CPU_TIERS[config.cpuTier].architecture}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400 flex items-center gap-2">
                  <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                  <span>Memory & Storage</span>
                </dt>
                <dd className="font-mono text-slate-200 tabular-nums">
                  {config.ramGb} GB DDR5 · {pricing.nvmeStorageGb} GB NVMe
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400 flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-slate-500" />
                  <span>Region & Protection</span>
                </dt>
                <dd className="font-mono text-slate-200">
                  {activeRegion.code} · {activeRegion.ddosCapacity.split(' ')[0]} Tbps
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-400">Estimated Capacity</dt>
                <dd className="font-mono text-slate-200 tabular-nums">{pricing.estimatedPlayers}</dd>
              </div>
              {pricing.appliedCoupon && (
                <div className="flex items-center justify-between text-emerald-400">
                  <dt>Promo ({pricing.appliedCoupon.code})</dt>
                  <dd className="font-mono tabular-nums">
                    -${pricing.couponDiscountAmount.toFixed(2)} / mo
                  </dd>
                </div>
              )}
            </dl>

            {/* Coupon Code Entry */}
            <div className="pt-5 pb-1">
              <label htmlFor="coupon-code-input" className="block text-xs font-medium text-slate-300 mb-1.5">
                Coupon Code
              </label>
              {pricing.appliedCoupon ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/40 bg-emerald-950/25 px-3 py-2 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-emerald-300">
                      {pricing.appliedCoupon.code}
                    </span>
                    <p className="text-slate-300 mt-0.5">{pricing.appliedCoupon.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-xs font-medium text-slate-300 hover:text-white underline underline-offset-2 shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <input
                      id="coupon-code-input"
                      type="text"
                      value={couponDraft}
                      onChange={(e) => {
                        setCouponDraft(e.target.value);
                        if (couponError) setCouponError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      placeholder="RYZEN25 or FREE100"
                      className="flex-1 min-w-0 rounded-lg border border-white/15 bg-[#0B0D10] px-3 py-2 text-xs font-mono uppercase text-white placeholder:normal-case placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="rounded-lg border border-white/15 bg-[#1B212B] px-3.5 py-2 text-xs font-semibold text-white hover:border-emerald-500 hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError ? (
                    <p role="alert" className="mt-1.5 text-xs text-rose-400">
                      {couponError}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-400">
                      Active codes:{' '}
                      {Object.values(coupons)
                        .filter((c) => c.isActive)
                        .map((c) => `${c.code} (${c.discountPercent}% off)`)
                        .join(', ') || 'None currently active'}
                      .
                    </p>
                  )}
                </>
              )}
            </div>

            {/* RAM Compatibility Warning */}
            {liveRamCheck.ramWarning && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3.5 text-xs text-amber-200"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-2">
                    <p className="leading-relaxed">{liveRamCheck.ramWarning}</p>
                    {activeModpack && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            ramGb: activeModpack.recommendedRamGb,
                            cpuTier: activeModpack.recommendedCpu,
                          })
                        }
                        className="font-semibold text-amber-300 underline underline-offset-2 hover:text-white"
                      >
                        Apply recommended {activeModpack.recommendedRamGb} GB
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Deployment Form */}
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label htmlFor="deploy-server-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Server Name
                </label>
                <input
                  id="deploy-server-name"
                  type="text"
                  value={serverName}
                  onChange={(e) => setServerName(e.target.value)}
                  placeholder="Obsidian SMP"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                {validation?.errors.serverName && (
                  <p className="mt-1 text-xs text-rose-400">{validation.errors.serverName}</p>
                )}
              </div>

              <div>
                <label htmlFor="deploy-subdomain" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Server Subdomain
                </label>
                <div className="flex items-center rounded-lg border border-white/15 bg-[#0B0D10] focus-within:border-emerald-500 overflow-hidden">
                  <input
                    id="deploy-subdomain"
                    type="text"
                    value={subdomain}
                    onChange={(e) => setSubdomain(e.target.value)}
                    placeholder="obsidian-smp"
                    className="w-full bg-transparent px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <span className="pr-3 text-xs font-mono text-slate-400 shrink-0">
                    .basalthost.net
                  </span>
                </div>
                {validation?.errors.subdomain && (
                  <p className="mt-1 text-xs text-rose-400">{validation.errors.subdomain}</p>
                )}
              </div>

              <div>
                <label htmlFor="deploy-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Owner Email (Panel & SFTP)
                </label>
                <input
                  id="deploy-email"
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                {validation?.errors.ownerEmail && (
                  <p className="mt-1 text-xs text-rose-400">{validation.errors.ownerEmail}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                Deploy Server
              </button>
            </form>

            {deployedServerInfo && (
              <div
                data-testid="deployment-success"
                className="mt-5 rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {deployedServerInfo.name} provisioned
                    </p>
                    <p className="text-xs font-mono text-emerald-300 mt-0.5 break-all">
                      {deployedServerInfo.address}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenControlPanel(deployedServerInfo.id)}
                  className="w-full rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#0B0D10] hover:bg-slate-200 transition-colors"
                >
                  Open in Control Panel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
