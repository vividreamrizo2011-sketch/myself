import {
  BareMetalNode,
  BillingCycle,
  CATALOG_ADDONS,
  CPU_TIERS,
  CatalogAddon,
  CpuTierId,
  DATACENTER_REGIONS,
  MODPACK_PRESETS,
  ModpackId,
  PROMO_COUPONS,
  PromoCoupon,
  SERVER_SOFTWARE,
  SoftwareId,
} from './hostingData';

export interface ServerConfig {
  ramGb: number;
  cpuTier: CpuTierId;
  regionId: string;
  software: SoftwareId;
  modpack: ModpackId;
  billingCycle: BillingCycle;
  dedicatedIp: boolean;
  couponCode?: string;
}

export interface PricingBreakdown {
  baseMonthly: number;
  effectiveMonthly: number;
  totalBilled: number;
  discountPercent: number;
  couponDiscountAmount: number;
  appliedCoupon?: PromoCoupon;
  dedicatedIpFee: number;
  vcpuThreads: number;
  nvmeStorageGb: number;
  backupSlots: number;
  estimatedPlayers: string;
}

export interface DeploymentInput {
  serverName: string;
  subdomain: string;
  ownerEmail: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: {
    serverName?: string;
    subdomain?: string;
    ownerEmail?: string;
  };
  ramWarning?: string;
}

export type ServerPowerState = 'running' | 'stopped' | 'restarting';

export interface ConsoleLine {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'CMD' | 'SYSTEM';
  message: string;
}

export interface ServerProperties {
  motd: string;
  maxPlayers: number;
  difficulty: 'peaceful' | 'easy' | 'normal' | 'hard';
  viewDistance: number;
  simulationDistance: number;
  pvp: boolean;
  onlineMode: boolean;
  whiteList: boolean;
}

export interface BackupSnapshot {
  id: string;
  label: string;
  createdAt: string;
  sizeMb: number;
}

export interface ManagedServer {
  id: string;
  name: string;
  ownerEmail?: string;
  address: string;
  containerId: string;
  regionId: string;
  cpuTier: CpuTierId;
  ramGb: number;
  nvmeStorageGb: number;
  software: SoftwareId;
  modpack: ModpackId;
  status: ServerPowerState;
  suspended?: boolean;
  tps: number;
  mspt: number;
  ramUsedGb: number;
  cpuPercent: number;
  onlinePlayers: string[];
  installedAddonIds: string[];
  properties: ServerProperties;
  backups: BackupSnapshot[];
  logs: ConsoleLine[];
}

export interface FleetMetrics {
  totalServers: number;
  runningServers: number;
  suspendedServers: number;
  allocatedRamGb: number;
  totalOnlinePlayers: number;
  estimatedMrr: number;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
}

const BILLING_DISCOUNTS: Record<BillingCycle, { factor: number; months: number; discount: number }> = {
  monthly: { factor: 1, months: 1, discount: 0 },
  quarterly: { factor: 0.9, months: 3, discount: 10 },
  annual: { factor: 0.8, months: 12, discount: 20 },
};

export function validateCouponCode(
  rawCode: string,
  coupons: Record<string, PromoCoupon> = PROMO_COUPONS
): {
  valid: boolean;
  coupon?: PromoCoupon;
  error?: string;
} {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, error: 'Enter a coupon code before applying.' };
  }
  const coupon = coupons[normalized];
  if (!coupon) {
    const activeCodes = Object.values(coupons)
      .filter((c) => c.isActive)
      .map((c) => c.code)
      .join(', ');
    return {
      valid: false,
      error: `Unknown code "${normalized}".${activeCodes ? ` Active codes: ${activeCodes}.` : ''}`,
    };
  }
  if (!coupon.isActive) {
    return {
      valid: false,
      error: `Coupon "${normalized}" is currently paused by an administrator.`,
    };
  }
  return { valid: true, coupon };
}

