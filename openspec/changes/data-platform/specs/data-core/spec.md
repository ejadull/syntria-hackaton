# data-core

## ADDED Requirements

### Requirement: Historial y procedencia
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Historial y procedencia
- **GIVEN** un registro recibido con revisión posterior
- **WHEN** se conserva la revisión original y la nueva referencia
- **THEN** el sistema conserva ambas revisiones y permite auditar el origen

### Requirement: Separación documental
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Separación documental
- **GIVEN** un documento de planificación importado
- **WHEN** se consulta el conjunto experimental
- **THEN** el documento queda fuera del predictor de viajes ficticios
