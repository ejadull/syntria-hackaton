# control-tower

## ADDED Requirements

### Requirement: Vista de pronóstico de viaje
La interfaz SHALL mostrar para un viaje ETA P50, intervalo, nivel de confianza, factores y evidencia.

#### Scenario: Selección de viaje
- **GIVEN** un viaje ficticio con estimaciones
- **WHEN** el usuario lo selecciona
- **THEN** ve la última estimación con intervalo, confianza y factores, rotulada como sintética

### Requirement: Línea de tiempo de revisiones
La interfaz SHALL mostrar las estimaciones sucesivas y el evento que explicó cada cambio.

#### Scenario: Cambio por evento RSS
- **GIVEN** dos estimaciones donde la segunda cita un evento nuevo
- **WHEN** se visualiza la línea de tiempo
- **THEN** ambas estimaciones aparecen con su hora de cálculo y la segunda muestra el evento y su hora de recepción

### Requirement: Solo lectura
La interfaz SHALL NOT exponer acciones de despacho, reprogramación ni modificación de planificación.

#### Scenario: Inspección de acciones
- **GIVEN** cualquier pantalla de la Control Tower
- **WHEN** se revisan controles disponibles
- **THEN** no existe ningún control que escriba en sistemas operacionales

### Requirement: Explicación no disponible
La interfaz SHALL mostrar resultados cuantitativos aunque falle la explicación de IA.

#### Scenario: Proveedor IA con error
- **GIVEN** una estimación cuyo ai_run tiene status ERROR
- **WHEN** se visualiza
- **THEN** ETA, intervalo y confianza se muestran y la explicación indica que no está disponible
