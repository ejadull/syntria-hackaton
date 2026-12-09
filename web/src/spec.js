export const TS_TYPES = `// SYNTRIA — Road Graph & Segmented ETA contracts (synthetic lab)
export type NodeType = 'ORIGIN_PLANT' | 'JUNCTION' | 'WAYPOINT' | 'PAD_DESTINATION';
export type Jurisdiction = 'DPV_NEUQUEN' | 'VIALIDAD_NAC' | 'PRIVATE_ACCESS';
export type SurfaceType = 'PAVED' | 'GRAVEL_RIPIO' | 'UNPAVED_TRACK';
export type HeavyRestriction = 'NONE' | 'WEIGHT_LIMIT' | 'LANE_REDUCTION' | 'INTERMITTENT_CUT';
export type MapSource = 'OSM' | 'IGN_REF' | 'CORPORATE_VERIFIED';
export type Freshness = 'FRESH' | 'STALE' | 'EXPIRED' | 'MISSING';
export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNKNOWN';

export interface RoadNode {
  node_id: string;
  code: string;
  name: string;
  node_type: NodeType;
  lat: number;
  lon: number;
  elevation_m: number | null;
  jurisdiction: Jurisdiction;
}

export interface RoadEdge {
  edge_id: string;
  from_node_id: string;
  to_node_id: string;
  road_ref: string;
  segment_name: string;
  length_km: number;
  surface_type: SurfaceType;
  nominal_speed_kmh_heavy: number;
  heavy_vehicle_restriction: HeavyRestriction;
  source_map_ref: MapSource;
  geometry_geojson: { type: 'LineString'; coordinates: [number, number][] };
}

export interface SegmentForecast {
  edge_id: string;
  segment_name: string;
  t_nominal_min: number;
  t_adjusted_min: number;
  uncertainty_sigma_min: number;
  delay_factor: number;
  factors: string[];
}

export interface TripEtaResponse {
  route_id: string;
  synthetic: true;
  estimated_at: string; // ISO-8601 UTC
  segments: SegmentForecast[];
  total_nominal_min: number;
  minutes: { p10: number; p50: number; p80: number; p90: number };
  eta_p50: string;
  eta_p80: string;
  eta_p90: string;
  interval_width_min: number; // P90 - P10
  sigma_min: number;
  live_telemetry: Exclude<Freshness, 'MISSING'> | 'UNKNOWN';
  confidence: {
    score: number; // 0..1 (UI shows 0..100)
    level: ConfidenceLevel;
    parts: Record<'telemetry' | 'road' | 'weather' | 'coverage' | 'consistency', number>;
    telemetry_status: Freshness;
    contradiction: boolean;
  };
  decision: string; // always "NONE": read-only
}

export interface ProvenanceRecord {
  source: 'TELEMETRY' | 'WRF_SMN' | 'DPV_NEUQUEN' | 'NEUQUEN_INFORMA_RSS' | 'OSM_GRAPH';
  event_time: string | null;
  ingestion_time: string | null;
  valid_from: string | null;
  valid_to: string | null;
  freshness_status: Freshness;
  missing_rule: string;
}
`;
