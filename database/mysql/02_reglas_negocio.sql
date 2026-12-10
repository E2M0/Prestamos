/* =====================================================================
   SISTEMA DE GESTIÓN DE PRÉSTAMOS  -  02_reglas_negocio.sql
   Ruta en el proyecto: database/mysql/02_reglas_negocio.sql (MySQL / MariaDB)
   Ejecutar DESPUÉS de 01_estructura.sql y ANTES de 03_datos_prueba.sql.

   Reglas de negocio de la empresa. Son políticas, no código: el servidor las lee en cada
   cálculo, así que un administrador de la base de datos las cambia con UPDATE y el cambio
   se aplica de inmediato, sin modificar ni volver a publicar el programa.
     - tipos_plazo   : períodos disponibles y rango de cuotas permitido en cada uno.
     - reglas_negocio: tasa, monto mínimo, mora, seguro, gasto de cierre e interés total.
   Si una regla no existe en reglas_negocio, esa validación no se aplica.
   ===================================================================== */
SET NAMES utf8mb4;
START TRANSACTION;

/* --- Tipos de plazo y su rango de cuotas ---
   dias_periodo : se usa en i = tasa * dias_periodo / 30
   meses_periodo: si es mayor que 0 las fechas avanzan por meses de calendario
   permite_excluir_fines_semana: solo el plazo Diario
   plazo_minimo / plazo_maximo: rango de cuotas permitido con ese plazo (se cambia con UPDATE)  */
INSERT INTO tipos_plazo (nombre, dias_periodo, meses_periodo, plazo_minimo, plazo_maximo, permite_excluir_fines_semana) VALUES
 ('Diario',       1,   0,  15, 365, 1),
 ('Interdiario',  2,   0,  10, 90, 0),
 ('Semanal',      7,   0,  4, 52, 0),
 ('Intersemanal', 14,  0,  2, 52, 0),
 ('Quincenal',    15,  0,  2, 48, 0),
 ('Mensual',      30,  1,  1, 36, 0),
 ('Trimestral',   90,  3,  1, 40, 0),
 ('Semestral',    180, 6,  1, 20, 0),
 ('Anual',        360, 12, 1, 15, 0);

/* --- Reglas de negocio: límites que valida el servidor --- */
INSERT INTO reglas_negocio (clave, valor, descripcion) VALUES
 ('tasa_minima', 0.5, 'Tasa de interés mensual mínima (%)'),
 ('tasa_maxima', 30, 'Tasa de interés mensual máxima (%)'),
 ('monto_minimo', 1000, 'Monto mínimo de un préstamo (RD$)'),
 ('mora_porcentaje_maxima', 10, 'Mora en porcentaje: máximo (% de la cuota)'),
 ('mora_fija_maxima_pct', 5, 'Mora en monto fijo: máximo (% del monto del préstamo)'),
 ('seguro_total_maximo_pct', 10, 'Seguro total del préstamo: máximo (% del monto)'),
 ('gasto_cierre_maximo_pct', 10, 'Gasto de cierre: máximo (% del monto)'),
 ('interes_total_maximo_pct', 300, 'Interés total del préstamo: máximo (% del capital)');

COMMIT;
