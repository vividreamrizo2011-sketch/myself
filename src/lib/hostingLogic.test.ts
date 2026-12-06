import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateServerPricing,
  computeFleetMetrics,
  createPromoCoupon,
  createProvisionedServer,
  createSeedServers,
  deleteManagedServer,
  executeConsoleCommand,
  resizeServerRam,
  toggleNodeMaintenance,
  togglePromoCoupon,
  toggleServerAddon,
  toggleServerSuspension,
  updateServerProperties,
  validateCouponCode,
  validateDeploymentForm,
} from './hostingLogic';
import { BARE_METAL_NODES, CATALOG_ADDONS, PROMO_COUPONS } from './hostingData';

test('calculateServerPricing computes discounts, threads, and NVMe quota accurately', () => {
  const monthly = calculateServerPricing({
    ramGb: 8,
    cpuTier: 'ryzen-7950x',
    regionId: 'us-east',
    software: 'paper',
    modpack: 'smp-paper',
    billingCycle: 'monthly',
    dedicatedIp: false,
  });

  assert.equal(monthly.baseMonthly, 20);
  assert.equal(monthly.effectiveMonthly, 20);
  assert.equal(monthly.totalBilled, 20);
  assert.equal(monthly.nvmeStorageGb, 105);

  const annualExtreme = calculateServerPricing({
    ramGb: 16,
    cpuTier: 'ryzen-9950x3d',
    regionId: 'eu-central',
    software: 'neoforge',
    modpack: 'atm10',
    billingCycle: 'annual',
    dedicatedIp: true,
  });

  // 16 * 3.75 = 60 * 0.8 = 48 + 3 = 51/mo -> 612/yr
  assert.equal(annualExtreme.discountPercent, 20);
  assert.equal(annualExtreme.effectiveMonthly, 51);
  assert.equal(annualExtreme.totalBilled, 612);
  assert.equal(annualExtreme.backupSlots, 6);
});

test('validateDeploymentForm rejects invalid subdomain/email and warns on under-allocated RAM', () => {
  const invalid = validateDeploymentForm(
    {
      ramGb: 4,
      cpuTier: 'ryzen-7950x',
      regionId: 'us-east',
      software: 'neoforge',
      modpack: 'atm10',
      billingCycle: 'monthly',
      dedicatedIp: false,
    },
    {
      serverName: 'Hi',
      subdomain: 'BAD SUB!',
      ownerEmail: 'not-an-email',
    }
  );

  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.serverName);
  assert.ok(invalid.errors.subdomain);
  assert.ok(invalid.errors.ownerEmail);
  assert.match(invalid.ramWarning ?? '', /at least 10 GB RAM/);

  const valid = validateDeploymentForm(
    {
      ramGb: 12,
      cpuTier: 'ryzen-9950x3d',
      regionId: 'us-east',
      software: 'neoforge',
      modpack: 'atm10',
      billingCycle: 'monthly',
      dedicatedIp: false,
    },
    {
      serverName: 'Forge Citadel',
      subdomain: 'forge-citadel',
      ownerEmail: 'ops@example.com',
    }
  );

  assert.equal(valid.valid, true);
  assert.equal(valid.ramWarning, undefined);
});

test('executeConsoleCommand handles power transitions, tps, say, and clear', () => {
  const [server] = createSeedServers();
  const afterTps = executeConsoleCommand(server, 'tps');
  assert.match(afterTps.logs.at(-1)?.message ?? '', /20\.0, 20\.0, 20\.0/);

  const stopped = executeConsoleCommand(afterTps, 'stop');
  assert.equal(stopped.status, 'stopped');
  assert.equal(stopped.tps, 0);
  assert.equal(stopped.onlinePlayers.length, 0);

  const blockedSay = executeConsoleCommand(stopped, 'say hello');
  assert.match(blockedSay.logs.at(-1)?.message ?? '', /Server is stopped/);

  const restarted = executeConsoleCommand(blockedSay, 'start');
  assert.equal(restarted.status, 'running');
  assert.equal(restarted.tps, 20.0);

  const cleared = executeConsoleCommand(restarted, 'clear');
  assert.equal(cleared.logs.length, 0);
});

