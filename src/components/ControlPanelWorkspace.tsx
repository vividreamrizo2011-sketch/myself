import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  HardDrive,
  Play,
  RotateCw,
  Search,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  CATALOG_ADDONS,
  CPU_TIERS,
  DATACENTER_REGIONS,
  SERVER_SOFTWARE,
} from '../lib/hostingData';
import {
  executeConsoleCommand,
  ManagedServer,
  ServerProperties,
  toggleServerAddon,
  updateServerProperties,
} from '../lib/hostingLogic';

interface ControlPanelWorkspaceProps {
  servers: ManagedServer[];
  selectedServerId: string;
  onSelectServer: (id: string) => void;
  onUpdateServer: (updated: ManagedServer) => void;
  onGoToConfigurator: () => void;
}

type PanelTab = 'console' | 'addons' | 'properties' | 'backups';

export function ControlPanelWorkspace({
  servers,
  selectedServerId,
  onSelectServer,
  onUpdateServer,
  onGoToConfigurator,
}: ControlPanelWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('console');
  const [commandInput, setCommandInput] = useState('');
  const [addonQuery, setAddonQuery] = useState('');
  const [addonFilter, setAddonFilter] = useState<'all' | 'plugins' | 'mods'>('all');
  const [addonFeedback, setAddonFeedback] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [backupLabel, setBackupLabel] = useState('');
  const [propsSavedMessage, setPropsSavedMessage] = useState('');

  const server = servers.find((s) => s.id === selectedServerId) ?? servers[0];
  const [draftProps, setDraftProps] = useState<ServerProperties>(server.properties);
  const consoleEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (server) {
      setDraftProps(server.properties);
    }
  }, [server?.id]);

  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollTop = consoleEndRef.current.scrollHeight;
    }
  }, [server?.logs.length, activeTab]);

  // Sync draft properties when switching selected server
  const handleServerChange = (nextId: string) => {
    const nextServer = servers.find((s) => s.id === nextId);
    if (nextServer) {
      setDraftProps(nextServer.properties);
    }
    setAddonFeedback(null);
    setPropsSavedMessage('');
    onSelectServer(nextId);
  };

  if (!server) {
    return (
      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h2 className="font-display text-2xl font-bold text-white mb-2">
          No Minecraft containers provisioned yet
        </h2>
        <p className="text-sm text-slate-400 mb-6">
          Configure a Ryzen 9 node to launch your interactive Pterodactyl console and modpack
          installer.
        </p>
        <button
          type="button"
          onClick={onGoToConfigurator}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          Configure First Server
        </button>
      </section>
    );
  }

  const region =
    DATACENTER_REGIONS.find((r) => r.id === server.regionId) ?? DATACENTER_REGIONS[0];
  const software = SERVER_SOFTWARE[server.software];
  const cpu = CPU_TIERS[server.cpuTier];

  const handlePowerAction = (cmd: 'start' | 'restart' | 'stop') => {
    onUpdateServer(executeConsoleCommand(server, cmd));
  };

  const handleRunConsoleCommand = (e: FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    onUpdateServer(executeConsoleCommand(server, commandInput));
    setCommandInput('');
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(server.address);
    } catch {
      // Clipboard fallback in headless environments
    }
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 1800);
  };

  const filteredAddons = CATALOG_ADDONS.filter((addon) => {
    if (addonFilter !== 'all' && addon.ecosystem !== addonFilter) return false;
    if (
      addonQuery.trim() &&
      !addon.name.toLowerCase().includes(addonQuery.trim().toLowerCase()) &&
      !addon.summary.toLowerCase().includes(addonQuery.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleSaveProperties = (e: FormEvent) => {
    e.preventDefault();
    const updated = updateServerProperties(server, draftProps);
    onUpdateServer(updated);
    setDraftProps(updated.properties);
    setPropsSavedMessage('Saved server.properties and queued config reload.');
    setTimeout(() => setPropsSavedMessage(''), 3000);
  };

  const handleCreateBackup = (e: FormEvent) => {
    e.preventDefault();
    const label = backupLabel.trim() || `Manual NVMe Snapshot (${software.name})`;
    const newSnapshot = {
      id: `bkp-${Date.now()}`,
      label,
      createdAt: 'Just now',
      sizeMb: 320 + server.installedAddonIds.length * 18,
    };
    onUpdateServer({
      ...server,
      backups: [newSnapshot, ...server.backups],
      logs: [
        ...server.logs,
        {
          id: `bkp-log-${Date.now()}`,
          timestamp: new Date().toTimeString().slice(0, 8),
          level: 'SYSTEM',
          message: `[Backup] Created off-site snapshot "${label}" (${newSnapshot.sizeMb} MB).`,
        },
      ],
    });
    setBackupLabel('');
  };

  return (
    <section className="min-h-[calc(100vh-140px)] bg-[#0B0D10] py-8">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar: Server Switcher */}
          <aside className="lg:col-span-3 rounded-xl border border-white/10 bg-[#13171D] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-slate-300">
                Active Containers
              </h2>
              <button
                type="button"
                onClick={onGoToConfigurator}
                className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                + New Server
              </button>
            </div>

            <div className="space-y-2">
              {servers.map((srv) => {
                const isSelected = srv.id === server.id;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => handleServerChange(srv.id)}
                    className={`w-full text-left rounded-lg border p-3 transition-colors ${
                      isSelected
                        ? 'border-emerald-500 bg-[#1B232A]'
                        : 'border-white/10 bg-[#0E1217] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white truncate">
                        {srv.name}
                      </span>
                      <span
                        className={`text-xs font-mono shrink-0 ${
                          srv.suspended
                            ? 'text-rose-400'
                            : srv.status === 'running'
                              ? 'text-emerald-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {srv.suspended ? 'Suspended' : srv.status === 'running' ? 'Running' : 'Stopped'}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-400 truncate mt-1">
                      {SERVER_SOFTWARE[srv.software].name} · {srv.ramGb} GB
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-white/10 text-xs text-slate-400 space-y-1.5">
              <p className="font-medium text-slate-300">Active Node Telemetry</p>
              <p className="font-mono">Container: {server.containerId}</p>
              <p className="font-mono">Region: {region.city}</p>
              <p className="font-mono">Silicon: {cpu.architecture}</p>
            </div>
          </aside>

          {/* Main Workspace Viewport */}
          <div className="lg:col-span-9 space-y-6">
            {/* Server Header & Power Controls */}
            <div className="rounded-xl border border-white/10 bg-[#13171D] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                  <span>{region.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {software.name} {software.mcVersion}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    data-testid="panel-server-status"
                    className={
                      server.suspended
                        ? 'text-rose-400 font-semibold'
                        : server.status === 'running'
                          ? 'text-emerald-400 font-semibold'
                          : 'text-amber-400 font-semibold'
                    }
                  >
                    {server.suspended ? 'Suspended' : server.status === 'running' ? 'Online' : 'Offline'}
                  </span>
                </div>
                <h1 className="font-display text-2xl font-bold text-white">{server.name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="font-mono text-xs text-slate-200 bg-[#0B0D10] border border-white/10 rounded px-2.5 py-1">
                    {server.address}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="inline-flex items-center gap-1.5 rounded border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
                  >
                    {copiedAddress ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy IP</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePowerAction('start')}
                  disabled={server.status === 'running' || Boolean(server.suspended)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePowerAction('restart')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1B212B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePowerAction('stop')}
                  disabled={server.status === 'stopped'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-900/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              </div>
            </div>

            {/* Panel Sub-navigation Tabs */}
            <div
              role="tablist"
              aria-label="Server management views"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#13171D] p-1"
            >
              {(
                [
                  { id: 'console', label: 'Console & Metrics' },
                  { id: 'addons', label: 'Mods & Plugins' },
                  { id: 'properties', label: 'server.properties' },
                  { id: 'backups', label: 'Backups & SFTP' },
                ] as { id: PanelTab; label: string }[]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Interactive Console */}
            {activeTab === 'console' && (
              <div className="space-y-5">
                {/* 4-column Tabular Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-white/10 rounded-xl bg-[#13171D] divide-y sm:divide-y-0 sm:divide-x divide-white/10">
                  <div className="p-4">
                    <p className="text-xs text-slate-400">Tick Rate (TPS)</p>
                    <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                      {server.status === 'running' ? `${server.tps.toFixed(1)} / 20.0` : '0.0'}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-slate-400">Memory Heap</p>
                    <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                      {server.ramUsedGb.toFixed(1)} / {server.ramGb} GB
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-slate-400">CPU Load</p>
                    <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                      {server.cpuPercent}%
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-slate-400">Online Players</p>
                    <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                      {server.onlinePlayers.length} / {server.properties.maxPlayers}
                    </p>
                  </div>
                </div>

                {/* Terminal Window */}
                <div className="rounded-xl border border-white/10 bg-[#080A0D] overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-[#13171D]">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                      <Terminal className="w-4 h-4 text-emerald-400" />
                      <span>Interactive Server Console</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {['tps', 'list', 'spark', 'help', 'clear'].map((quick) => (
                        <button
                          key={quick}
                          type="button"
                          onClick={() => onUpdateServer(executeConsoleCommand(server, quick))}
                          className="rounded border border-white/10 bg-[#0B0D10] px-2.5 py-1 font-mono text-xs text-slate-300 hover:border-emerald-500 hover:text-white transition-colors"
                        >
                          {quick}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div
                    ref={consoleEndRef}
                    data-testid="console-output"
                    className="h-72 overflow-y-auto p-4 font-mono text-xs space-y-1.5"
                  >
                    {server.logs.length === 0 ? (
                      <p className="text-slate-500">
                        Console cleared. Enter a command below (try &quot;tps&quot;, &quot;list&quot;,
                        or &quot;help&quot;).
                      </p>
                    ) : (
                      server.logs.map((line) => (
                        <div key={line.id} className="leading-relaxed break-words">
                          <span className="text-slate-500">[{line.timestamp}] </span>
                          <span
                            className={
                              line.level === 'WARN'
                                ? 'text-amber-400'
                                : line.level === 'SYSTEM'
                                  ? 'text-emerald-400'
                                  : line.level === 'CMD'
                                    ? 'text-sky-300'
                                    : 'text-slate-300'
                            }
                          >
                            [{line.level}] {line.message}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={handleRunConsoleCommand}
                    className="flex items-center gap-2 border-t border-white/10 bg-[#0E1116] p-3"
                  >
                    <label htmlFor="console-cmd-input" className="sr-only">
                      Server console command
                    </label>
                    <input
                      id="console-cmd-input"
                      type="text"
                      value={commandInput}
                      onChange={(e) => setCommandInput(e.target.value)}
                      placeholder="Type a server command (e.g. tps, list, say Welcome)..."
                      className="flex-1 bg-transparent px-2 py-1.5 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                    >
                      Send Command
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Tab 2: Modrinth & CurseForge Installer */}
            {activeTab === 'addons' && (
              <div className="rounded-xl border border-white/10 bg-[#13171D] p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      Modrinth, CurseForge & Hangar Installer
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Running {software.name} ({software.ecosystem} ecosystem) ·{' '}
                      {server.installedAddonIds.length} installed
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        aria-label="Search mods and plugins"
                        value={addonQuery}
                        onChange={(e) => setAddonQuery(e.target.value)}
                        placeholder="Search addons..."
                        className="rounded-lg border border-white/15 bg-[#0B0D10] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div className="inline-flex rounded-lg border border-white/10 bg-[#0B0D10] p-0.5">
                      {(['all', 'plugins', 'mods'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setAddonFilter(f)}
                          className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                            addonFilter === f
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {addonFeedback && (
                  <div
                    role="status"
                    className={`rounded-lg border px-4 py-2.5 text-xs ${
                      addonFeedback.isError
                        ? 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                        : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                    }`}
                  >
                    {addonFeedback.text}
                  </div>
                )}

                <div className="divide-y divide-white/10 border-t border-white/10">
                  {filteredAddons.map((addon) => {
                    const installed = server.installedAddonIds.includes(addon.id);
                    const compatible = addon.ecosystem === software.ecosystem;
                    return (
                      <div
                        key={addon.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span>{addon.source}</span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">{addon.ecosystem}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">v{addon.version}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{addon.downloads} downloads</span>
                          </div>
                          <p className="text-sm font-semibold text-white mt-0.5">{addon.name}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{addon.summary}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const res = toggleServerAddon(server, addon);
                            onUpdateServer(res.server);
                            setAddonFeedback({
                              text: res.message,
                              isError: res.incompatible,
                            });
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            installed
                              ? 'border border-rose-500/40 bg-rose-950/30 text-rose-200 hover:bg-rose-900/50'
                              : compatible
                                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                : 'border border-white/10 bg-[#0B0D10] text-slate-400 hover:text-white'
                          }`}
                        >
                          {installed ? (
                            <>
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Uninstall</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>{compatible ? 'Install' : 'Check Compatibility'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab 3: server.properties Editor */}
            {activeTab === 'properties' && (
              <form
                onSubmit={handleSaveProperties}
                className="rounded-xl border border-white/10 bg-[#13171D] p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      server.properties
                    </h3>
                    <p className="text-xs text-slate-400">
                      Modify core world rules and tick distances stored in /home/container/server.properties.
                    </p>
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors"
                  >
                    Save Configuration
                  </button>
                </div>

                {propsSavedMessage && (
                  <p role="status" className="text-xs font-medium text-emerald-400">
                    {propsSavedMessage}
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="md:col-span-2">
                    <label htmlFor="prop-motd" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Server MOTD (motd)
                    </label>
                    <input
                      id="prop-motd"
                      type="text"
                      value={draftProps.motd}
                      onChange={(e) => setDraftProps({ ...draftProps, motd: e.target.value })}
                      className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2 text-sm font-mono text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prop-difficulty"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Difficulty
                    </label>
                    <select
                      id="prop-difficulty"
                      value={draftProps.difficulty}
                      onChange={(e) =>
                        setDraftProps({
                          ...draftProps,
                          difficulty: e.target.value as ServerProperties['difficulty'],
                        })
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="peaceful">Peaceful</option>
                      <option value="easy">Easy</option>
                      <option value="normal">Normal</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="prop-max-players"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Max Players (max-players)
                    </label>
                    <input
                      id="prop-max-players"
                      type="number"
                      min={1}
                      max={500}
                      value={draftProps.maxPlayers}
                      onChange={(e) =>
                        setDraftProps({
                          ...draftProps,
                          maxPlayers: Number(e.target.value) || 20,
                        })
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2 text-sm font-mono text-white tabular-nums focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prop-view-distance"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      View Distance (chunks)
                    </label>
                    <input
                      id="prop-view-distance"
                      type="number"
                      min={4}
                      max={32}
                      value={draftProps.viewDistance}
                      onChange={(e) =>
                        setDraftProps({
                          ...draftProps,
                          viewDistance: Number(e.target.value) || 10,
                        })
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2 text-sm font-mono text-white tabular-nums focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prop-sim-distance"
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Simulation Distance (chunks)
                    </label>
                    <input
                      id="prop-sim-distance"
                      type="number"
                      min={4}
                      max={16}
                      value={draftProps.simulationDistance}
                      onChange={(e) =>
                        setDraftProps({
                          ...draftProps,
                          simulationDistance: Number(e.target.value) || 8,
                        })
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2 text-sm font-mono text-white tabular-nums focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  {(
                    [
                      { key: 'pvp', label: 'Enable PvP' },
                      { key: 'onlineMode', label: 'Mojang Auth (online-mode)' },
                      { key: 'whiteList', label: 'Enforce Whitelist' },
                    ] as { key: 'pvp' | 'onlineMode' | 'whiteList'; label: string }[]
                  ).map((flag) => (
                    <label
                      key={flag.key}
                      className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B0D10] px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={draftProps[flag.key]}
                        onChange={(e) =>
                          setDraftProps({ ...draftProps, [flag.key]: e.target.checked })
                        }
                        className="h-4 w-4 accent-emerald-600"
                      />
                      <span>{flag.label}</span>
                    </label>
                  ))}
                </div>
              </form>
            )}

            {/* Tab 4: Backups & SFTP */}
            {activeTab === 'backups' && (
              <div className="space-y-6">
                <div className="rounded-xl border border-white/10 bg-[#13171D] p-6">
                  <h3 className="font-display text-lg font-semibold text-white mb-1">
                    NVMe World Snapshots
                  </h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Create point-in-time compressed snapshots stored on an isolated off-site volume.
                  </p>

                  <form onSubmit={handleCreateBackup} className="flex flex-col sm:flex-row gap-3 mb-6">
                    <label htmlFor="backup-label-input" className="sr-only">
                      Backup snapshot label
                    </label>
                    <input
                      id="backup-label-input"
                      type="text"
                      value={backupLabel}
                      onChange={(e) => setBackupLabel(e.target.value)}
                      placeholder="Snapshot label (e.g. Pre-Nether Reset)"
                      className="flex-1 rounded-lg border border-white/15 bg-[#0B0D10] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                    >
                      Create Snapshot
                    </button>
                  </form>

                  <div className="divide-y divide-white/10 border-t border-white/10">
                    {server.backups.map((bkp) => (
                      <div
                        key={bkp.id}
                        className="py-3.5 flex items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <p className="font-medium text-white">{bkp.label}</p>
                          <p className="font-mono text-slate-400 mt-0.5 tabular-nums">
                            {bkp.createdAt} · {bkp.sizeMb} MB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateServer({
                              ...server,
                              logs: [
                                ...server.logs,
                                {
                                  id: `restore-${Date.now()}`,
                                  timestamp: new Date().toTimeString().slice(0, 8),
                                  level: 'SYSTEM',
                                  message: `[Backup] Restored snapshot "${bkp.label}" cleanly to ${server.nvmeStorageGb} GB NVMe volume.`,
                                },
                              ],
                            })
                          }
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/5 transition-colors"
                        >
                          Restore
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#13171D] p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <HardDrive className="w-4 h-4 text-emerald-400" />
                    <h3 className="font-display text-base font-semibold text-white">
                      Direct SFTP Access
                    </h3>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <dt className="text-slate-400">SFTP Endpoint</dt>
                      <dd className="font-mono text-slate-200 mt-1">
                        sftp://{region.code.toLowerCase()}.basalthost.net:2022
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Username</dt>
                      <dd className="font-mono text-slate-200 mt-1">{server.containerId}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Storage Quota</dt>
                      <dd className="font-mono text-slate-200 mt-1 tabular-nums">
                        {server.nvmeStorageGb} GB PCIe NVMe
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
