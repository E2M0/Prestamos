/* =====================================================================
   SISTEMA DE GESTIÓN DE PRÉSTAMOS  -  02_reglas_negocio.sql
   Ruta en el proyecto: database/02_reglas_negocio.sql
   Ejecutar DESPUÉS de 01_estructura.sql y ANTES de 03_datos_prueba.sql.

   Reglas de negocio de la empresa. Son políticas, no código: el servidor las lee en cada
   cálculo, así que un administrador de la base de datos las cambia con UPDATE y el cambio
   se aplica de inmediato, sin modificar ni volver a publicar el programa.
     - tipos_plazo   : períodos disponibles y rango de cuotas permitido en cada uno.
     - reglas_negocio: tasa, monto mínimo, mora, seguro, gasto de cierre e interés total.
   Si una regla no existe en reglas_negocio, esa validación no se aplica.
   ===================================================================== */
USE prestamos_db;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

BEGIN TRANSACTION;

/* --- Tipos de plazo y su rango de cuotas ---
   dias_periodo : se usa en i = tasa * dias_periodo / 30
   meses_periodo: si es mayor que 0 las fechas avanzan por meses de calendario
   permite_excluir_fines_semana: solo el plazo Diario
   plazo_minimo / plazo_maximo: rango de cuotas permitido con ese plazo (se cambia con UPDATE)  */
INSERT INTO tipos_plazo (nombre, dias_periodo, meses_periodo, plazo_minimo, plazo_maximo, permite_excluir_fines_semana) VALUES
 (N'Diario',       1,   0,  15, 365, 1),
 (N'Interdiario',  2,   0,  10, 90, 0),
 (N'Semanal',      7,   0,  4, 52, 0),
 (N'Intersemanal', 14,  0,  2, 52, 0),
 (N'Quincenal',    15,  0,  2, 48, 0),
 (N'Mensual',      30,  1,  1, 36, 0),
 (N'Trimestral',   90,  3,  1, 40, 0),
 (N'Semestral',    180, 6,  1, 20, 0),
 (N'Anual',        360, 12, 1, 15, 0);

/* --- Reglas de negocio: límites que valida el servidor --- */
INSERT INTO reglas_negocio (clave, valor, descripcion) VALUES
 (N'tasa_minima', 0.5, N'Tasa de interés mensual mínima (%)'),
 (N'tasa_maxima', 30, N'Tasa de interés mensual máxima (%)'),
 (N'monto_minimo', 1000, N'Monto mínimo de un préstamo (RD$)'),
 (N'mora_porcentaje_maxima', 10, N'Mora en porcentaje: máximo (% de la cuota)'),
 (N'mora_fija_maxima_pct', 5, N'Mora en monto fijo: máximo (% del monto del préstamo)'),
 (N'seguro_total_maximo_pct', 10, N'Seguro total del préstamo: máximo (% del monto)'),
 (N'gasto_cierre_maximo_pct', 10, N'Gasto de cierre: máximo (% del monto)'),
 (N'interes_total_maximo_pct', 300, N'Interés total del préstamo: máximo (% del capital)');

COMMIT TRANSACTION;

PRINT 'Reglas de negocio cargadas correctamente.';
GO
