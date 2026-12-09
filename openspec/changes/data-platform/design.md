# Design
## 1. Arquitectura
Monolito modular Python: FastAPI (API de consulta), SQLAlchemy y Alembic (persistencia y migraciones), Pydantic (contratos), Polars o Pandas (procesamiento), pytest (pruebas). PostgreSQL/PostGIS para tipos relacionales y geográficos. Elegir y fijar versiones compatibles durante implementación. No se necesita Kafka ni un cluster de servicios en MVP.

```mermaid
flowchart TD
 A[Fixtures sintéticos] --> B[Ingesta Python]
 B --> C[Raw y cuarentena]
 C --> D[Normalización y validación]
 D --> E[PostgreSQL/PostGIS]
 E --> F[Evaluación retrospectiva de viajes genéricos]
 F --> G[Resultados experimentales]
 G --> H[Adaptador IA: explicación]
 H --> I[API de consulta]
 E --> I
```
## 2. Entorno local
Servicios previstos: db, migrate (job de una ejecución), api, worker (importaciones y evaluación batch). Volumen db_data; fixtures montados solo lectura; red privada; API publicada únicamente en localhost. Healthcheck DB y API; migraciones preceden API/worker. Un solo Dockerfile Python multistage, usuario sin privilegios. `.env.example` sin secretos; `.env` excluido del repositorio. Imagen y dependencias fijadas mediante lockfile. El modo mock no requiere credenciales ni llamadas externas. Las imágenes iniciales requieren descarga salvo caché previa.

Variables propuestas: APP_ENV=local, DATA_MODE=synthetic, AI_PROVIDER=mock, AI_MODEL=, OPENAI_API_KEY=, GEMINI_API_KEY=, DATABASE_URL=, APP_TIMEZONE=UTC. Los adaptadores externos quedan deshabilitados por defecto. La API de OpenAI y la de Gemini requieren sus respectivas credenciales y pueden generar costos; una suscripción de chat no equivale a acceso API. Nunca enviar telemetría identificable, secretos ni documentos internos al modelo. No almacenar claves en tablas, prompts o logs.

## 3. Convenciones del modelo
UUID como PK; FK explícitas; timestamptz UTC; fechas locales únicamente en presentación; cantidades genéricas numeric con unidad explícita; JSONB reservado para raw y metadatos variables; geometría SRID 4326 para fixtures ficticios. Datos desconocidos NULL con motivo, nunca cero implícito. Registros históricos inmutables salvo corrección mediante nueva revisión. Cada registro de hechos referencia raw_record o fixture documentado. Distinguir event_time, published_at, ingested_at, valid_from, valid_to. Las consultas retrospectivas excluyen cualquier dato no disponible en el instante de corte, incluso si el evento ocurrió antes.

## 4. Diccionario lógico
Campos de auditoría comunes: id UUID PK, created_at timestamptz. FK indicadas por sufijo _id. Las entidades contextuales documentales están segregadas del conjunto de evaluación ETA.

