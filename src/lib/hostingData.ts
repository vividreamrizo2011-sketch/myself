export type CpuTierId = 'ryzen-7950x' | 'ryzen-9950x3d';
export type BillingCycle = 'monthly' | 'quarterly' | 'annual';
export type SoftwareId =
  | 'paper'
  | 'purpur'
  | 'folia'
  | 'fabric'
  | 'neoforge'
  | 'forge'
  | 'velocity';

export type ModpackId =
  | 'custom'
  | 'atm10'
  | 'bmc5'
  | 'cobblemon'
  | 'rlcraft'
  | 'smp-paper';

export interface CpuTier {
  id: CpuTierId;
  name: string;
  architecture: string;
  clockSpeed: string;
  ramSpec: string;
  storageSpec: string;
  pricePerGb: number;
  summary: string;
}

export interface DatacenterRegion {
  id: string;
  city: string;
  country: string;
  code: string;
  baseLatencyMs: number;
  ddosCapacity: string;
  uplink: string;
}

export interface ServerSoftware {
  id: SoftwareId;
  name: string;
  mcVersion: string;
  ecosystem: 'plugins' | 'mods' | 'proxy';
  summary: string;
  minRamGb: number;
  note: string;
}

export interface ModpackPreset {
  id: ModpackId;
  name: string;
  loader: SoftwareId;
  mcVersion: string;
  modCount: number;
  minRamGb: number;
  recommendedRamGb: number;
  recommendedCpu: CpuTierId;
  source: 'CurseForge' | 'Modrinth' | 'PaperMC';
  summary: string;
}

export interface CatalogAddon {
  id: string;
  name: string;
  source: 'Modrinth' | 'CurseForge' | 'Hangar';
  ecosystem: 'plugins' | 'mods';
  version: string;
  downloads: string;
  summary: string;
}

export interface PromoCoupon {
  code: string;
  discountPercent: number;
  description: string;
  appliesToDedicatedIp?: boolean;
  isActive: boolean;
  redemptions: number;
}

export interface BareMetalNode {
  id: string;
  hostname: string;
  regionId: string;
  cpuTier: CpuTierId;
  totalRamGb: number;
  totalNvmeGb: number;
  status: 'online' | 'maintenance';
  ipSubnet: string;
}

export const RAM_OPTIONS_GB = [2, 4, 6, 8, 12, 16, 24, 32] as const;

export const PROMO_COUPONS: Record<string, PromoCoupon> = {
  RYZEN25: {
    code: 'RYZEN25',
    discountPercent: 25,
    description: '25% off compute allocation',
    isActive: true,
    redemptions: 42,
  },
  BASALT50: {
    code: 'BASALT50',
    discountPercent: 50,
    description: '50% off compute allocation',
    isActive: true,
    redemptions: 19,
  },
  FREE100: {
    code: 'FREE100',
    discountPercent: 100,
    description: '100% off community sandbox pass ($0.00)',
    appliesToDedicatedIp: true,
    isActive: true,
    redemptions: 8,
  },
};

export const BARE_METAL_NODES: BareMetalNode[] = [
  {
    id: 'node-iad-01',
    hostname: 'iad-ryzen-01.basalthost.net',
    regionId: 'us-east',
    cpuTier: 'ryzen-9950x3d',
    totalRamGb: 192,
    totalNvmeGb: 4000,
    status: 'online',
    ipSubnet: '198.51.100.0/24',
  },
  {
    id: 'node-dfw-02',
    hostname: 'dfw-ryzen-02.basalthost.net',
    regionId: 'us-central',
    cpuTier: 'ryzen-7950x',
    totalRamGb: 128,
    totalNvmeGb: 3840,
    status: 'online',
    ipSubnet: '203.0.113.0/24',
  },
  {
    id: 'node-fra-01',
    hostname: 'fra-ryzen-01.basalthost.net',
    regionId: 'eu-central',
    cpuTier: 'ryzen-9950x3d',
    totalRamGb: 192,
    totalNvmeGb: 4000,
    status: 'online',
    ipSubnet: '192.0.2.0/24',
  },
  {
    id: 'node-sin-01',
    hostname: 'sin-ryzen-01.basalthost.net',
    regionId: 'ap-southeast',
    cpuTier: 'ryzen-7950x',
    totalRamGb: 128,
    totalNvmeGb: 3840,
    status: 'online',
    ipSubnet: '198.18.0.0/24',
  },
];

export const CPU_TIERS: Record<CpuTierId, CpuTier> = {
  'ryzen-7950x': {
    id: 'ryzen-7950x',
    name: 'Standard Compute',
    architecture: 'AMD Ryzen 9 7950X',
    clockSpeed: 'Up to 5.7 GHz Single-Core',
    ramSpec: 'DDR5-4800 ECC',
    storageSpec: 'PCIe Gen4 NVMe RAID-10',
    pricePerGb: 2.5,
    summary:
      'High single-thread IPC engineered for Vanilla SMPs, PaperMC networks, and medium Fabric worlds.',
  },
  'ryzen-9950x3d': {
    id: 'ryzen-9950x3d',
    name: 'Extreme 3D V-Cache',
    architecture: 'AMD Ryzen 9 9950X3D',
    clockSpeed: '5.7 GHz · 128 MB L3 Cache',
    ramSpec: 'DDR5-5600 ECC',
    storageSpec: 'PCIe Gen5 NVMe RAID-10',
    pricePerGb: 3.75,
    summary:
      'Dedicated CPU threads and stacked 3D V-Cache to eliminate garbage-collection micro-stutters on 400+ mod packs.',
  },
};

