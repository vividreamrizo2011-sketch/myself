import { useEffect, useState } from 'react';
import { TopBar, AppView } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { ServerConfigurator } from './components/ServerConfigurator';
import { HardwareAndSoftwareSection } from './components/HardwareAndSoftwareSection';
import { ControlPanelWorkspace } from './components/ControlPanelWorkspace';
import { AdminPanelWorkspace } from './components/AdminPanelWorkspace';
import { AuthGatePanel, SessionUser } from './components/AuthGatePanel';
import { Footer } from './components/Footer';
import {
  BARE_METAL_NODES,
  BareMetalNode,
  ModpackPreset,
  PROMO_COUPONS,
  PromoCoupon,
} from './lib/hostingData';
import {
  AdminAuditEntry,
  createProvisionedServer,
  createSeedServers,
  deleteManagedServer,
  DeploymentInput,
  executeConsoleCommand,
  ManagedServer,
  resizeServerRam,
  ServerConfig,
  toggleServerSuspension,
} from './lib/hostingLogic';

const SERVERS_STORAGE_KEY = 'basalthost_servers_v1';

function loadInitialServers(): ManagedServer[] {
  try {
    const raw = window.localStorage.getItem(SERVERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to seed servers
  }
  return createSeedServers();
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view');
    if (v === 'panel') return 'panel';
    if (v === 'admin') return 'admin';
    if (v === 'auth') return 'auth';
    return 'landing';
  });

  // Session token & user kept strictly in React memory (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);

  const [servers, setServers] = useState<ManagedServer[]>(loadInitialServers);
  const [selectedServerId, setSelectedServerId] = useState<string>(
    () => loadInitialServers()[0]?.id ?? ''
  );
  const [coupons, setCoupons] = useState<Record<string, PromoCoupon>>(PROMO_COUPONS);
  const [nodes, setNodes] = useState<BareMetalNode[]>(BARE_METAL_NODES);
  const [auditLog, setAuditLog] = useState<AdminAuditEntry[]>([]);

  const [config, setConfig] = useState<ServerConfig>({
    ramGb: 8,
    cpuTier: 'ryzen-7950x',
    regionId: 'us-east',
    software: 'paper',
    modpack: 'smp-paper',
    billingCycle: 'monthly',
    dedicatedIp: false,
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(SERVERS_STORAGE_KEY, JSON.stringify(servers));
    } catch {
      // Ignore storage quota issues
    }
  }, [servers]);

  // Load public coupons on initial mount
  useEffect(() => {
    fetch('/api/coupons')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.coupons) {
          setCoupons(data.coupons);
        }
      })
      .catch(() => {
        // Keep default fallback coupons if server unreachable
      });
  }, []);

  // Load protected admin state whenever an admin session token is active
  useEffect(() => {
    if (!authToken || currentUser?.role !== 'admin') return;
    fetch('/api/admin/state', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.coupons) setCoupons(data.coupons);
        if (data?.nodes) setNodes(data.nodes);
        if (data?.auditLog) setAuditLog(data.auditLog);
      })
      .catch(() => {
        // Ignore transient network errors
      });
  }, [authToken, currentUser?.role]);

  const recordServerAudit = async (action: string, target: string) => {
    if (!authToken || currentUser?.role !== 'admin') return;
    try {
      const res = await fetch('/api/admin/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ action, target }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.auditLog) setAuditLog(data.auditLog);
      }
    } catch {
      // Ignore transient errors
    }
  };

  const handleNavigateView = (view: AppView, anchorId?: string) => {
    setActiveView(view);
    if (view === 'landing' && anchorId) {
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAuthenticated = (token: string, user: SessionUser) => {
    setAuthToken(token);
    setCurrentUser(user);
    if (user.role === 'admin' && activeView === 'admin') {
      return;
    }
    if (activeView === 'auth') {
      handleNavigateView(user.role === 'admin' ? 'admin' : 'panel');
    }
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setAuditLog([]);
    if (activeView === 'admin') {
      handleNavigateView('landing');
    }
  };

  const handleDeployServer = (cfg: ServerConfig, input: DeploymentInput): string => {
    const provisioned = createProvisionedServer(cfg, input);
    setServers((prev) => [provisioned, ...prev]);
    setSelectedServerId(provisioned.id);
    return provisioned.id;
  };

  const handleUpdateServer = (updated: ManagedServer) => {
    setServers((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleApplyModpackPreset = (preset: ModpackPreset) => {
    setConfig((prev) => ({
      ...prev,
      modpack: preset.id,
      software: preset.loader,
      ramGb: preset.recommendedRamGb,
      cpuTier: preset.recommendedCpu,
    }));
    handleNavigateView('landing', 'configurator');
  };

  const handleAdminTogglePower = (serverId: string, cmd: 'start' | 'stop') => {
    if (!authToken || currentUser?.role !== 'admin') return;
    const target = servers.find((s) => s.id === serverId);
    if (!target) return;
    handleUpdateServer(executeConsoleCommand(target, cmd));
    void recordServerAudit(cmd === 'start' ? 'Started container' : 'Stopped container', target.name);
  };

  const handleAdminToggleSuspend = (serverId: string) => {
    if (!authToken || currentUser?.role !== 'admin') return;
    const target = servers.find((s) => s.id === serverId);
    if (!target) return;
    const updated = toggleServerSuspension(target);
    handleUpdateServer(updated);
    void recordServerAudit(
      updated.suspended ? 'Suspended container' : 'Unsuspended container',
      target.name
    );
  };

  const handleAdminResizeRam = (serverId: string, ramGb: number) => {
    if (!authToken || currentUser?.role !== 'admin') return;
    const target = servers.find((s) => s.id === serverId);
    if (!target) return;
    const updated = resizeServerRam(target, ramGb);
    handleUpdateServer(updated);
    void recordServerAudit('Resized RAM allocation', `${target.name} -> ${updated.ramGb} GB`);
  };

  const handleAdminDeleteServer = (serverId: string) => {
    if (!authToken || currentUser?.role !== 'admin') return;
    const target = servers.find((s) => s.id === serverId);
    setServers((prev) => {
      const next = deleteManagedServer(prev, serverId);
      if (selectedServerId === serverId) {
        setSelectedServerId(next[0]?.id ?? '');
      }
      return next;
    });
    if (target) {
      void recordServerAudit('Deleted container', `${target.name} (${target.containerId})`);
    }
  };

  const handleAdminToggleNode = async (nodeId: string) => {
    if (!authToken || currentUser?.role !== 'admin') return;
    try {
      const res = await fetch(`/api/admin/nodes/${encodeURIComponent(nodeId)}/maintenance`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.nodes) setNodes(data.nodes);
        if (data.auditLog) setAuditLog(data.auditLog);
      }
    } catch {
      // Ignore transient errors
    }
  };

  const handleAdminCreateCoupon = async (input: {
    code: string;
    discountPercent: number;
    description: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!authToken || currentUser?.role !== 'admin') {
      return { ok: false, error: 'Admin authentication required.' };
    }
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to create coupon.' };
      }
      if (data.coupons) setCoupons(data.coupons);
      if (data.auditLog) setAuditLog(data.auditLog);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while creating coupon.' };
    }
  };

  const handleAdminToggleCoupon = async (code: string) => {
    if (!authToken || currentUser?.role !== 'admin') return;
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(code)}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.coupons) setCoupons(data.coupons);
        if (data.auditLog) setAuditLog(data.auditLog);
      }
    } catch {
      // Ignore transient errors
    }
  };

  const isAdminAuthenticated = Boolean(authToken && currentUser?.role === 'admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D10] text-[#F1F5F9]">
      <TopBar
        activeView={activeView}
        currentUser={currentUser}
        onNavigateView={handleNavigateView}
      />

      <main className="flex-1">
        {activeView === 'landing' && (
          <>
            <HeroSection
              onConfigureClick={() => handleNavigateView('landing', 'configurator')}
              onOpenPanelClick={() => handleNavigateView('panel')}
            />
            <ServerConfigurator
              config={config}
              coupons={coupons}
              onChangeConfig={setConfig}
              onDeployServer={handleDeployServer}
              onOpenControlPanel={(serverId) => {
                setSelectedServerId(serverId);
                handleNavigateView('panel');
              }}
            />
            <HardwareAndSoftwareSection onApplyModpackPreset={handleApplyModpackPreset} />
          </>
        )}

        {activeView === 'panel' && (
          <ControlPanelWorkspace
            servers={servers}
            selectedServerId={selectedServerId}
            onSelectServer={setSelectedServerId}
            onUpdateServer={handleUpdateServer}
            onGoToConfigurator={() => handleNavigateView('landing', 'configurator')}
          />
        )}

        {activeView === 'auth' && (
          <AuthGatePanel
            mode="account"
            currentUser={currentUser}
            onAuthenticated={handleAuthenticated}
            onSignOut={handleSignOut}
            onGoToControlPanel={() => handleNavigateView('panel')}
            onGoToAdmin={() => handleNavigateView('admin')}
          />
        )}

        {activeView === 'admin' &&
          (isAdminAuthenticated ? (
            <AdminPanelWorkspace
              servers={servers}
              nodes={nodes}
              coupons={coupons}
              auditLog={auditLog}
              onToggleServerPower={handleAdminTogglePower}
              onToggleSuspendServer={handleAdminToggleSuspend}
              onResizeServerRam={handleAdminResizeRam}
              onDeleteServer={handleAdminDeleteServer}
              onInspectServerInPanel={(serverId) => {
                setSelectedServerId(serverId);
                handleNavigateView('panel');
              }}
              onToggleNodeMaintenance={(id) => void handleAdminToggleNode(id)}
              onCreateCoupon={handleAdminCreateCoupon}
              onToggleCoupon={(code) => void handleAdminToggleCoupon(code)}
              onLockAdmin={handleSignOut}
            />
          ) : (
            <AuthGatePanel
              mode="admin"
              currentUser={currentUser}
              onAuthenticated={handleAuthenticated}
              onSignOut={handleSignOut}
              onGoToControlPanel={() => handleNavigateView('panel')}
              onGoToAdmin={() => handleNavigateView('admin')}
            />
          ))}
      </main>

      <Footer onNavigateView={handleNavigateView} />
    </div>
  );
}