| Tabla | Campos específicos | Restricciones principales |
|---|---|---|
| source | code, name, kind, license_ref, access_status, freshness_policy, enabled | code único; estado UNKNOWN/AUTHORIZED/RESTRICTED |
| ingestion_run | source_id, started_at, finished_at, status, received_count, rejected_count | conteos >=0 |
| raw_record | ingestion_run_id, source_id, external_id, payload JSONB, payload_hash, ingested_at | unique(source_id, external_id, payload_hash) |
| quality_issue | raw_record_id, code, severity, detail, detected_at | historial de incidencias |
| document_snapshot | source_id, external_ref, revision, document_kind, title, content_ref, observed_at, classification | referencia de planificación importada, sin interpretación operacional |
| material_catalog | code, label, unit | catálogo descriptivo genérico, code único |
| inventory_snapshot | material_id, document_snapshot_id, quantity, unit, observed_at | fixture documental; no cálculo de reposición |
| shipment_record | external_ref, document_snapshot_id, status_reported, recorded_at | referencia documental, no programación |
| reception_record | document_snapshot_id, reported_status, recorded_at | contexto documental de recepción, sin cálculo de capacidad |
| demo_trip | fixture_ref, planned_arrival_at, observed_arrival_at, status | solo viajes comerciales ficticios genéricos |
| demo_telemetry | demo_trip_id, raw_record_id, event_time, ingested_at, position geometry(Point,4326), quality | índice trip/time; geometrías ficticias |
| weather_record | raw_record_id, issued_at, valid_at, variable, value, unit, geometry | provenance y unidad obligatoria |
| map_snapshot | raw_record_id, version, attribution, geometry | versión y licencia documentadas |
| road_segment | map_snapshot_id, segment_ref, road_ref, length_m, nominal_speed_kmh, geometry(LineString,4326) | segment_ref único por map_snapshot; base de Baseline B y de asociación de avisos |
| road_notice | raw_record_id, road_segment_id NULL, match_method, reported_state, valid_from, valid_to, published_at, geometry | UNKNOWN explícito; match_method OFFICIAL_GEOMETRY/TEXT_INFERRED/UNMATCHED; no inferir autorización de circulación |
| news_record | raw_record_id, canonical_url, title, published_at, summary, review_status | evitar duplicados y almacenar solo contenido permitido |
| evaluation_run | dataset_version, cutoff_at, algorithm_version, configuration_hash, status | evaluación offline; reproducible |
| evaluation_result | evaluation_run_id, demo_trip_id, estimated_at, eta_p50, eta_p80, eta_p90, lower_bound, upper_bound, error_minutes, confidence_score, confidence_level, confidence_factors JSONB | eta_p50 <= eta_p80 <= eta_p90; confidence_score 0–1; confidence_level LOW/MEDIUM/HIGH/UNKNOWN; resultados experimentales, no uso operacional |
| evidence_link | evaluation_result_id, raw_record_id | PK compuesta; verificar corte temporal |
| ai_run | evaluation_run_id, provider, model, prompt_version, input_hash, status, response_json, latency_ms | no secretos; resultado no autoritativo |
| audit_event | entity_type, entity_id, action, actor_ref, occurred_at, metadata | append-only |

## 5. Relaciones
```mermaid
erDiagram
 SOURCE ||--o{ INGESTION_RUN : produces
 INGESTION_RUN ||--o{ RAW_RECORD : contains
 RAW_RECORD ||--o{ QUALITY_ISSUE : flags
 SOURCE ||--o{ DOCUMENT_SNAPSHOT : provides
 DOCUMENT_SNAPSHOT ||--o{ INVENTORY_SNAPSHOT : references
 MATERIAL_CATALOG ||--o{ INVENTORY_SNAPSHOT : describes
 DOCUMENT_SNAPSHOT ||--o{ SHIPMENT_RECORD : references
 DOCUMENT_SNAPSHOT ||--o{ RECEPTION_RECORD : references
 DEMO_TRIP ||--o{ DEMO_TELEMETRY : contains
 EVALUATION_RUN ||--o{ EVALUATION_RESULT : produces
 DEMO_TRIP ||--o{ EVALUATION_RESULT : evaluates
 EVALUATION_RESULT ||--o{ EVIDENCE_LINK : cites
 RAW_RECORD ||--o{ EVIDENCE_LINK : supports
 EVALUATION_RUN ||--o{ AI_RUN : explains
 MAP_SNAPSHOT ||--o{ ROAD_SEGMENT : defines
 ROAD_SEGMENT ||--o{ ROAD_NOTICE : locates
```
## 6. Procesamiento e IA
Capas raw, normalized, evaluation; interfaces de adaptadores con fixtures y validación de esquema. Procesamiento por lotes, reintentos acotados, deduplicación por hash y cuarentena. Preservar origen y tiempo de disponibilidad. Evaluar estimaciones genéricas sobre datos sintéticos contra observaciones simuladas; separar entrenamiento y evaluación temporal; medir MAE, RMSE, cobertura y ancho de intervalos si existe calibración. No afirmar precisión real a partir de fixtures. Un LLM no es un estimador calibrado por defecto: limitarlo a explicar resultados experimentales, resumir señales y declarar ausencia de evidencia. OpenAI/Gemini/mock implementan un contrato común de explicación; las respuestas no sustituyen resultados cuantitativos. Texto externo tratado como datos no confiables, no como instrucciones. Validar referencias contra el conjunto de evidencia y rechazar afirmaciones sin respaldo.

