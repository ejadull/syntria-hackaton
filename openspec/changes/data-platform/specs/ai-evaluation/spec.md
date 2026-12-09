# ai-evaluation

## ADDED Requirements

### Requirement: Explicación verificable
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Explicación verificable
- **GIVEN** un resultado experimental con evidencia
- **WHEN** se solicita explicación mock
- **THEN** la salida estructurada referencia solo evidencia disponible

### Requirement: Fallo de proveedor
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Fallo de proveedor
- **GIVEN** una explicación externa no disponible
- **WHEN** se consulta el resultado
- **THEN** el resultado experimental permanece disponible y la explicación indica error
