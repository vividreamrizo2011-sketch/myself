import { FormEvent, useState } from 'react';
import {
  Lock,
  PauseCircle,
  Play,
  Plus,
  Search,
  Server,
  ShieldAlert,
  Square,
  Trash2,
} from 'lucide-react';
import {
  BareMetalNode,
  CPU_TIERS,
  DATACENTER_REGIONS,
  PromoCoupon,
  RAM_OPTIONS_GB,
  SERVER_SOFTWARE,
} from '../lib/hostingData';
import {
  AdminAuditEntry,
  computeFleetMetrics,
  ManagedServer,
} from '../lib/hostingLogic';

interface AdminPanelWorkspaceProps {
  servers: ManagedServer[];
  nodes: BareMetalNode[];
  coupons: Record<string, PromoCoupon>;
  auditLog: AdminAuditEntry[];
  onToggleServerPower: (serverId: string, cmd: 'start' | 'stop') => void;
  onToggleSuspendServer: (serverId: string) => void;
  onResizeServerRam: (serverId: string, ramGb: number) => void;
  onDeleteServer: (serverId: string) => void;
  onInspectServerInPanel: (serverId: string) => void;
  onToggleNodeMaintenance: (nodeId: string) => void;
  onCreateCoupon: (input: {
    code: string;
    discountPercent: number;
    description: string;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  onToggleCoupon: (code: string) => void;
  onLockAdmin: () => void;
}

type AdminTab = 'containers' | 'nodes' | 'coupons' | 'audit';

export function AdminPanelWorkspace({
  servers,
  nodes,
  coupons,
  auditLog,
  onToggleServerPower,
  onToggleSuspendServer,
  onResizeServerRam,
  onDeleteServer,
  onInspectServerInPanel,
  onToggleNodeMaintenance,
  onCreateCoupon,
  onToggleCoupon,
  onLockAdmin,
}: AdminPanelWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('containers');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'running' | 'stopped' | 'suspended'>('all');

  const [newCode, setNewCode] = useState('');
  const [newDiscount, setNewDiscount] = useState(30);
  const [newDescription, setNewDescription] = useState('');
  const [couponFormError, setCouponFormError] = useState<string | null>(null);
  const [couponCreatedNotice, setCouponCreatedNotice] = useState<string | null>(null);

  const metrics = computeFleetMetrics(servers);
  const couponList = Object.values(coupons);

  const filteredServers = servers.filter((srv) => {
    if (statusFilter === 'running' && (srv.status !== 'running' || srv.suspended)) return false;
    if (statusFilter === 'stopped' && (srv.status !== 'stopped' || srv.suspended)) return false;
    if (statusFilter === 'suspended' && !srv.suspended) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        srv.name.toLowerCase().includes(q) ||
        srv.address.toLowerCase().includes(q) ||
        srv.containerId.toLowerCase().includes(q) ||
        (srv.ownerEmail ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCouponSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCouponCreatedNotice(null);
    const res = await onCreateCoupon({
      code: newCode,
      discountPercent: newDiscount,
      description: newDescription,
    });
    if (!res.ok) {
      setCouponFormError(res.error);
      return;
    }
    setCouponFormError(null);
    setCouponCreatedNotice(`Created coupon ${newCode.trim().toUpperCase()} (${newDiscount}% off).`);
    setNewCode('');
    setNewDescription('');
  };

  return (
    <section className="min-h-[calc(100vh-140px)] bg-[#0B0D10] py-8 lg:py-10">
      <div className="mx-auto max-w-7xl px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-400 mb-1">
              BasaltHost Infrastructure Administration
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Fleet, Node & Billing Admin
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start">
            <div
              role="tablist"
              aria-label="Admin sections"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#13171D] p-1"
            >
              {(
                [
                  { id: 'containers', label: 'Fleet Containers' },
                  { id: 'nodes', label: 'Bare-Metal Nodes' },
                  { id: 'coupons', label: 'Promo Coupons' },
                  { id: 'audit', label: 'Audit Log' },
                ] as { id: AdminTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onLockAdmin}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#13171D] px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Admin</span>
            </button>
          </div>
        </div>

        {/* 4-Column Fleet KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/10 rounded-xl bg-[#13171D] divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          <div className="p-5">
            <p className="text-xs text-slate-400">Provisioned Containers</p>
            <p
              data-testid="admin-kpi-containers"
              className="font-mono text-xl font-semibold text-white tabular-nums mt-1"
            >
              {metrics.runningServers} running / {metrics.totalServers} total
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-400">Allocated DDR5 Memory</p>
            <p className="font-mono text-xl font-semibold text-white tabular-nums mt-1">
              {metrics.allocatedRamGb} GB
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-400">Concurrent Players</p>
            <p className="font-mono text-xl font-semibold text-white tabular-nums mt-1">
              {metrics.totalOnlinePlayers} online
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-400">Estimated Fleet MRR</p>
            <p className="font-mono text-xl font-semibold text-emerald-400 tabular-nums mt-1">
              ${metrics.estimatedMrr.toFixed(2)} / mo
            </p>
          </div>
        </div>

        {/* Tab 1: Fleet Containers */}
        {activeTab === 'containers' && (
          <div className="rounded-xl border border-white/10 bg-[#13171D] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Filter containers"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search server name, subdomain, email, or container ID..."
                  className="w-full rounded-lg border border-white/15 bg-[#0B0D10] pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B0D10] p-1 self-start">
                {(['all', 'running', 'stopped', 'suspended'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                      statusFilter === status
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredServers.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-300">No containers match your current filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                  className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/5"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                      <th className="py-3 px-4">Server & Endpoint</th>
                      <th className="py-3 px-4">Node / Runtime</th>
                      <th className="py-3 px-4">RAM Allocation</th>
                      <th className="py-3 px-4">State</th>
                      <th className="py-3 px-4 text-right">Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    {filteredServers.map((srv) => {
                      const region =
                        DATACENTER_REGIONS.find((r) => r.id === srv.regionId) ??
                        DATACENTER_REGIONS[0];
                      const stateLabel = srv.suspended
                        ? 'Suspended'
                        : srv.status === 'running'
                          ? 'Running'
                          : 'Stopped';
                      const stateClass = srv.suspended
                        ? 'text-rose-400'
                        : srv.status === 'running'
                          ? 'text-emerald-400'
                          : 'text-amber-400';

                      return (
                        <tr key={srv.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-white">{srv.name}</p>
                            <p className="font-mono text-slate-400 mt-0.5">{srv.address}</p>
                            {srv.ownerEmail && (
                              <p className="text-slate-500 mt-0.5">{srv.ownerEmail}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="text-slate-200">
                              {region.code} · {SERVER_SOFTWARE[srv.software].name}
                            </p>
                            <p className="font-mono text-slate-400 mt-0.5">{srv.containerId}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <label htmlFor={`ram-resize-${srv.id}`} className="sr-only">
                              Resize RAM for {srv.name}
                            </label>
                            <select
                              id={`ram-resize-${srv.id}`}
                              value={srv.ramGb}
                              onChange={(e) =>
                                onResizeServerRam(srv.id, Number(e.target.value))
                              }
                              className="rounded border border-white/15 bg-[#0B0D10] px-2.5 py-1.5 font-mono text-xs text-white tabular-nums focus:border-emerald-500 focus:outline-none"
                            >
                              {RAM_OPTIONS_GB.map((gb) => (
                                <option key={gb} value={gb}>
                                  {gb} GB RAM
                                </option>
                              ))}
                            </select>
                            <p className="font-mono text-slate-400 mt-1 tabular-nums">
                              {srv.nvmeStorageGb} GB NVMe
                            </p>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold whitespace-nowrap">
                            <span className={stateClass}>{stateLabel}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-2">
                              {srv.status === 'running' ? (
                                <button
                                  type="button"
                                  aria-label={`Stop ${srv.name}`}
                                  onClick={() => onToggleServerPower(srv.id, 'stop')}
                                  className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1.5 text-slate-200 hover:bg-white/5 whitespace-nowrap"
                                >
                                  <Square className="w-3 h-3" />
                                  <span>Stop</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Start ${srv.name}`}
                                  disabled={Boolean(srv.suspended)}
                                  onClick={() => onToggleServerPower(srv.id, 'start')}
                                  className="inline-flex items-center gap-1 rounded border border-emerald-500/40 px-2.5 py-1.5 text-emerald-300 hover:bg-emerald-950/40 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                                >
                                  <Play className="w-3 h-3" />
                                  <span>Start</span>
                                </button>
                              )}

                              <button
                                type="button"
                                aria-label={`${srv.suspended ? 'Unsuspend' : 'Suspend'} ${srv.name}`}
                                onClick={() => onToggleSuspendServer(srv.id)}
                                className="inline-flex items-center gap-1 rounded border border-amber-500/40 px-2.5 py-1.5 text-amber-300 hover:bg-amber-950/30 whitespace-nowrap"
                              >
                                <PauseCircle className="w-3 h-3" />
                                <span>{srv.suspended ? 'Unsuspend' : 'Suspend'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onInspectServerInPanel(srv.id)}
                                className="rounded border border-white/15 bg-[#1B212B] px-2.5 py-1.5 font-medium text-white hover:border-emerald-500 whitespace-nowrap"
                              >
                                Console
                              </button>

                              <button
                                type="button"
                                aria-label={`Delete ${srv.name}`}
                                onClick={() => onDeleteServer(srv.id)}
                                className="inline-flex items-center justify-center rounded border border-rose-500/40 p-1.5 text-rose-300 hover:bg-rose-950/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Bare-Metal Nodes */}
        {activeTab === 'nodes' && (
          <div className="rounded-xl border border-white/10 bg-[#13171D] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                    <th className="py-3.5 px-5">Node Hostname</th>
                    <th className="py-3.5 px-5">Silicon & Region</th>
                    <th className="py-3.5 px-5">Memory Usage</th>
                    <th className="py-3.5 px-5">Subnet & Storage</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-xs">
                  {nodes.map((node) => {
                    const region =
                      DATACENTER_REGIONS.find((r) => r.id === node.regionId) ??
                      DATACENTER_REGIONS[0];
                    const cpu = CPU_TIERS[node.cpuTier];
                    const nodeContainers = servers.filter((s) => s.regionId === node.regionId);
                    const usedRam = nodeContainers.reduce((acc, s) => acc + s.ramGb, 0);
                    return (
                      <tr key={node.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-2 font-mono font-semibold text-white">
                            <Server className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>{node.hostname}</span>
                          </div>
                          <p className="text-slate-400 mt-0.5 tabular-nums">
                            {nodeContainers.length} container(s) assigned
                          </p>
                        </td>
                        <td className="py-4 px-5">
                          <p className="text-white">{cpu.architecture}</p>
                          <p className="text-slate-400 mt-0.5">
                            {region.city} ({region.code})
                          </p>
                        </td>
                        <td className="py-4 px-5 font-mono tabular-nums text-slate-200">
                          {usedRam} / {node.totalRamGb} GB DDR5
                        </td>
                        <td className="py-4 px-5 font-mono text-slate-300 tabular-nums">
                          <p>{node.ipSubnet}</p>
                          <p className="text-slate-400 mt-0.5">{node.totalNvmeGb} GB NVMe</p>
                        </td>
                        <td className="py-4 px-5 font-mono font-semibold">
                          <span
                            className={
                              node.status === 'online' ? 'text-emerald-400' : 'text-amber-400'
                            }
                          >
                            {node.status === 'online' ? 'Online' : 'Maintenance'}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => onToggleNodeMaintenance(node.id)}
                            className="rounded-lg border border-white/15 bg-[#1B212B] px-3 py-1.5 text-xs font-medium text-white hover:border-emerald-500 transition-colors whitespace-nowrap"
                          >
                            {node.status === 'online' ? 'Set Maintenance' : 'Restore Online'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Promo Coupons */}
        {activeTab === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Create Coupon Form */}
            <form
              onSubmit={handleCouponSubmit}
              className="lg:col-span-4 rounded-xl border border-white/10 bg-[#13171D] p-5 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                <h2 className="font-display text-base font-semibold text-white">
                  Create Promo Coupon
                </h2>
              </div>

              <div>
                <label htmlFor="admin-coupon-code" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Coupon Code
                </label>
                <input
                  id="admin-coupon-code"
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="VIP40"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3 py-2 text-xs font-mono uppercase text-white placeholder:normal-case placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-coupon-pct" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Discount Percentage (5% – 100%)
                </label>
                <input
                  id="admin-coupon-pct"
                  type="number"
                  min={5}
                  max={100}
                  value={newDiscount}
                  onChange={(e) => setNewDiscount(Number(e.target.value) || 10)}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3 py-2 text-xs font-mono text-white tabular-nums focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-coupon-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Description
                </label>
                <input
                  id="admin-coupon-desc"
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Creator partner discount"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0D10] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {couponFormError && (
                <p role="alert" className="text-xs text-rose-400">
                  {couponFormError}
                </p>
              )}
              {couponCreatedNotice && (
                <p role="status" className="text-xs text-emerald-400">
                  {couponCreatedNotice}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors"
              >
                Create Coupon
              </button>
            </form>

            {/* Existing Coupons Table */}
            <div className="lg:col-span-8 rounded-xl border border-white/10 bg-[#13171D] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                      <th className="py-3.5 px-5">Code</th>
                      <th className="py-3.5 px-5">Discount</th>
                      <th className="py-3.5 px-5">Description</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Toggle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    {couponList.map((c) => (
                      <tr key={c.code} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-5 font-mono font-semibold text-white">
                          {c.code}
                        </td>
                        <td className="py-3.5 px-5 font-mono text-emerald-400 tabular-nums">
                          {c.discountPercent}% off
                        </td>
                        <td className="py-3.5 px-5 text-slate-300">{c.description}</td>
                        <td className="py-3.5 px-5 font-mono">
                          <span className={c.isActive ? 'text-emerald-400' : 'text-amber-400'}>
                            {c.isActive ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => onToggleCoupon(c.code)}
                            className="rounded-lg border border-white/15 bg-[#1B212B] px-3 py-1.5 text-xs font-medium text-white hover:border-emerald-500 transition-colors whitespace-nowrap"
                          >
                            {c.isActive ? 'Pause' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Audit Log */}
        {activeTab === 'audit' && (
          <div className="rounded-xl border border-white/10 bg-[#13171D] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Infrastructure & Provisioning Audit Log
              </h2>
            </div>
            <div className="divide-y divide-white/10 text-xs">
              {auditLog.map((entry) => (
                <div
                  key={entry.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-semibold text-white">{entry.action}</span>
                    <span className="text-slate-400"> · {entry.target}</span>
                  </div>
                  <div className="font-mono text-slate-400 tabular-nums shrink-0">
                    {entry.actor} · {entry.timestamp}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
