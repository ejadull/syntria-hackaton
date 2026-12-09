import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tripEta, telemetryStatus } from './engine.js';
import { EDGES, ROUTES } from './data.js';

const byId = Object.fromEntries(EDGES.map((e) => [e.edge_id, e]));
const base = {
  departureAt: new Date('2026-01-01T12:00:00Z'),
  telemetryAgeMin: 2, windKmh: 10, rainMmH: 0, dpvState: 'NORMAL', rssActive: false,
};

test('quantiles ordered and confidence HIGH with fresh clean data', () => {
  const r = tripEta(ROUTES[0], byId, base);
  assert.ok(r.minutes.p10 <= r.minutes.p50 && r.minutes.p50 <= r.minutes.p80 && r.minutes.p80 <= r.minutes.p90);
  assert.equal(r.confidence.level, 'HIGH');
});

test('RSS event delays RP 7 route and flags contradiction with DPV NORMAL', () => {
  const a = tripEta(ROUTES[0], byId, base);
  const b = tripEta(ROUTES[0], byId, { ...base, rssActive: true });
  assert.ok(b.minutes.p50 > a.minutes.p50);
  assert.equal(b.confidence.contradiction, true);
  assert.equal(tripEta(ROUTES[1], byId, { ...base, rssActive: true }).confidence.contradiction, false);
});

test('expired telemetry is never HIGH and widens interval', () => {
  const r = tripEta(ROUTES[0], byId, { ...base, telemetryAgeMin: 20 });
  assert.notEqual(r.confidence.level, 'HIGH');
  assert.ok(r.interval_width_min > tripEta(ROUTES[0], byId, base).interval_width_min);
  assert.equal(telemetryStatus(90), 'MISSING');
  assert.equal(tripEta(ROUTES[0], byId, { ...base, telemetryAgeMin: 90 }).live_telemetry, 'UNKNOWN');
});
