-- SYNTRIA data model (openspec/changes/data-platform/design.md §4).
-- ponytail: plain init SQL for the first iteration; move to Alembic migrations in B01.
-- Conventions: UUID PK, timestamptz UTC, SRID 4326, unknown = NULL/UNKNOWN, never 0.

CREATE EXTENSION IF NOT EXISTS postgis;

-- ---------- Sources & ingestion ----------
CREATE TABLE source (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code             text NOT NULL UNIQUE,
    name             text NOT NULL,
    kind             text NOT NULL,
    license_ref      text,
    access_status    text NOT NULL DEFAULT 'UNKNOWN'
                     CHECK (access_status IN ('UNKNOWN','AUTHORIZED','RESTRICTED')),
    freshness_policy jsonb,
    enabled          boolean NOT NULL DEFAULT false,
    created_at       timestamptz NOT NULL DEFAULT now(),
    -- unknown authorization never enabled
    CHECK (NOT enabled OR access_status = 'AUTHORIZED')
);

CREATE TABLE ingestion_run (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id      uuid NOT NULL REFERENCES source(id),
    started_at     timestamptz NOT NULL,
    finished_at    timestamptz,
    status         text NOT NULL CHECK (status IN ('RUNNING','OK','PARTIAL','REJECTED','ERROR')),
    received_count integer NOT NULL DEFAULT 0 CHECK (received_count >= 0),
    rejected_count integer NOT NULL DEFAULT 0 CHECK (rejected_count >= 0),
    created_at     timestamptz NOT NULL DEFAULT now(),
    CHECK (finished_at IS NULL OR finished_at >= started_at)
);

CREATE TABLE raw_record (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    ingestion_run_id uuid NOT NULL REFERENCES ingestion_run(id),
    source_id        uuid NOT NULL REFERENCES source(id),
    external_id      text NOT NULL,
    payload          jsonb NOT NULL,
    payload_hash     text NOT NULL,
    ingested_at      timestamptz NOT NULL DEFAULT now(),
    created_at       timestamptz NOT NULL DEFAULT now(),
    UNIQUE (source_id, external_id, payload_hash)
);

