# local-runtime

## ADDED Requirements

### Requirement: Ejecución local
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Ejecución local
- **GIVEN** imágenes disponibles y configuración mock
- **WHEN** se inicia Compose
- **THEN** DB, migración y API completan sus verificaciones sin claves externas

### Requirement: Persistencia
El sistema SHALL cumplir el comportamiento definido en el escenario.

#### Scenario: Persistencia
- **GIVEN** datos sintéticos importados
- **WHEN** se reinician los servicios
- **THEN** los registros permanecen en el volumen persistente