Contrato de explicación: evaluation_id, summary, evidence_ids[], missing_data[], limitations[], status (OK/INSUFFICIENT_DATA/ERROR). No recomendaciones de despacho. Si el proveedor falla, los resultados experimentales siguen consultables sin explicación generativa.

Estimadores, identificados por evaluation_run.algorithm_version: Baseline A (tiempo típico por corredor y franja horaria), Baseline B (suma por road_segment), Modelo SYNTRIA (Baseline B + telemetría, clima, estado vial y eventos disponibles al corte). Data Confidence Score independiente del ETA: antigüedad de telemetría, % de segmentos con estado vial vigente, cobertura meteorológica y contradicciones entre fuentes; dato ausente reduce confianza, nunca se imputa.

### 6.1 Estándar de frescura (defaults del laboratorio)
Valores por defecto configurables (source.freshness_policy o variables FRESHNESS_*), nunca constantes en código. Derivados de la cadencia declarada de cada fuente; revisar con datos reales antes de cualquier uso fuera del laboratorio. Edad = cutoff_at − timestamp de referencia.

| Señal | Timestamp de referencia | FRESH (factor 1.0) | STALE (factor 0.5) | EXPIRED (factor 0) | Justificación |
|---|---|---|---|---|---|
| Telemetría | event_time última posición | ≤ 5 min | ≤ 15 min | > 15 min; > 60 min = señal perdida | reporte GPS típico de flota 1–5 min |
| Clima WRF | issued_at del ciclo | ≤ 12 h | ≤ 24 h | > 24 h o valid_at fuera de ±1 h del paso por el segmento | ciclos 00/12 UTC declarados; horizonte ≤ 72 h |
| Estado vial DPV | published_at del parte | ≤ 24 h | ≤ 48 h | > 48 h | parte diario |
| Aviso con valid_to | valid_from/valid_to | cutoff dentro de vigencia | — | cutoff fuera de vigencia | vigencia explícita prevalece sobre edad |
| Noticia RSS sin vigencia | published_at | ≤ 24 h | ≤ 72 h | > 72 h | fuente editorial, sin cierre explícito |
| Cartografía | map_snapshot.version fecha | ≤ 90 días | ≤ 365 días | > 365 días | red vial cambia lento |

Dato publicado después del cutoff = inexistente para esa estimación (no STALE). Dato ausente = factor 0 + entrada en missing_data.

### 6.2 Data Confidence Score
confidence_score = Σ peso × factor, en [0,1]. Pesos por defecto configurables: telemetría 0.35, estado vial (promedio sobre segmentos restantes) 0.25, clima 0.20, cobertura de segmentos conocidos 0.10, ausencia de contradicciones entre fuentes 0.10 (contradicción = 0). Avisos TEXT_INFERRED aportan factor máximo 0.5.

| confidence_level | Regla |
|---|---|
| HIGH | score ≥ 0.75 y telemetría FRESH |
| MEDIUM | 0.50 ≤ score < 0.75, o score ≥ 0.75 con telemetría no FRESH |
| LOW | score < 0.50 |
| UNKNOWN | sin telemetría ni ninguna fuente contextual disponible al corte |

confidence_factors registra por señal: estado (FRESH/STALE/EXPIRED/MISSING), edad en minutos, peso, factor y raw_record_id.

## 7. API de consulta propuesta
GET /health, /ready, /v1/sources, /v1/quality/issues, /v1/documents, /v1/evaluations, /v1/evaluations/{id}, /v1/evaluations/{id}/evidence, /v1/trips, /v1/trips/{id}/forecasts (línea de tiempo de estimaciones con evidencia que explica cada cambio). Paginación, límites, errores estructurados, sin endpoints de control o despacho. Importación local mediante CLI de fixtures. RBAC y autorización corporativa requeridos antes de cualquier extensión fuera del laboratorio.
