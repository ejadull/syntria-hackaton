import { useMemo, useState } from 'react';
import {
  Activity, CloudRain, Construction, Copy, Database, FileCode, Lock, Map as MapIcon, Network, Rss, Wind,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EDGES, NODES, ROUTES, RSS_EVENT } from './data.js';
import { provenance, tripEta } from './engine.js';
import { TS_TYPES } from './spec.js';

const EDGES_BY_ID = Object.fromEntries(EDGES.map((e) => [e.edge_id, e]));
const DPV_STATES = ['NORMAL', 'CALZADA_REDUCIDA', 'CORTES_INTERMITENTES', 'PARTE_VENCIDO_GT_24H'];
const LEVEL_ES = { HIGH: 'ALTA', MEDIUM: 'MEDIA', LOW: 'BAJA', UNKNOWN: 'DESCONOCIDA' };
const LEVEL_COLOR = { HIGH: 'text-emerald-400', MEDIUM: 'text-amber-400', LOW: 'text-rose-400', UNKNOWN: 'text-slate-400' };
const FRESH_COLOR = { FRESH: 'text-emerald-400', STALE: 'text-amber-400', EXPIRED: 'text-rose-400', MISSING: 'text-slate-500' };
const TABS = [
  { id: 'sim', label: 'Simulador', icon: Activity },
  { id: 'graph', label: 'Grafo vial', icon: Network },
  { id: 'prov', label: 'Provenance', icon: Database },
  { id: 'spec', label: 'Spec JSON / TS', icon: FileCode },
];

const localTime = (iso) => (iso
  ? new Date(iso).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short' })
  : '—');

export default function App() {
  const [tab, setTab] = useState('sim');
  const [departureAt] = useState(() => new Date());
  const [routeId, setRouteId] = useState(ROUTES[0].route_id);
  const [cond, setCond] = useState({ telemetryAgeMin: 3, windKmh: 20, rainMmH: 0, dpvState: 'NORMAL', rssActive: false });

  const c = useMemo(() => ({ ...cond, departureAt }), [cond, departureAt]);
  const route = ROUTES.find((r) => r.route_id === routeId);
  const eta = useMemo(() => tripEta(route, EDGES_BY_ID, c), [route, c]);
  const prov = useMemo(() => provenance(c), [c]);
  const set = (k) => (v) => setCond((s) => ({ ...s, [k]: v }));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 text-sm">
      <header className="border-b border-slate-800 px-6 py-4 flex flex-wrap items-center gap-4 justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-wide">SYNTRIA — Road Graph &amp; Segmented ETA Engine Spec Explorer</h1>
          <p className="text-slate-500">Vaca Muerta, Neuquén · datos sintéticos · geometría ilustrativa</p>
        </div>
        <span className="flex items-center gap-2 rounded border border-cyan-800 bg-cyan-950/40 px-3 py-1 text-cyan-300">
          <Lock size={14} /> SOLO LECTURA · sin despacho ni escritura operativa
        </span>
      </header>

      <nav className="flex gap-1 px-6 pt-4">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-t px-4 py-2 ${tab === id ? 'bg-slate-900 text-cyan-300' : 'text-slate-400 hover:text-slate-200'}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </nav>

      <main className="bg-slate-900 mx-6 mb-6 rounded-b rounded-tr p-6">
        {tab === 'sim' && <Simulator route={route} routeId={routeId} setRouteId={setRouteId} cond={cond} set={set} eta={eta} />}
        {tab === 'graph' && <GraphTables />}
        {tab === 'prov' && <ProvenanceTable rows={prov} />}
        {tab === 'spec' && <SpecPanel eta={eta} prov={prov} />}
      </main>
    </div>
  );
}