export function calculateServerPricing(
  config: ServerConfig,
  coupons: Record<string, PromoCoupon> = PROMO_COUPONS
): PricingBreakdown {
  const cpu = CPU_TIERS[config.cpuTier];
  const billing = BILLING_DISCOUNTS[config.billingCycle];
  const dedicatedIpFee = config.dedicatedIp ? 3.0 : 0;

  const computeMonthly = Number((config.ramGb * cpu.pricePerGb).toFixed(2));
  const discountedCompute = Number((computeMonthly * billing.factor).toFixed(2));
  const subtotalBeforeCoupon = Number((discountedCompute + dedicatedIpFee).toFixed(2));

  const normalizedCode = config.couponCode?.trim().toUpperCase();
  const candidate = normalizedCode ? coupons[normalizedCode] : undefined;
  const appliedCoupon = candidate && candidate.isActive ? candidate : undefined;

  let couponDiscountAmount = 0;
  if (appliedCoupon) {
    const discountBase = appliedCoupon.appliesToDedicatedIp
      ? subtotalBeforeCoupon
      : discountedCompute;
    couponDiscountAmount = Number(
      ((discountBase * appliedCoupon.discountPercent) / 100).toFixed(2)
    );
  }

  const effectiveMonthly = Math.max(
    0,
    Number((subtotalBeforeCoupon - couponDiscountAmount).toFixed(2))
  );
  const totalBilled = Number((effectiveMonthly * billing.months).toFixed(2));

  const vcpuThreads =
    config.cpuTier === 'ryzen-9950x3d'
      ? Math.max(3, Math.min(12, Math.ceil(config.ramGb / 3) + 1))
      : Math.max(2, Math.min(8, Math.ceil(config.ramGb / 4) + 1));

  const nvmeStorageGb = 25 + config.ramGb * 10;
  const backupSlots = config.ramGb >= 12 ? 6 : 3;

  let estimatedPlayers = '5–12 players';
  if (config.software === 'folia') {
    estimatedPlayers = config.ramGb >= 16 ? '80–160 players' : '40–80 players';
  } else if (config.modpack === 'atm10' || config.software === 'neoforge') {
    if (config.ramGb >= 16) estimatedPlayers = '18–35 players';
    else if (config.ramGb >= 10) estimatedPlayers = '8–16 players';
    else estimatedPlayers = '2–5 players';
  } else {
    if (config.ramGb >= 24) estimatedPlayers = '70–120 players';
    else if (config.ramGb >= 12) estimatedPlayers = '35–65 players';
    else if (config.ramGb >= 8) estimatedPlayers = '20–35 players';
    else if (config.ramGb >= 4) estimatedPlayers = '10–20 players';
  }

  return {
    baseMonthly: Number((computeMonthly + dedicatedIpFee).toFixed(2)),
    effectiveMonthly,
    totalBilled,
    discountPercent: billing.discount,
    couponDiscountAmount,
    appliedCoupon,
    dedicatedIpFee,
    vcpuThreads,
    nvmeStorageGb,
    backupSlots,
    estimatedPlayers,
  };
}

