// Segmented ETA engine (synthetic demo). Thresholds/weights = design.md §6.1/§6.2 defaults.
// ponytail: multiplicative heuristics, not a trained model; replace with calibrated estimator in B05.

export const FRESHNESS = {
  telemetryMin: { fresh: 5, stale: 15, lost: 60 },
  dpvHours: { fresh: 24, stale: 48 },
  rssHours: { fresh: 24, stale: 72 },
};
export const WEIGHTS = { telemetry: 0.35, road: 0.25, weather: 0.2, coverage: 0.1, consistency: 0.1 };

const RESTRICTION = { NONE: 1, WEIGHT_LIMIT: 1, LANE_REDUCTION: 1.1, INTERMITTENT_CUT: 1.3 };
const RAIN_K = { PAVED: 0.005, GRAVEL_RIPIO: 0.02, UNPAVED_TRACK: 0.035 };
const DPV = {
  NORMAL: { m: 1, s: 0 },
  CALZADA_REDUCIDA: { m: 1.15, s: 0.05 },
  CORTES_INTERMITENTES: { m: 1.35, s: 0.15 },
  PARTE_VENCIDO_GT_24H: { m: 1, s: 0.12 }, // state unknown: no delay assumed, more uncertainty
};
const COVERAGE = { CORPORATE_VERIFIED: 1, OSM: 0.8, IGN_REF: 0.6 };
const Z = { p10: -1.2816, p80: 0.8416, p90: 1.2816 };
const FACTOR = { FRESH: 1, STALE: 0.5, EXPIRED: 0, MISSING: 0 };

export function telemetryStatus(ageMin) {
  const t = FRESHNESS.telemetryMin;
  if (ageMin <= t.fresh) return 'FRESH';
  if (ageMin <= t.stale) return 'STALE';
  if (ageMin <= t.lost) return 'EXPIRED';
  return 'MISSING'; // signal lost: live position UNKNOWN
}

export function dpvStatus(state) {
  return state === 'PARTE_VENCIDO_GT_24H' ? 'STALE' : 'FRESH';
}

const isDpv = (edge) => edge.road_ref.startsWith('RP');

export function segmentForecast(edge, c) {
  const t_nominal_min = (edge.length_km / edge.nominal_speed_kmh_heavy) * 60;
  const factors = [];
  let m = RESTRICTION[edge.heavy_vehicle_restriction];
  if (m > 1) factors.push(`restricción ${edge.heavy_vehicle_restriction}`);
  let rel = 0.08;

  const rain = c.rainMmH * RAIN_K[edge.surface_type];
  if (rain > 0) {
    m *= 1 + rain;
    rel += rain * 0.5;
    if (rain >= 0.1) factors.push(`precipitación sobre ${edge.surface_type}`);
  }
  if (c.windKmh > 40) {
    m *= 1 + (c.windKmh - 40) * 0.004;
    rel += 0.03;
    factors.push(`viento ${c.windKmh} km/h`);
  }
  if (isDpv(edge)) {
    const d = DPV[c.dpvState];
    m *= d.m;
    rel += d.s;
    if (c.dpvState !== 'NORMAL') factors.push(`DPV ${c.dpvState}`);
  }
  if (edge.rss_corridor && c.rssActive) {
    m *= 1.25;
    rel += 0.1;
    factors.push('evento RSS activo');
  }
  const t_adjusted_min = t_nominal_min * m;
  return {
    edge_id: edge.edge_id,
    segment_name: edge.segment_name,
    t_nominal_min: round(t_nominal_min),
    t_adjusted_min: round(t_adjusted_min),
    uncertainty_sigma_min: round(t_adjusted_min * rel),
    delay_factor: round(m, 3),
    factors,
  };
}

export function confidence(edges, c) {
  const tel = telemetryStatus(c.telemetryAgeMin);
  const road = dpvStatus(c.dpvState);
  const coverage = edges.reduce((s, e) => s + COVERAGE[e.source_map_ref], 0) / edges.length;
  // Contradiction: RSS reports works on route while DPV says NORMAL.
  const contradiction = c.rssActive && c.dpvState === 'NORMAL' && edges.some((e) => e.rss_corridor);
  const parts = {
    telemetry: FACTOR[tel],
    road: FACTOR[road],
    weather: 1, // ponytail: WRF assumed FRESH in demo; add issued_at control if needed
    coverage,
    consistency: contradiction ? 0 : 1,
  };
  const score = Object.entries(WEIGHTS).reduce((s, [k, w]) => s + w * parts[k], 0);
  let level = 'LOW';
  if (score >= 0.75) level = tel === 'FRESH' ? 'HIGH' : 'MEDIUM';
  else if (score >= 0.5) level = 'MEDIUM';
  return { score: round(score, 3), level, parts, telemetry_status: tel, contradiction };
}