test('toggleServerAddon enforces ecosystem compatibility and updates installed list', () => {
  const [, paperServer] = createSeedServers();
  const mod = CATALOG_ADDONS.find((a) => a.id === 'lithium')!;
  const plugin = CATALOG_ADDONS.find((a) => a.id === 'chunky')!;

  const badResult = toggleServerAddon(paperServer, mod);
  assert.equal(badResult.incompatible, true);
  assert.equal(badResult.server.installedAddonIds.includes('lithium'), false);

  const goodInstall = toggleServerAddon(paperServer, plugin);
  assert.equal(goodInstall.incompatible, undefined);
  assert.equal(goodInstall.server.installedAddonIds.includes('chunky'), true);

  const goodRemove = toggleServerAddon(goodInstall.server, plugin);
  assert.equal(goodRemove.server.installedAddonIds.includes('chunky'), false);
});

test('updateServerProperties clamps limits and createProvisionedServer formats address', () => {
  const srv = createProvisionedServer(
    {
      ramGb: 8,
      cpuTier: 'ryzen-7950x',
      regionId: 'eu-central',
      software: 'fabric',
      modpack: 'cobblemon',
      billingCycle: 'monthly',
      dedicatedIp: true,
    },
    {
      serverName: 'Cobble Valley',
      subdomain: 'cobble-valley',
      ownerEmail: 'owner@cobble.gg',
    }
  );

  assert.equal(srv.address, 'play.cobble-valley.basalthost.net');
  const updated = updateServerProperties(srv, { viewDistance: 99, difficulty: 'hard' });
  assert.equal(updated.properties.viewDistance, 32);
  assert.equal(updated.properties.difficulty, 'hard');
});

test('validateCouponCode and calculateServerPricing apply RYZEN25 and FREE100 accurately', () => {
  const invalid = validateCouponCode('INVALID99');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error);

  const valid = validateCouponCode(' ryzen25 ');
  assert.equal(valid.valid, true);
  assert.equal(valid.coupon?.code, 'RYZEN25');

  const discounted = calculateServerPricing({
    ramGb: 8,
    cpuTier: 'ryzen-7950x',
    regionId: 'us-east',
    software: 'paper',
    modpack: 'smp-paper',
    billingCycle: 'monthly',
    dedicatedIp: false,
    couponCode: 'RYZEN25',
  });
  assert.equal(discounted.couponDiscountAmount, 5);
  assert.equal(discounted.effectiveMonthly, 15);

  const freePlan = calculateServerPricing({
    ramGb: 16,
    cpuTier: 'ryzen-9950x3d',
    regionId: 'eu-central',
    software: 'neoforge',
    modpack: 'atm10',
    billingCycle: 'monthly',
    dedicatedIp: true,
    couponCode: 'FREE100',
  });
  assert.equal(freePlan.effectiveMonthly, 0);
  assert.equal(freePlan.totalBilled, 0);
});

test('admin fleet actions: suspend blocks start, resize updates NVMe, delete removes server', () => {
  const servers = createSeedServers();
  const metrics = computeFleetMetrics(servers);
  assert.equal(metrics.totalServers, 2);
  assert.equal(metrics.allocatedRamGb, 18);

  const suspended = toggleServerSuspension(servers[0]);
  assert.equal(suspended.suspended, true);
  assert.equal(suspended.status, 'stopped');

  const attemptedStart = executeConsoleCommand(suspended, 'start');
  assert.equal(attemptedStart.status, 'stopped');
  assert.match(attemptedStart.logs.at(-1)?.message ?? '', /administratively suspended/);

  const resized = resizeServerRam(suspended, 24);
  assert.equal(resized.ramGb, 24);
  assert.equal(resized.nvmeStorageGb, 265);

  const remaining = deleteManagedServer(servers, servers[1].id);
  assert.equal(remaining.length, 1);
});

test('admin coupon CRUD and node maintenance toggling work end-to-end', () => {
  const created = createPromoCoupon(PROMO_COUPONS, {
    code: 'vip40',
    discountPercent: 40,
    description: '40% creator discount',
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    const check = validateCouponCode('VIP40', created.coupons);
    assert.equal(check.valid, true);
    assert.equal(check.coupon?.discountPercent, 40);

    const paused = togglePromoCoupon(created.coupons, 'VIP40');
    const pausedCheck = validateCouponCode('VIP40', paused);
    assert.equal(pausedCheck.valid, false);
    assert.match(pausedCheck.error ?? '', /paused/);
  }

  const updatedNodes = toggleNodeMaintenance(BARE_METAL_NODES, BARE_METAL_NODES[0].id);
  assert.equal(updatedNodes[0].status, 'maintenance');
});
