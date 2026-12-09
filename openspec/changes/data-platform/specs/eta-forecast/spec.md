# eta-forecast

## ADDED Requirements

### Requirement: Cuantiles ordenados
El sistema SHALL producir para cada estimación eta_p50, eta_p80 y eta_p90 con eta_p50 <= eta_p80 <= eta_p90.

#### Scenario: Estimación con datos completos
- **GIVEN** un viaje ficticio con telemetría, clima y estado vial disponibles antes del corte
- **WHEN** se ejecuta el Modelo SYNTRIA
- **THEN** la estimación incluye los tres cuantiles ordenados, lower_bound y upper_bound

### Requirement: Comparación contra baselines
El sistema SHALL evaluar Baseline A, Baseline B y Modelo SYNTRIA sobre el mismo dataset y corte.

#### Scenario: Reporte comparativo
- **GIVEN** una evaluation_run sobre el dataset sintético
- **WHEN** finaliza la evaluación
- **THEN** el reporte muestra MAE, RMSE, cobertura P90 y ancho de intervalo por estimador, rotulado como sintético

### Requirement: Confianza degradada por datos ausentes o vencidos
El sistema SHALL reducir confidence_score cuando falte o esté vencida una fuente, sin imputar el dato.

#### Scenario: Telemetría vencida
- **GIVEN** una última posición con edad > 15 min respecto del corte (EXPIRED según design §6.1)
- **WHEN** se calcula la confianza
- **THEN** el factor de telemetría es 0, confidence_level no es HIGH y confidence_factors registra estado EXPIRED y edad en minutos

#### Scenario: Sin ninguna fuente contextual
- **GIVEN** un viaje sin telemetría, clima ni estado vial disponibles al corte
- **WHEN** se solicita estimación
- **THEN** confidence_level es UNKNOWN y la estimación declara datos faltantes

### Requirement: Recálculo por evento
El sistema SHALL generar una nueva estimación inmutable cuando un evento nuevo disponible afecte un segmento del recorrido.

#### Scenario: Aviso vial sobre el corredor
- **GIVEN** una estimación previa y un road_notice publicado después, asociado a un segmento del recorrido
- **WHEN** se recalcula con corte posterior a la publicación
- **THEN** se crea una estimación nueva, la anterior se conserva sin cambios y la nueva cita el aviso como evidencia

### Requirement: Inferencia de ubicación identificada
El sistema SHALL distinguir avisos ubicados por geometría oficial de los inferidos desde texto.

#### Scenario: Noticia sin geometría
- **GIVEN** una noticia que menciona una ruta y localidad sin geometría
- **WHEN** se asocia a un segmento
- **THEN** match_method es TEXT_INFERRED y su peso en confianza es menor que OFFICIAL_GEOMETRY
