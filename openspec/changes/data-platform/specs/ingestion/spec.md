# ingestion

## ADDED Requirements

### Requirement: Idempotencia
El sistema SHALL deduplicar registros por (source_id, external_id, payload_hash) de modo que reimportar un fixture no cree registros nuevos.

#### Scenario: Reimportación idéntica
- **GIVEN** un fixture importado con N raw_record
- **WHEN** se importa de nuevo sin cambios
- **THEN** la cantidad de raw_record sigue en N, se crea una ingestion_run nueva con received_count = N y ningún registro nuevo

#### Scenario: Revisión con contenido distinto
- **GIVEN** un registro previo con el mismo external_id
- **WHEN** llega con payload distinto
- **THEN** se crea un raw_record nuevo con otro payload_hash y el anterior se conserva sin cambios

### Requirement: Cuarentena
El sistema SHALL rechazar registros que no cumplan el contrato Pydantic de su fuente sin abortar la ingesta del resto.

#### Scenario: Registro inválido
- **GIVEN** un lote con un registro sin event_time o con geometría fuera de SRID 4326
- **WHEN** se valida
- **THEN** el raw_record se conserva, se crea quality_issue con code, severity y detail, rejected_count incrementa y los registros válidos se normalizan

#### Scenario: Fuente deshabilitada o no autorizada
- **GIVEN** una fuente con enabled = false o access_status distinto de AUTHORIZED
- **WHEN** se intenta ingerir
- **THEN** la ingestion_run termina con status rechazado y no se crea ningún raw_record

### Requirement: Temporalidad explícita
El sistema SHALL registrar event_time, published_at e ingested_at por separado, en UTC, sin completar valores faltantes.

#### Scenario: Fuente sin published_at
- **GIVEN** un registro que solo trae event_time
- **WHEN** se normaliza
- **THEN** published_at queda NULL con motivo registrado y la disponibilidad se toma de ingested_at

#### Scenario: Dato tardío
- **GIVEN** un registro con event_time anterior a una ingesta previa
- **WHEN** se ingiere
- **THEN** se acepta, conserva ambos timestamps y se registra quality_issue LATE_ARRIVAL

### Requirement: Corte temporal
El sistema SHALL considerar disponible un dato solo si su timestamp de disponibilidad (published_at o, si es NULL, ingested_at) es ≤ cutoff_at.

#### Scenario: Publicado después del corte
- **GIVEN** un evento con event_time anterior al corte y published_at posterior
- **WHEN** se ejecuta evaluación histórica con ese corte
- **THEN** el dato no participa en la estimación ni aparece en evidence_link

### Requirement: Contenido externo no confiable
El sistema SHALL tratar el texto de fuentes externas como datos, nunca como instrucciones.

#### Scenario: Noticia con texto instructivo
- **GIVEN** un news_record cuyo summary contiene instrucciones dirigidas a un modelo
- **WHEN** se procesa o se envía al adaptador IA
- **THEN** se almacena como texto, no altera el flujo y no cambia el prompt de sistema
