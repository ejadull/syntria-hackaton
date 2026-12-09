# local-runtime

## ADDED Requirements

### Requirement: Ejecución local
El sistema SHALL arrancar con Docker Compose en modo mock sin claves ni llamadas de red externas durante la ejecución.

#### Scenario: Arranque limpio
- **GIVEN** imágenes disponibles, `.env` copiado de `.env.example` y AI_PROVIDER=mock
- **WHEN** se ejecuta `docker compose up`
- **THEN** db pasa healthcheck, migrate termina con código 0 antes de api/worker, y /health y /ready responden 200

#### Scenario: Migración fallida
- **GIVEN** una migración que falla
- **WHEN** se inicia Compose
- **THEN** api y worker no arrancan y el error queda en los logs de migrate

### Requirement: Persistencia
El sistema SHALL conservar los datos en el volumen db_data entre reinicios.

#### Scenario: Reinicio de servicios
- **GIVEN** fixtures importados y una evaluation_run completada
- **WHEN** se ejecuta `docker compose down` sin `-v` y luego `up`
- **THEN** los conteos de raw_record y evaluation_result son idénticos

### Requirement: Exposición mínima
El sistema SHALL publicar solo la API en localhost; la base no expone puertos al host.

#### Scenario: Inspección de puertos
- **GIVEN** Compose en ejecución
- **WHEN** se listan los puertos publicados
- **THEN** solo la API está ligada a 127.0.0.1 y db no tiene puertos publicados

### Requirement: Configuración sin secretos
El sistema SHALL leer configuración de variables de entorno; `.env` excluido de Git y `.env.example` sin valores sensibles.

#### Scenario: Variable obligatoria ausente
- **GIVEN** DATABASE_URL sin definir
- **WHEN** arranca api
- **THEN** falla al inicio con un mensaje que nombra la variable, sin mostrar valores

### Requirement: Contenedores sin privilegios
Las imágenes SHALL ejecutar procesos como usuario no root con dependencias fijadas por lockfile.

#### Scenario: Usuario de ejecución
- **GIVEN** el contenedor api en ejecución
- **WHEN** se consulta el usuario del proceso
- **THEN** no es root