export function validateDeploymentForm(
  config: ServerConfig,
  input: DeploymentInput
): ValidationResult {
  const errors: ValidationResult['errors'] = {};
  const trimmedName = input.serverName.trim();
  const trimmedSubdomain = input.subdomain.trim().toLowerCase();
  const trimmedEmail = input.ownerEmail.trim();

  if (trimmedName.length < 3 || trimmedName.length > 36) {
    errors.serverName = 'Server name must be between 3 and 36 characters.';
  }

  if (!/^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(trimmedSubdomain)) {
    errors.subdomain =
      'Subdomain must be 3–24 lowercase letters, numbers, or internal hyphens.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
    errors.ownerEmail = 'Enter a valid email address for SFTP and billing alerts.';
  }

  let ramWarning: string | undefined;
  const preset = MODPACK_PRESETS.find((p) => p.id === config.modpack);
  const sw = SERVER_SOFTWARE[config.software];

  if (preset && config.ramGb < preset.minRamGb) {
    ramWarning = `${preset.name} requires at least ${preset.minRamGb} GB RAM to avoid OutOfMemory crashes.`;
  } else if (config.ramGb < sw.minRamGb) {
    ramWarning = `${sw.name} recommends at least ${sw.minRamGb} GB RAM.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    ramWarning,
  };
}

function nowTimeLabel(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export function createProvisionedServer(
  config: ServerConfig,
  input: DeploymentInput
): ManagedServer {
  const pricing = calculateServerPricing(config);
  const sw = SERVER_SOFTWARE[config.software];
  const preset = MODPACK_PRESETS.find((p) => p.id === config.modpack);
  const region =
    DATACENTER_REGIONS.find((r) => r.id === config.regionId) ?? DATACENTER_REGIONS[0];
  const cleanSub = input.subdomain.trim().toLowerCase();
  const port = config.dedicatedIp ? '' : ':25565';
  const id = `srv-${cleanSub}-${Math.floor(1000 + Math.random() * 9000)}`;
  const containerId = `ptd-${region.code.toLowerCase()}-${Math.random()
    .toString(16)
    .slice(2, 10)}`;

  const starterAddons =
    sw.ecosystem === 'plugins'
      ? ['luckperms', 'spark-plugin']
      : sw.ecosystem === 'mods'
        ? ['lithium', 'ferritecore', 'spark-mod']
        : [];

  const t = nowTimeLabel();
  const logs: ConsoleLine[] = [
    {
      id: `${id}-1`,
      timestamp: t,
      level: 'SYSTEM',
      message: `[Wings] Pulling Docker container ghcr.io/pterodactyl/yolks:java_21 on ${region.code} (${CPU_TIERS[config.cpuTier].architecture})`,
    },
    {
      id: `${id}-2`,
      timestamp: t,
      level: 'INFO',
      message: `Starting Minecraft server on ${cleanSub}.basalthost.net${port} (${sw.name} ${sw.mcVersion})`,
    },
    {
      id: `${id}-3`,
      timestamp: t,
      level: 'INFO',
      message: preset
        ? `Loaded ${preset.name} manifest (${preset.modCount > 0 ? `${preset.modCount} mods verified` : 'Aikar JVM flags active'})${pricing.appliedCoupon ? ` · Promo ${pricing.appliedCoupon.code} active` : ''}`
        : `Applying Aikar G1GC flags (-Xms${config.ramGb}G -Xmx${config.ramGb}G)${pricing.appliedCoupon ? ` · Promo ${pricing.appliedCoupon.code} active` : ''}`,
    },
    {
      id: `${id}-4`,
      timestamp: t,
      level: 'INFO',
      message: `Done (2.41s)! For help, type "help" · Steady 20.0 TPS`,
    },
  ];

  return {
    id,
    name: input.serverName.trim(),
    ownerEmail: input.ownerEmail.trim(),
    address: `play.${cleanSub}.basalthost.net${port}`,
    containerId,
    regionId: region.id,
    cpuTier: config.cpuTier,
    ramGb: config.ramGb,
    nvmeStorageGb: pricing.nvmeStorageGb,
    software: config.software,
    modpack: config.modpack,
    status: 'running',
    suspended: false,
    tps: 20.0,
    mspt: 8.4,
    ramUsedGb: Number(Math.min(config.ramGb * 0.42, config.ramGb - 0.5).toFixed(2)),
    cpuPercent: 18,
    onlinePlayers: ['Alex_Builder', 'KiraMC'],
    installedAddonIds: starterAddons,
    properties: {
      motd: `${input.serverName.trim()} — Hosted on BasaltHost`,
      maxPlayers: config.ramGb >= 12 ? 60 : 24,
      difficulty: 'normal',
      viewDistance: config.ramGb >= 8 ? 12 : 10,
      simulationDistance: 8,
      pvp: true,
      onlineMode: true,
      whiteList: false,
    },
    backups: [
      {
        id: `bkp-${Date.now()}`,
        label: 'Initial World Spawn Snapshot',
        createdAt: 'Just now',
        sizeMb: 342,
      },
    ],
    logs,
  };
}

export function executeConsoleCommand(
  server: ManagedServer,
  rawCommand: string
): ManagedServer {
  const cmd = rawCommand.trim();
  if (!cmd) return server;

  const t = nowTimeLabel();
  const cmdLine: ConsoleLine = {
    id: `cmd-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    timestamp: t,
    level: 'CMD',
    message: `> ${cmd}`,
  };

  if (cmd.toLowerCase() === 'clear') {
    return { ...server, logs: [] };
  }

  const lower = cmd.toLowerCase();

  if (lower === 'start') {
    if (server.suspended) {
      return {
        ...server,
        logs: [
          ...server.logs,
          cmdLine,
          {
            id: `res-${Date.now()}`,
            timestamp: t,
            level: 'WARN',
            message: 'Container is administratively suspended. Unsuspend from the Admin Panel first.',
          },
        ],
      };
    }
    if (server.status === 'running') {
      return {
        ...server,
        logs: [
          ...server.logs,
          cmdLine,
          {
            id: `res-${Date.now()}`,
            timestamp: t,
            level: 'WARN',
            message: 'Container is already running on port 25565.',
          },
        ],
      };
    }
    return {
      ...server,
      status: 'running',
      tps: 20.0,
      mspt: 7.9,
      ramUsedGb: Number((server.ramGb * 0.38).toFixed(2)),
      cpuPercent: 16,
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `res-${Date.now()}`,
          timestamp: t,
          level: 'INFO',
          message: `Done (2.18s)! ${SERVER_SOFTWARE[server.software].name} container online at ${server.address}.`,
        },
      ],
    };
  }

  if (lower === 'stop') {
    return {
      ...server,
      status: 'stopped',
      tps: 0,
      mspt: 0,
      ramUsedGb: 0,
      cpuPercent: 0,
      onlinePlayers: [],
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `res-${Date.now()}`,
          timestamp: t,
          level: 'INFO',
          message: 'Saving chunks for level "world"... All player data flushed to NVMe.',
        },
        {
          id: `res-${Date.now()}-2`,
          timestamp: t,
          level: 'SYSTEM',
          message: '[Wings] Container marked offline cleanly (exit code 0).',
        },
      ],
    };
  }

  if (lower === 'restart') {
    return {
      ...server,
      status: 'running',
      tps: 20.0,
      mspt: 8.1,
      ramUsedGb: Number((server.ramGb * 0.4).toFixed(2)),
      cpuPercent: 21,
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `res-${Date.now()}`,
          timestamp: t,
          level: 'SYSTEM',
          message: '[Wings] Graceful SIGTERM sent -> World saved -> Container restarted in 2.6s.',
        },
      ],
    };
  }

  if (server.status === 'stopped') {
    return {
      ...server,
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `err-${Date.now()}`,
          timestamp: t,
          level: 'WARN',
          message: 'Server is stopped. Run "start" or click Start before issuing in-game commands.',
        },
      ],
    };
  }

  if (lower === 'help') {
    return {
      ...server,
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `res-${Date.now()}`,
          timestamp: t,
          level: 'INFO',
          message:
            'Available commands: tps, list, say <message>, spark, gamerule keepInventory true, stop, start, restart, clear',
        },
      ],
    };
  }

  if (lower === 'tps') {
    return {
      ...server,
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `res-${Date.now()}`,
          timestamp: t,
          level: 'INFO',
          message: `TPS from last 1m, 5m, 15m: ${server.tps.toFixed(1)}, 20.0, 20.0 · MSPT: ${server.mspt.toFixed(1)}ms (Nominal)`,
        },
      ],
    };
  }

  if (lower === 'list') {
    return {
      ...server,
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `res-${Date.now()}`,
          timestamp: t,
          level: 'INFO',
          message: `There are ${server.onlinePlayers.length} of a max of ${server.properties.maxPlayers} players online: ${server.onlinePlayers.join(', ') || 'none'}`,
        },
      ],
    };
  }

  if (lower.startsWith('say ')) {
    const msg = cmd.slice(4).trim();
    return {
      ...server,
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `res-${Date.now()}`,
          timestamp: t,
          level: 'INFO',
          message: `[Server] ${msg}`,
        },
      ],
    };
  }

  if (lower.startsWith('spark')) {
    return {
      ...server,
      logs: [
        ...server.logs,
        cmdLine,
        {
          id: `res-${Date.now()}`,
          timestamp: t,
          level: 'INFO',
          message: `[Spark] Heap: ${server.ramUsedGb}/${server.ramGb} GB · GC Pause Avg: 11ms · Server Thread: ${server.mspt.toFixed(1)}ms/tick`,
        },
      ],
    };
  }

  return {
    ...server,
    logs: [
      ...server.logs,
      cmdLine,
      {
        id: `res-${Date.now()}`,
        timestamp: t,
        level: 'INFO',
        message: `Executed "${cmd}" on ${SERVER_SOFTWARE[server.software].name} thread.`,
      },
    ],
  };
}

