# data-core

## ADDED Requirements

### Requirement: Historial y procedencia
El sistema SHALL conservar registros históricos inmutables; toda corrección crea una revisión nueva que referencia a la anterior.

#### Scenario: Revisión posterior
- **GIVEN** un document_snapshot revision 1
- **WHEN** llega una corrección
- **THEN** se crea revision 2, revision 1 queda intacta y ambas referencian su raw_record de origen

#### Scenario: Auditoría de origen
- **GIVEN** cualquier registro de hechos (telemetría, clima, aviso, noticia)
- **WHEN** se consulta su procedencia
- **THEN** se obtiene source, ingestion_run y raw_record sin FK nula

### Requirement: Estimaciones inmutables
El sistema SHALL guardar cada estimación como evento nuevo; no actualizar estimaciones previas.

#### Scenario: Recálculo
- **GIVEN** una evaluation_result previa para un viaje
- **WHEN** se recalcula con nueva evidencia
- **THEN** existe un evaluation_result nuevo y el anterior conserva sus valores originales

### Requirement: Integridad y tipos
El sistema SHALL aplicar PK UUID, FK explícitas, timestamptz UTC, cantidades numeric con unidad y geometría SRID 4326.

#### Scenario: Unidad faltante
- **GIVEN** un weather_record o inventory_snapshot sin unit
- **WHEN** se persiste
- **THEN** la base lo rechaza por restricción NOT NULL

#### Scenario: Cuantiles desordenados
- **GIVEN** un evaluation_result con eta_p80 < eta_p50
- **WHEN** se persiste
- **THEN** la base lo rechaza por restricción CHECK

### Requirement: Desconocido explícito
El sistema SHALL representar datos ausentes como NULL o UNKNOWN con motivo, nunca como cero o valor por defecto.

#### Scenario: Estado vial no informado
- **GIVEN** un tramo sin parte vigente
- **WHEN** se normaliza
- **THEN** reported_state es UNKNOWN y no se infiere transitabilidad

### Requirement: Separación documental
El sistema SHALL excluir del predictor toda entidad documental (document_snapshot, inventory_snapshot, shipment_record, reception_record).

#### Scenario: Consulta del conjunto experimental
- **GIVEN** documentos de planificación importados
- **WHEN** se arma el conjunto de features de un viaje ficticio
- **THEN** ninguna feature ni evidence_link referencia entidades documentales

### Requirement: Auditoría append-only
El sistema SHALL registrar en audit_event importaciones, evaluaciones y llamadas IA sin permitir UPDATE ni DELETE.

#### Scenario: Intento de modificación
- **GIVEN** un audit_event existente
- **WHEN** se intenta modificarlo o borrarlo
- **THEN** la operación falla