export function tripEta(route, edgesById, c) {
  const edges = route.edge_ids.map((id) => edgesById[id]);
  const segments = edges.map((e) => segmentForecast(e, c));
  const mean = segments.reduce((s, x) => s + x.t_adjusted_min, 0);
  const tel = telemetryStatus(c.telemetryAgeMin);
  const telSigma = tel === 'FRESH' ? 0 : tel === 'MISSING' ? 20 : c.telemetryAgeMin * 0.25;
  // ponytail: assumes independent segment errors (root-sum-square); correlated weather underestimates spread.
  const sigma = Math.sqrt(segments.reduce((s, x) => s + x.uncertainty_sigma_min ** 2, 0) + telSigma ** 2);
  const at = (z) => Math.max(0, mean + z * sigma);
  const minutes = { p10: at(Z.p10), p50: mean, p80: at(Z.p80), p90: at(Z.p90) };
  const clock = (min) => new Date(c.departureAt.getTime() + min * 60000).toISOString();
  return {
    route_id: route.route_id,
    synthetic: true,
    estimated_at: c.departureAt.toISOString(),
    segments,
    total_nominal_min: round(segments.reduce((s, x) => s + x.t_nominal_min, 0)),
    minutes: Object.fromEntries(Object.entries(minutes).map(([k, v]) => [k, round(v)])),
    eta_p50: clock(minutes.p50),
    eta_p80: clock(minutes.p80),
    eta_p90: clock(minutes.p90),
    interval_width_min: round(minutes.p90 - minutes.p10),
    sigma_min: round(sigma),
    live_telemetry: tel === 'MISSING' ? 'UNKNOWN' : tel,
    confidence: confidence(edges, c),
    decision: 'NONE — información para revisión humana',
  };
}

export function provenance(c) {
  const now = c.departureAt.getTime();
  const iso = (msAgo) => new Date(now - msAgo).toISOString();
  const H = 3600000;
  const M = 60000;
  const tel = telemetryStatus(c.telemetryAgeMin);
  const dpvAgeH = c.dpvState === 'PARTE_VENCIDO_GT_24H' ? 30 : 3;
  return [
    {
      source: 'TELEMETRY',
      event_time: tel === 'MISSING' ? null : iso(c.telemetryAgeMin * M),
      ingestion_time: tel === 'MISSING' ? null : iso(Math.max(0, c.telemetryAgeMin - 1) * M),
      valid_from: null, valid_to: null,
      freshness_status: tel,
      missing_rule: 'Sin posición > 60 min: telemetría viva UNKNOWN, factor 0, sin interpolar.',
    },
    {
      source: 'WRF_SMN',
      event_time: iso(6 * H), ingestion_time: iso(5 * H),
      valid_from: iso(0), valid_to: new Date(now + 72 * H).toISOString(),
      freshness_status: 'FRESH',
      missing_rule: 'Ciclo ausente o > 24 h: factor clima 0; no reutilizar ciclos viejos como actuales.',
    },
    {
      source: 'DPV_NEUQUEN',
      event_time: iso(dpvAgeH * H), ingestion_time: iso((dpvAgeH - 0.5) * H),
      valid_from: iso(dpvAgeH * H), valid_to: null,
      freshness_status: dpvStatus(c.dpvState),
      missing_rule: 'Tramo sin parte vigente: reported_state UNKNOWN; no inferir transitabilidad.',
    },
    {
      source: 'NEUQUEN_INFORMA_RSS',
      event_time: c.rssActive ? iso(2 * H) : null,
      ingestion_time: c.rssActive ? iso(1.9 * H) : null,
      valid_from: c.rssActive ? iso(2 * H) : null, valid_to: null,
      freshness_status: c.rssActive ? 'FRESH' : 'MISSING',
      missing_rule: 'Ubicación inferida desde texto: TEXT_INFERRED, peso máximo 0.5.',
    },
    {
      source: 'OSM_GRAPH',
      event_time: iso(30 * 24 * H), ingestion_time: iso(30 * 24 * H),
      valid_from: iso(30 * 24 * H), valid_to: null,
      freshness_status: 'FRESH',
      missing_rule: 'Atributo de vehículo pesado ausente: no asumir permitido; reduce cobertura.',
    },
  ];
}

function round(v, d = 1) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}