CREATE TABLE quality_issue (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    raw_record_id uuid NOT NULL REFERENCES raw_record(id),
    code          text NOT NULL,
    severity      text NOT NULL CHECK (severity IN ('INFO','WARNING','ERROR')),
    detail        text,
    detected_at   timestamptz NOT NULL DEFAULT now(),
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON quality_issue (raw_record_id);

-- ---------- Documentary context (excluded from predictor) ----------
CREATE TABLE document_snapshot (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id      uuid NOT NULL REFERENCES source(id),
    raw_record_id  uuid REFERENCES raw_record(id),
    external_ref   text NOT NULL,
    revision       integer NOT NULL CHECK (revision >= 1),
    document_kind  text NOT NULL,
    title          text,
    content_ref    text,
    observed_at    timestamptz NOT NULL,
    classification text NOT NULL DEFAULT 'INTERNAL',
    created_at     timestamptz NOT NULL DEFAULT now(),
    UNIQUE (source_id, external_ref, revision)
);

CREATE TABLE material_catalog (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code       text NOT NULL UNIQUE,
    label      text NOT NULL,
    unit       text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE inventory_snapshot (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    material_id          uuid NOT NULL REFERENCES material_catalog(id),
    document_snapshot_id uuid NOT NULL REFERENCES document_snapshot(id),
    quantity             numeric,
    unit                 text NOT NULL,
    observed_at          timestamptz NOT NULL,
    created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE shipment_record (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    external_ref         text NOT NULL,
    document_snapshot_id uuid NOT NULL REFERENCES document_snapshot(id),
    status_reported      text,
    recorded_at          timestamptz NOT NULL,
    created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE reception_record (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    document_snapshot_id uuid NOT NULL REFERENCES document_snapshot(id),
    reported_status      text,
    recorded_at          timestamptz NOT NULL,
    created_at           timestamptz NOT NULL DEFAULT now()
);

-- ---------- Synthetic trips & telemetry ----------
CREATE TABLE demo_trip (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    fixture_ref         text NOT NULL UNIQUE,
    planned_arrival_at  timestamptz,
    observed_arrival_at timestamptz,
    status              text NOT NULL CHECK (status IN ('PLANNED','IN_TRANSIT','ARRIVED','UNKNOWN')),
    created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE demo_telemetry (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    demo_trip_id  uuid NOT NULL REFERENCES demo_trip(id),
    raw_record_id uuid NOT NULL REFERENCES raw_record(id),
    event_time    timestamptz NOT NULL,
    ingested_at   timestamptz NOT NULL,
    position      geometry(Point, 4326) NOT NULL,
    speed_kmh     numeric CHECK (speed_kmh IS NULL OR speed_kmh >= 0),
    heading_deg   numeric CHECK (heading_deg IS NULL OR heading_deg BETWEEN 0 AND 360),
    quality       text,
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON demo_telemetry (demo_trip_id, event_time);

-- ---------- Context: weather, map, road, news ----------
CREATE TABLE weather_record (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    raw_record_id uuid NOT NULL REFERENCES raw_record(id),
    issued_at     timestamptz NOT NULL,
    valid_at      timestamptz NOT NULL,
    variable      text NOT NULL,
    value         numeric,
    unit          text NOT NULL,
    geometry      geometry(Geometry, 4326),
    created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON weather_record (valid_at);
CREATE INDEX ON weather_record USING gist (geometry);

CREATE TABLE map_snapshot (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    raw_record_id uuid REFERENCES raw_record(id),
    version       text NOT NULL UNIQUE,
    attribution   text NOT NULL,
    geometry      geometry(Geometry, 4326),
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE road_segment (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    map_snapshot_id   uuid NOT NULL REFERENCES map_snapshot(id),
    segment_ref       text NOT NULL,
    road_ref          text,
    length_m          numeric NOT NULL CHECK (length_m > 0),
    nominal_speed_kmh numeric CHECK (nominal_speed_kmh IS NULL OR nominal_speed_kmh > 0),
    geometry          geometry(LineString, 4326) NOT NULL,
    created_at        timestamptz NOT NULL DEFAULT now(),
    UNIQUE (map_snapshot_id, segment_ref)
);
CREATE INDEX ON road_segment USING gist (geometry);

CREATE TABLE road_notice (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    raw_record_id   uuid NOT NULL REFERENCES raw_record(id),
    road_segment_id uuid REFERENCES road_segment(id),
    match_method    text NOT NULL DEFAULT 'UNMATCHED'
                    CHECK (match_method IN ('OFFICIAL_GEOMETRY','TEXT_INFERRED','UNMATCHED')),
    reported_state  text NOT NULL DEFAULT 'UNKNOWN',
    valid_from      timestamptz,
    valid_to        timestamptz,
    published_at    timestamptz,
    geometry        geometry(Geometry, 4326),
    created_at      timestamptz NOT NULL DEFAULT now(),
    CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from),
    CHECK ((match_method = 'UNMATCHED') = (road_segment_id IS NULL))
);
CREATE INDEX ON road_notice (road_segment_id, published_at);

CREATE TABLE news_record (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    raw_record_id uuid NOT NULL REFERENCES raw_record(id),
    canonical_url text NOT NULL UNIQUE,
    title         text NOT NULL,
    published_at  timestamptz,
    summary       text,
    review_status text NOT NULL DEFAULT 'PENDING'
                  CHECK (review_status IN ('PENDING','ACCEPTED','REJECTED')),
    created_at    timestamptz NOT NULL DEFAULT now()
);

-- ---------- Evaluation ----------
CREATE TABLE evaluation_run (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    dataset_version    text NOT NULL,
    cutoff_at          timestamptz NOT NULL,
    algorithm_version  text NOT NULL,
    configuration_hash text NOT NULL,
    status             text NOT NULL CHECK (status IN ('RUNNING','OK','ERROR')),
    created_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE evaluation_result (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    evaluation_run_id  uuid NOT NULL REFERENCES evaluation_run(id),
    demo_trip_id       uuid NOT NULL REFERENCES demo_trip(id),
    estimated_at       timestamptz NOT NULL,
    eta_p50            timestamptz,
    eta_p80            timestamptz,
    eta_p90            timestamptz,
    lower_bound        timestamptz,
    upper_bound        timestamptz,
    error_minutes      numeric,
    confidence_score   numeric CHECK (confidence_score IS NULL OR confidence_score BETWEEN 0 AND 1),
    confidence_level   text NOT NULL DEFAULT 'UNKNOWN'
                       CHECK (confidence_level IN ('LOW','MEDIUM','HIGH','UNKNOWN')),
    confidence_factors jsonb,
    created_at         timestamptz NOT NULL DEFAULT now(),
    CHECK (eta_p50 IS NULL OR eta_p80 IS NULL OR eta_p50 <= eta_p80),
    CHECK (eta_p80 IS NULL OR eta_p90 IS NULL OR eta_p80 <= eta_p90),
    CHECK (lower_bound IS NULL OR upper_bound IS NULL OR lower_bound <= upper_bound)
);
CREATE INDEX ON evaluation_result (demo_trip_id, estimated_at);

CREATE TABLE evidence_link (
    evaluation_result_id uuid NOT NULL REFERENCES evaluation_result(id),
    raw_record_id        uuid NOT NULL REFERENCES raw_record(id),
    PRIMARY KEY (evaluation_result_id, raw_record_id)
);

CREATE TABLE ai_run (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    evaluation_run_id uuid NOT NULL REFERENCES evaluation_run(id),
    provider          text NOT NULL,
    model             text,
    prompt_version    text NOT NULL,
    input_hash        text NOT NULL,
    status            text NOT NULL CHECK (status IN ('OK','INSUFFICIENT_DATA','ERROR')),
    response_json     jsonb,
    latency_ms        integer CHECK (latency_ms IS NULL OR latency_ms >= 0),
    created_at        timestamptz NOT NULL DEFAULT now()
);

-- ---------- Audit (append-only) ----------
CREATE TABLE audit_event (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type text NOT NULL,
    entity_id   uuid NOT NULL,
    action      text NOT NULL,
    actor_ref   text,
    occurred_at timestamptz NOT NULL DEFAULT now(),
    metadata    jsonb,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE FUNCTION forbid_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END $$;

-- Immutable history: audit log and estimations never change after insert.
CREATE TRIGGER audit_event_append_only
    BEFORE UPDATE OR DELETE ON audit_event
    FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
CREATE TRIGGER evaluation_result_immutable
    BEFORE UPDATE OR DELETE ON evaluation_result
    FOR EACH ROW EXECUTE FUNCTION forbid_mutation();