export const DATACENTER_REGIONS: DatacenterRegion[] = [
  {
    id: 'us-east',
    city: 'Ashburn, VA',
    country: 'United States',
    code: 'IAD-01',
    baseLatencyMs: 14,
    ddosCapacity: '12 Tbps Anycast L4/L7',
    uplink: '2x 10 Gbps Redundant',
  },
  {
    id: 'us-central',
    city: 'Dallas, TX',
    country: 'United States',
    code: 'DFW-02',
    baseLatencyMs: 24,
    ddosCapacity: '12 Tbps Anycast L4/L7',
    uplink: '2x 10 Gbps Redundant',
  },
  {
    id: 'eu-central',
    city: 'Frankfurt, DE',
    country: 'Germany',
    code: 'FRA-01',
    baseLatencyMs: 18,
    ddosCapacity: '15 Tbps Magic Transit',
    uplink: '2x 25 Gbps Redundant',
  },
  {
    id: 'eu-north',
    city: 'Falkenstein, DE',
    country: 'Germany',
    code: 'FSN-03',
    baseLatencyMs: 22,
    ddosCapacity: '10 Tbps CosmicGuard',
    uplink: '10 Gbps Unmetered',
  },
  {
    id: 'ap-southeast',
    city: 'Singapore',
    country: 'Singapore',
    code: 'SIN-01',
    baseLatencyMs: 29,
    ddosCapacity: '8 Tbps Anycast L4/L7',
    uplink: '10 Gbps Direct Peering',
  },
  {
    id: 'ap-south',
    city: 'Sydney',
    country: 'Australia',
    code: 'SYD-01',
    baseLatencyMs: 34,
    ddosCapacity: '8 Tbps Anycast L4/L7',
    uplink: '10 Gbps Direct Peering',
  },
];

export const SERVER_SOFTWARE: Record<SoftwareId, ServerSoftware> = {
  paper: {
    id: 'paper',
    name: 'PaperMC',
    mcVersion: '1.21.4',
    ecosystem: 'plugins',
    summary:
      'Industry-standard high-performance server jar with async chunk loading and full Bukkit/Spigot plugin support.',
    minRamGb: 2,
    note: 'Supports plugins only; cannot load Forge or Fabric mods.',
  },
  purpur: {
    id: 'purpur',
    name: 'Purpur',
    mcVersion: '1.21.4',
    ecosystem: 'plugins',
    summary:
      'Drop-in Paper fork exposing granular gameplay toggles, custom entity behavior, and server-side QoL controls.',
    minRamGb: 2,
    note: '100% compatible with Paper plugins and world saves.',
  },
  folia: {
    id: 'folia',
    name: 'Folia',
    mcVersion: '1.21.4',
    ecosystem: 'plugins',
    summary:
      'Regionized multithreading fork of Paper that spreads independent world regions across multiple Ryzen cores.',
    minRamGb: 8,
    note: 'Requires Folia-compatible plugins; built for 100+ concurrent players.',
  },
  fabric: {
    id: 'fabric',
    name: 'Fabric',
    mcVersion: '1.21.4',
    ecosystem: 'mods',
    summary:
      'Lightweight, rapid-update mod loader ideal for Lithium/FerriteCore optimization and Cobblemon servers.',
    minRamGb: 4,
    note: 'Supports server-side and full Modrinth Fabric modpacks.',
  },
  neoforge: {
    id: 'neoforge',
    name: 'NeoForge',
    mcVersion: '1.21.1',
    ecosystem: 'mods',
    summary:
      'Modern Forge successor powering massive 1.21 kitchen-sink packs like All the Mods 10 and Better MC.',
    minRamGb: 6,
    note: 'Runs official CurseForge & Modrinth server manifests.',
  },
  forge: {
    id: 'forge',
    name: 'Forge Legacy',
    mcVersion: '1.20.1 / 1.12.2',
    ecosystem: 'mods',
    summary:
      'Classic mod loader runtime for RLCraft, SkyFactory, and established 1.12.2 / 1.20.1 modded communities.',
    minRamGb: 4,
    note: 'Uses Java 8 or Java 17 automatic container switching.',
  },
  velocity: {
    id: 'velocity',
    name: 'Velocity Proxy',
    mcVersion: '3.4.0',
    ecosystem: 'proxy',
    summary:
      'Modern low-memory network proxy linking survival, lobby, and minigame backend containers over private VLAN.',
    minRamGb: 2,
    note: 'Pair with Paper or Purpur backend containers.',
  },
};