function Simulator({ route, routeId, setRouteId, cond, set, eta }) {
  const conf = eta.confidence;
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <section className="space-y-5">
        <label className="block">
          <span className="text-slate-400">Viaje / ruta</span>
          <select value={routeId} onChange={(e) => setRouteId(e.target.value)}
            className="mt-1 w-full rounded bg-slate-800 p-2">
            {ROUTES.map((r) => <option key={r.route_id} value={r.route_id}>{r.label}</option>)}
          </select>
        </label>
        <Slider icon={Activity} label="Antigüedad telemetría GPS" unit="min" max={120} value={cond.telemetryAgeMin} onChange={set('telemetryAgeMin')}
          hint={eta.live_telemetry === 'UNKNOWN' ? 'Señal perdida: posición viva UNKNOWN' : `Estado ${conf.telemetry_status}`} />
        <Slider icon={Wind} label="Viento / ráfagas WRF-SMN" unit="km/h" max={90} value={cond.windKmh} onChange={set('windKmh')} />
        <Slider icon={CloudRain} label="Precipitación / barro en ripio" unit="mm/h" max={25} value={cond.rainMmH} onChange={set('rainMmH')} />
        <label className="block">
          <span className="flex items-center gap-2 text-slate-400"><Construction size={14} /> Estado vial DPV Neuquén</span>
          <select value={cond.dpvState} onChange={(e) => set('dpvState')(e.target.value)} className="mt-1 w-full rounded bg-slate-800 p-2">
            {DPV_STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="flex items-start gap-3 rounded border border-slate-700 p-3">
          <input type="checkbox" checked={cond.rssActive} onChange={(e) => set('rssActive')(e.target.checked)} className="mt-1" />
          <span>
            <span className="flex items-center gap-2 text-slate-300"><Rss size={14} /> Evento RSS Neuquén Informa</span>
            <span className="text-slate-500">{RSS_EVENT.title} (sintético)</span>
          </span>
        </label>
      </section>

      <section className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Kpi label="ETA P50" value={localTime(eta.eta_p50)} sub={`${eta.minutes.p50} min`} />
          <Kpi label="ETA P80" value={localTime(eta.eta_p80)} sub={`${eta.minutes.p80} min`} />
          <Kpi label="ETA P90" value={localTime(eta.eta_p90)} sub={`${eta.minutes.p90} min`} />
          <Kpi label="Intervalo P90–P10" value={`${eta.interval_width_min} min`} sub={`σ ${eta.sigma_min} min`} />
          <Kpi label="Data Confidence" value={`${Math.round(conf.score * 100)} / 100`}
            sub={<span className={LEVEL_COLOR[conf.level]}>{LEVEL_ES[conf.level]}{conf.contradiction ? ' · contradicción RSS/DPV' : ''}</span>} />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <RouteMap route={route} segments={eta.segments} />
          <div className="h-72 rounded border border-slate-800 p-3">
            <ResponsiveContainer>
              <BarChart data={eta.segments}>
                <CartesianGrid stroke="#1e293b" />
                <XAxis dataKey="edge_id" stroke="#64748b" />
                <YAxis stroke="#64748b" unit=" min" />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155' }} />
                <Legend />
                <Bar dataKey="t_nominal_min" name="Nominal" fill="#475569" />
                <Bar dataKey="t_adjusted_min" name="Ajustado" fill="#22d3ee" />
                <Bar dataKey="uncertainty_sigma_min" name="σ" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <Table
          head={['Segmento', 't nominal', 't ajustado', 'σ', 'factor', 'Factores explicativos']}
          rows={eta.segments.map((s) => [
            `${s.edge_id} · ${s.segment_name}`, s.t_nominal_min, s.t_adjusted_min, s.uncertainty_sigma_min, s.delay_factor,
            s.factors.join(', ') || '—',
          ])}
        />
        <p className="text-slate-500">Decisión sugerida: <strong className="text-slate-300">ninguna</strong> — información para revisión humana. Resultados sintéticos, no estimaciones de desempeño real.</p>
      </section>
    </div>
  );
}

