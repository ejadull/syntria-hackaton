// SYNTHETIC FIXTURE. Public road/locality names; coordinates are illustrative, not surveyed.
// Origin and destination are fictitious (no real industrial locations).

export const NODES = [
  { node_id: 'N1', code: 'ORG-ACOPIO-NQN', name: 'Acopio Neuquén (ficticio)', node_type: 'ORIGIN_PLANT', lat: -38.95, lon: -68.06, elevation_m: 270, jurisdiction: 'PRIVATE_ACCESS' },
  { node_id: 'N2', code: 'JCT-RN151-RP7', name: 'Empalme RN 151 / RP 7', node_type: 'JUNCTION', lat: -38.82, lon: -68.13, elevation_m: 290, jurisdiction: 'VIALIDAD_NAC' },
  { node_id: 'N3', code: 'WPT-TRATAYEN', name: 'Tratayén', node_type: 'WAYPOINT', lat: -38.42, lon: -68.62, elevation_m: 380, jurisdiction: 'DPV_NEUQUEN' },
  { node_id: 'N4', code: 'JCT-RP7-RP8', name: 'Empalme RP 7 / RP 8', node_type: 'JUNCTION', lat: -38.38, lon: -68.70, elevation_m: 400, jurisdiction: 'DPV_NEUQUEN' },
  { node_id: 'N5', code: 'JCT-ANELO', name: 'Añelo', node_type: 'JUNCTION', lat: -38.35, lon: -68.79, elevation_m: 410, jurisdiction: 'DPV_NEUQUEN' },
  { node_id: 'N6', code: 'DST-PAD-A', name: 'PAD-A (ficticio)', node_type: 'PAD_DESTINATION', lat: -38.25, lon: -68.95, elevation_m: 450, jurisdiction: 'PRIVATE_ACCESS' },
  { node_id: 'N7', code: 'JCT-RP8-RP51', name: 'Empalme RP 8 / RP 51', node_type: 'JUNCTION', lat: -38.62, lon: -68.55, elevation_m: 340, jurisdiction: 'DPV_NEUQUEN' },
];

const line = (a, b) => {
  const n = (id) => NODES.find((x) => x.node_id === id);
  return { type: 'LineString', coordinates: [[n(a).lon, n(a).lat], [n(b).lon, n(b).lat]] };
};

// rss_corridor marks segments covered by the demo RSS event (RP 7, Tratayén–Añelo).
export const EDGES = [
  { edge_id: 'E1', from_node_id: 'N1', to_node_id: 'N2', road_ref: 'RN 151', segment_name: 'Acopio → Empalme RP 7', length_km: 18, surface_type: 'PAVED', nominal_speed_kmh_heavy: 70, heavy_vehicle_restriction: 'NONE', source_map_ref: 'IGN_REF', rss_corridor: false },
  { edge_id: 'E2', from_node_id: 'N2', to_node_id: 'N3', road_ref: 'RP 7', segment_name: 'RP 7 Empalme → Tratayén', length_km: 62, surface_type: 'PAVED', nominal_speed_kmh_heavy: 75, heavy_vehicle_restriction: 'NONE', source_map_ref: 'OSM', rss_corridor: false },
  { edge_id: 'E3', from_node_id: 'N3', to_node_id: 'N4', road_ref: 'RP 7', segment_name: 'RP 7 Tratayén → RP 8', length_km: 9, surface_type: 'PAVED', nominal_speed_kmh_heavy: 60, heavy_vehicle_restriction: 'LANE_REDUCTION', source_map_ref: 'OSM', rss_corridor: true },
  { edge_id: 'E4', from_node_id: 'N4', to_node_id: 'N5', road_ref: 'RP 7', segment_name: 'RP 7 RP 8 → Añelo', length_km: 8, surface_type: 'PAVED', nominal_speed_kmh_heavy: 60, heavy_vehicle_restriction: 'INTERMITTENT_CUT', source_map_ref: 'OSM', rss_corridor: true },
  { edge_id: 'E5', from_node_id: 'N5', to_node_id: 'N6', road_ref: 'ACC-PRIV', segment_name: 'Acceso privado Añelo → PAD-A', length_km: 22, surface_type: 'GRAVEL_RIPIO', nominal_speed_kmh_heavy: 40, heavy_vehicle_restriction: 'WEIGHT_LIMIT', source_map_ref: 'CORPORATE_VERIFIED', rss_corridor: false },
  { edge_id: 'E6', from_node_id: 'N2', to_node_id: 'N7', road_ref: 'RP 8', segment_name: 'RP 8 Empalme → RP 51', length_km: 48, surface_type: 'PAVED', nominal_speed_kmh_heavy: 70, heavy_vehicle_restriction: 'NONE', source_map_ref: 'OSM', rss_corridor: false },
  { edge_id: 'E7', from_node_id: 'N7', to_node_id: 'N5', road_ref: 'RP 51', segment_name: 'RP 51 → Añelo', length_km: 41, surface_type: 'GRAVEL_RIPIO', nominal_speed_kmh_heavy: 45, heavy_vehicle_restriction: 'NONE', source_map_ref: 'OSM', rss_corridor: false },
].map((e) => ({ ...e, geometry_geojson: line(e.from_node_id, e.to_node_id) }));

export const ROUTES = [
  { route_id: 'R-A', label: 'Acopio Neuquén → PAD-A vía RP 7 / Tratayén', edge_ids: ['E1', 'E2', 'E3', 'E4', 'E5'] },
  { route_id: 'R-B', label: 'Vía alternativa RP 8 / RP 51', edge_ids: ['E1', 'E6', 'E7', 'E5'] },
];

export const RSS_EVENT = {
  source_record_id: 'rss-demo-0001',
  title: 'Obras y reducción de calzada en RP 7 altura Tratayén entre RP 8 y Añelo',
  synthetic: true,
};
