# ingestion

## ADDED Requirements

### Requirement: Idempotencia
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Idempotencia
- **GIVEN** un fixture previamente importado
- **WHEN** se importa de nuevo
- **THEN** no se crean duplicados

### Requirement: Cuarentena
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Cuarentena
- **GIVEN** un registro con formato inválido
- **WHEN** se valida
- **THEN** queda en cuarentena con causa trazable

### Requirement: Corte temporal
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Corte temporal
- **GIVEN** un dato publicado después del corte
- **WHEN** se ejecuta evaluación histórica
- **THEN** el dato no está disponible para esa evaluación