export const MODPACK_PRESETS: ModpackPreset[] = [
  {
    id: 'smp-paper',
    name: 'Optimized Survival SMP',
    loader: 'paper',
    mcVersion: '1.21.4',
    modCount: 0,
    minRamGb: 2,
    recommendedRamGb: 4,
    recommendedCpu: 'ryzen-7950x',
    source: 'PaperMC',
    summary:
      'Pre-tuned Aikar flags, GeyserMC Bedrock crossplay ready, and LuckPerms permissions pre-staged.',
  },
  {
    id: 'atm10',
    name: 'All the Mods 10',
    loader: 'neoforge',
    mcVersion: '1.21.1',
    modCount: 486,
    minRamGb: 10,
    recommendedRamGb: 12,
    recommendedCpu: 'ryzen-9950x3d',
    source: 'CurseForge',
    summary:
      'Heavy kitchen-sink tech, magic, and quest progression built for NeoForge 1.21.1.',
  },
  {
    id: 'bmc5',
    name: 'Better MC [BMC5]',
    loader: 'neoforge',
    mcVersion: '1.21.1',
    modCount: 274,
    minRamGb: 6,
    recommendedRamGb: 8,
    recommendedCpu: 'ryzen-7950x',
    source: 'CurseForge',
    summary:
      'Overhauled biomes, bosses, and new dimensions designed by LunaPixelStudios as a Vanilla+ expansion.',
  },
  {
    id: 'cobblemon',
    name: 'Cobblemon Official',
    loader: 'fabric',
    mcVersion: '1.21.1',
    modCount: 142,
    minRamGb: 6,
    recommendedRamGb: 8,
    recommendedCpu: 'ryzen-7950x',
    source: 'Modrinth',
    summary:
      'Open-source creature capture and multiplayer battle world running cleanly on Fabric with Lithium.',
  },
  {
    id: 'rlcraft',
    name: 'RLCraft 2.9.3',
    loader: 'forge',
    mcVersion: '1.12.2',
    modCount: 175,
    minRamGb: 6,
    recommendedRamGb: 8,
    recommendedCpu: 'ryzen-9950x3d',
    source: 'CurseForge',
    summary:
      'Hardcore survival RPG featuring dragons, temperature mechanics, and dungeon scaling.',
  },
];

export const CATALOG_ADDONS: CatalogAddon[] = [
  {
    id: 'luckperms',
    name: 'LuckPerms',
    source: 'Hangar',
    ecosystem: 'plugins',
    version: '5.4.145',
    downloads: '14.2M',
    summary: 'Granular role and permission management with web editor sync.',
  },
  {
    id: 'geysermc',
    name: 'GeyserMC + Floodgate',
    source: 'Hangar',
    ecosystem: 'plugins',
    version: '2.6.0',
    downloads: '6.8M',
    summary: 'Allow Bedrock Edition console and mobile players to join Java servers.',
  },
  {
    id: 'spark-plugin',
    name: 'Spark Profiler',
    source: 'Modrinth',
    ecosystem: 'plugins',
    version: '1.10.119',
    downloads: '9.4M',
    summary: 'Live CPU tick profiling, heap inspection, and MSPT diagnostics.',
  },
  {
    id: 'chunky',
    name: 'Chunky Pre-generator',
    source: 'Modrinth',
    ecosystem: 'plugins',
    version: '1.4.23',
    downloads: '4.1M',
    summary: 'Pre-generate world borders cleanly to prevent exploration lag spikes.',
  },
  {
    id: 'coreprotect',
    name: 'CoreProtect',
    source: 'Hangar',
    ecosystem: 'plugins',
    version: '22.4',
    downloads: '7.5M',
    summary: 'Fast block-logging and grief rollback backed by local MariaDB.',
  },
  {
    id: 'lithium',
    name: 'Lithium',
    source: 'Modrinth',
    ecosystem: 'mods',
    version: '0.14.7',
    downloads: '52.0M',
    summary: 'Zero-compromise server physics, AI, and chunk ticking optimization.',
  },
  {
    id: 'ferritecore',
    name: 'FerriteCore',
    source: 'Modrinth',
    ecosystem: 'mods',
    version: '7.1.0',
    downloads: '38.6M',
    summary: 'Reduces modded JVM memory footprint by up to 45% across blockstates.',
  },
  {
    id: 'voicechat',
    name: 'Simple Voice Chat',
    source: 'Modrinth',
    ecosystem: 'mods',
    version: '2.5.26',
    downloads: '29.1M',
    summary: 'Low-latency proximity voice communication on an isolated UDP allocation.',
  },
  {
    id: 'bluemap',
    name: 'BlueMap 3D',
    source: 'Modrinth',
    ecosystem: 'mods',
    version: '5.5',
    downloads: '3.2M',
    summary: 'Interactive browser-based 3D world map rendered directly from region files.',
  },
  {
    id: 'spark-mod',
    name: 'Spark (Modded)',
    source: 'CurseForge',
    ecosystem: 'mods',
    version: '1.10.119',
    downloads: '18.4M',
    summary: 'Diagnose heavy Forge/NeoForge tile entities and tick spikes.',
  },
];