export function toggleServerAddon(
  server: ManagedServer,
  addon: CatalogAddon
): { server: ManagedServer; message: string; incompatible?: boolean } {
  const sw = SERVER_SOFTWARE[server.software];
  if (sw.ecosystem === 'proxy' || addon.ecosystem !== sw.ecosystem) {
    return {
      server,
      incompatible: true,
      message: `${addon.name} requires a ${addon.ecosystem} server (${sw.name} uses ${sw.ecosystem}).`,
    };
  }

  const isInstalled = server.installedAddonIds.includes(addon.id);
  const nextAddons = isInstalled
    ? server.installedAddonIds.filter((id) => id !== addon.id)
    : [...server.installedAddonIds, addon.id];

  const t = nowTimeLabel();
  const folder = addon.ecosystem === 'plugins' ? '/plugins' : '/mods';
  const actionText = isInstalled
    ? `Removed ${addon.name}-${addon.version}.jar from ${folder}`
    : `Downloaded ${addon.name}-${addon.version}.jar from ${addon.source} into ${folder}`;

  return {
    server: {
      ...server,
      installedAddonIds: nextAddons,
      logs: [
        ...server.logs,
        {
          id: `addon-${Date.now()}`,
          timestamp: t,
          level: 'SYSTEM',
          message: `[ModManager] ${actionText}`,
        },
      ],
    },
    message: isInstalled ? `Uninstalled ${addon.name}` : `Installed ${addon.name}`,
  };
}