function RouteMap({ route, segments }) {
  const W = 460; const H = 280; const pad = 30;
  const lons = NODES.map((n) => n.lon); const lats = NODES.map((n) => n.lat);
  const [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const x = (lon) => pad + ((lon - minLon) / (maxLon - minLon)) * (W - 2 * pad);
  const y = (lat) => H - pad - ((lat - minLat) / (maxLat - minLat)) * (H - 2 * pad);
  const factorById = Object.fromEntries(segments.map((s) => [s.edge_id, s.delay_factor]));
  const color = (f) => (f === undefined ? '#334155' : f < 1.1 ? '#34d399' : f < 1.3 ? '#fbbf24' : '#f43f5e');
  const byId = Object.fromEntries(NODES.map((n) => [n.node_id, n]));

  return (
    <div className="rounded border border-slate-800 p-3">
      <p className="mb-2 flex items-center gap-2 text-slate-400"><MapIcon size={14} /> {route.label} · geometría ilustrativa</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        {EDGES.map((e) => {
          const a = byId[e.from_node_id]; const b = byId[e.to_node_id];
          const f = factorById[e.edge_id];
          return (
            <line key={e.edge_id} x1={x(a.lon)} y1={y(a.lat)} x2={x(b.lon)} y2={y(b.lat)}
              stroke={color(f)} strokeWidth={f === undefined ? 2 : 5} strokeDasharray={e.surface_type === 'PAVED' ? '' : '6 4'}>
              <title>{`${e.edge_id} ${e.road_ref} · ${e.surface_type}${f ? ` · factor ${f}` : ''}`}</title>
            </line>
          );
        })}
        {NODES.map((n) => (
          <g key={n.node_id}>
            <circle cx={x(n.lon)} cy={y(n.lat)} r={n.node_type === 'JUNCTION' || n.node_type === 'WAYPOINT' ? 4 : 7}
              fill={n.node_type === 'ORIGIN_PLANT' ? '#22d3ee' : n.node_type === 'PAD_DESTINATION' ? '#a78bfa' : '#cbd5e1'} />
            <text x={x(n.lon) + 8} y={y(n.lat) - 6} fill="#94a3b8" fontSize="10">{n.name}</text>
          </g>
        ))}
      </svg>
      <p className="text-xs text-slate-500">Verde &lt;1.1 · ámbar &lt;1.3 · rojo ≥1.3 · punteado = ripio</p>
    </div>
  );
}

function GraphTables() {
  return (
    <div className="space-y-6">
      <h2 className="font-semibold text-slate-300">Nodos</h2>
      <Table head={['node_id', 'code', 'name', 'node_type', 'lat', 'lon', 'elev m', 'jurisdiction']}
        rows={NODES.map((n) => [n.node_id, n.code, n.name, n.node_type, n.lat, n.lon, n.elevation_m, n.jurisdiction])} />
      <h2 className="font-semibold text-slate-300">Aristas / segmentos dirigidos</h2>
      <Table head={['edge_id', 'from → to', 'road_ref', 'segment', 'km', 'surface', 'v pesado', 'restricción', 'map ref']}
        rows={EDGES.map((e) => [e.edge_id, `${e.from_node_id} → ${e.to_node_id}`, e.road_ref, e.segment_name, e.length_km,
          e.surface_type, e.nominal_speed_kmh_heavy, e.heavy_vehicle_restriction, e.source_map_ref])} />
    </div>
  );
}

function ProvenanceTable({ rows }) {
  return (
    <div className="space-y-3">
      <Table head={['source', 'event_time', 'ingestion_time', 'valid_from', 'valid_to', 'freshness', 'regla de faltantes']}
        rows={rows.map((r) => [r.source, localTime(r.event_time), localTime(r.ingestion_time), localTime(r.valid_from), localTime(r.valid_to),
          <span key="f" className={FRESH_COLOR[r.freshness_status]}>{r.freshness_status}</span>, r.missing_rule])} />
      <p className="text-slate-500">Horarios mostrados en hora Argentina; almacenados en UTC. Umbrales: design.md §6.1. Nunca se inventan valores faltantes.</p>
    </div>
  );
}

function SpecPanel({ eta, prov }) {
  const payload = JSON.stringify({ trip_eta: eta, provenance: prov }, null, 2);
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <CodeBlock title="Tipos TypeScript" text={TS_TYPES} />
      <CodeBlock title="Payload JSON (estado actual del simulador)" text={payload} />
    </div>
  );
}

function CodeBlock({ title, text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false); // clipboard blocked (non-secure context): user can select text manually
    }
  };
  return (
    <div className="rounded border border-slate-800">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
        <span className="text-slate-400">{title}</span>
        <button type="button" onClick={copy} className="flex items-center gap-1 text-cyan-300 hover:text-cyan-200">
          <Copy size={14} /> {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <pre className="max-h-[560px] overflow-auto p-3 text-xs text-slate-300">{text}</pre>
    </div>
  );
}

function Slider({ icon: Icon, label, unit, max, value, onChange, hint }) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-slate-400">
        <span className="flex items-center gap-2"><Icon size={14} /> {label}</span>
        <span className="text-slate-200">{value} {unit}</span>
      </span>
      <input type="range" min={0} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-cyan-400" />
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function Kpi({ label, value, sub }) {
  return (
    <div className="rounded border border-slate-800 bg-slate-950/60 p-3">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-lg font-semibold text-slate-100">{value}</p>
      <p className="text-xs text-slate-400">{sub}</p>
    </div>
  );
}

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto rounded border border-slate-800">
      <table className="w-full text-left">
        <thead className="bg-slate-950/60 text-xs uppercase text-slate-500">
          <tr>{head.map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-800">
              {r.map((cell, j) => <td key={j} className="px-3 py-2">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