export function updateServerProperties(
  server: ManagedServer,
  updates: Partial<ServerProperties>
): ManagedServer {
  const nextProps: ServerProperties = {
    ...server.properties,
    ...updates,
    maxPlayers: Math.max(1, Math.min(500, Number(updates.maxPlayers ?? server.properties.maxPlayers))),
    viewDistance: Math.max(4, Math.min(32, Number(updates.viewDistance ?? server.properties.viewDistance))),
    simulationDistance: Math.max(
      4,
      Math.min(16, Number(updates.simulationDistance ?? server.properties.simulationDistance))
    ),
  };

  return {
    ...server,
    properties: nextProps,
    logs: [
      ...server.logs,
      {
        id: `prop-${Date.now()}`,
        timestamp: nowTimeLabel(),
        level: 'SYSTEM',
        message: `[Config] Saved server.properties (view-distance=${nextProps.viewDistance}, max-players=${nextProps.maxPlayers}, difficulty=${nextProps.difficulty}).`,
      },
    ],
  };
}

export function createSeedServers(): ManagedServer[] {
  const primary = createProvisionedServer(
    {
      ramGb: 12,
      cpuTier: 'ryzen-9950x3d',
      regionId: 'us-east',
      software: 'neoforge',
      modpack: 'atm10',
      billingCycle: 'monthly',
      dedicatedIp: true,
    },
    {
      serverName: 'Basalt Realm ATM10',
      subdomain: 'basalt-atm10',
      ownerEmail: 'admin@basalthost.net',
    }
  );
  primary.id = 'seed-atm10';
  primary.onlinePlayers = ['Alex_Builder', 'KiraMC', 'VexRedstone', 'NoraCraft'];

  const secondary = createProvisionedServer(
    {
      ramGb: 6,
      cpuTier: 'ryzen-7950x',
      regionId: 'eu-central',
      software: 'paper',
      modpack: 'smp-paper',
      billingCycle: 'quarterly',
      dedicatedIp: false,
    },
    {
      serverName: 'Frankfurt Crossplay SMP',
      subdomain: 'eu-survival',
      ownerEmail: 'admin@basalthost.net',
    }
  );
  secondary.id = 'seed-smp';
  secondary.installedAddonIds = ['luckperms', 'geysermc', 'spark-plugin', 'coreprotect'];
  secondary.onlinePlayers = ['LukasDE', 'Mina_Pixel'];

  return [primary, secondary];
}

export function computeFleetMetrics(servers: ManagedServer[]): FleetMetrics {
  let runningServers = 0;
  let suspendedServers = 0;
  let allocatedRamGb = 0;
  let totalOnlinePlayers = 0;
  let estimatedMrr = 0;

  for (const s of servers) {
    if (s.status === 'running') runningServers += 1;
    if (s.suspended) suspendedServers += 1;
    allocatedRamGb += s.ramGb;
    totalOnlinePlayers += s.onlinePlayers.length;
    estimatedMrr += s.ramGb * CPU_TIERS[s.cpuTier].pricePerGb;
  }

  return {
    totalServers: servers.length,
    runningServers,
    suspendedServers,
    allocatedRamGb,
    totalOnlinePlayers,
    estimatedMrr: Number(estimatedMrr.toFixed(2)),
  };
}

export function toggleServerSuspension(server: ManagedServer): ManagedServer {
  const nextSuspended = !server.suspended;
  const t = nowTimeLabel();
  if (nextSuspended) {
    return {
      ...server,
      suspended: true,
      status: 'stopped',
      tps: 0,
      mspt: 0,
      ramUsedGb: 0,
      cpuPercent: 0,
      onlinePlayers: [],
      logs: [
        ...server.logs,
        {
          id: `adm-susp-${Date.now()}`,
          timestamp: t,
          level: 'WARN',
          message: '[Admin] Container suspended and powered down cleanly.',
        },
      ],
    };
  }
  return {
    ...server,
    suspended: false,
    logs: [
      ...server.logs,
      {
        id: `adm-unsusp-${Date.now()}`,
        timestamp: t,
        level: 'SYSTEM',
        message: '[Admin] Container suspension lifted. Ready to start.',
      },
    ],
  };
}

export function resizeServerRam(server: ManagedServer, nextRamGb: number): ManagedServer {
  const clampedRam = Math.max(2, Math.min(64, Math.round(nextRamGb)));
  const nextNvme = 25 + clampedRam * 10;
  const t = nowTimeLabel();
  return {
    ...server,
    ramGb: clampedRam,
    nvmeStorageGb: nextNvme,
    ramUsedGb: server.status === 'running' ? Math.min(server.ramUsedGb, clampedRam - 0.25) : 0,
    logs: [
      ...server.logs,
      {
        id: `adm-ram-${Date.now()}`,
        timestamp: t,
        level: 'SYSTEM',
        message: `[Admin] Updated container allocation to ${clampedRam} GB DDR5 ECC / ${nextNvme} GB NVMe.`,
      },
    ],
  };
}

export function deleteManagedServer(servers: ManagedServer[], serverId: string): ManagedServer[] {
  return servers.filter((s) => s.id !== serverId);
}

export function createPromoCoupon(
  coupons: Record<string, PromoCoupon>,
  input: { code: string; discountPercent: number; description: string; appliesToDedicatedIp?: boolean }
): { ok: true; coupons: Record<string, PromoCoupon>; created: PromoCoupon } | { ok: false; error: string } {
  const cleanCode = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,16}$/.test(cleanCode)) {
    return { ok: false, error: 'Coupon code must be 3–16 alphanumeric characters.' };
  }
  if (coupons[cleanCode]) {
    return { ok: false, error: `Coupon code "${cleanCode}" already exists.` };
  }
  const pct = Math.round(Number(input.discountPercent));
  if (Number.isNaN(pct) || pct < 5 || pct > 100) {
    return { ok: false, error: 'Discount percentage must be between 5% and 100%.' };
  }
  const description =
    input.description.trim() || `${pct}% off compute allocation`;

  const created: PromoCoupon = {
    code: cleanCode,
    discountPercent: pct,
    description,
    appliesToDedicatedIp: Boolean(input.appliesToDedicatedIp || pct === 100),
    isActive: true,
    redemptions: 0,
  };

  return {
    ok: true,
    created,
    coupons: {
      ...coupons,
      [cleanCode]: created,
    },
  };
}

export function togglePromoCoupon(
  coupons: Record<string, PromoCoupon>,
  code: string
): Record<string, PromoCoupon> {
  const existing = coupons[code];
  if (!existing) return coupons;
  return {
    ...coupons,
    [code]: {
      ...existing,
      isActive: !existing.isActive,
    },
  };
}

export function toggleNodeMaintenance(
  nodes: BareMetalNode[],
  nodeId: string
): BareMetalNode[] {
  return nodes.map((n) =>
    n.id === nodeId
      ? { ...n, status: n.status === 'online' ? 'maintenance' : 'online' }
      : n
  );
}

export { CATALOG_ADDONS };
