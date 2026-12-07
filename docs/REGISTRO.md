# Funcionalidades del sistema

Resumen de lo que incluye el sistema, por módulo, y de cómo se verificó el cálculo financiero.

## Módulos

| Módulo | Qué incluye |
|---|---|
| Acceso | Inicio y cierre de sesión con cookie `HttpOnly`, rutas protegidas y permisos por rol (Administrador y Cajero) en la API y en el menú |
| Dashboard | Seis indicadores, tres gráficos y actividad reciente, con consultas reales a la base |
| Clientes y garantes | Registrar, modificar y activar o inactivar; teléfonos, dirección, datos crediticios, datos laborales, familiares y referencias (opcionales); validación de documentos por tipo |
| Garante | Búsqueda por documento, carga automática en solo lectura, edición, alta nueva y búsqueda inversa (cliente que ya es garante) sin duplicar la persona |
| Usuarios | Lista, creación, edición, activación e inactivación en un modal (solo Administrador); los usuarios no se eliminan; el cambio de rol a o desde Administrador pide la contraseña del administrador; el administrador no puede inactivarse ni quitarse el rol a sí mismo y siempre queda al menos uno activo |
| Mi cuenta | Datos de la cuenta y cambio de la propia contraseña con la contraseña actual (todos los roles) |
| Tipos de préstamo | Registrar, modificar y activar o inactivar (solo Administrador); también se pueden crear desde la apertura |
| Apertura de préstamos | Selección de cliente con límite disponible, condiciones, mora, seguro, gasto de cierre, fecha del primer pago, tabla virtual y guardado en una transacción |
| Recibos de ingreso | Pago normal, solo mora y abono a capital; vista previa, cobro en transacción, historial, impresión en A4 o POS 80 mm, resumen para compartir y envío por correo (PHPMailer con SMTP) |
| Renovación | De uno a tres préstamos con tres bases de saldo, descuento, desembolso final, recibos de cancelación y préstamo nuevo en una sola transacción (solo Administrador) |

## Reglas financieras

- **Amortización:** saldo absoluto, insoluto y fijo, con seguro (fijo o repartido) y gasto de cierre (financiado o descontado del desembolso). Todo se calcula en PHP.
- **Mora:** una sola vez por cuota vencida, guardada y sincronizada al consultar, cobrar o abrir el dashboard.
- **Pagos:** la vista previa y el cobro usan el mismo planificador; los importes se manejan en centavos enteros.
- **Crédito del cliente:** límite entre RD$ 5,000 y RD$ 10,000,000 y clasificación A, B o C coherente con el límite.
- **Reglas de negocio configurables** (`reglas_negocio`): tasa, monto mínimo, mora, seguro, gasto de cierre e interés total.
- **Contraseñas y nombres:** mínimo 8 caracteres con mayúscula, minúscula y número; el nombre solo admite letras, espacios, punto, apóstrofo y guion.
- **Rango de cuotas** por tipo de plazo (`plazo_minimo` y `plazo_maximo`).

## Verificación

- Las pruebas automáticas (`php tests/ejecutar.php`) ejecutan más de 300,000 verificaciones sobre el cálculo de amortizaciones, pagos, cancelaciones, reglas de negocio reglas de crédito y reglas de usuarios (contraseña, nombre, roles y protección del administrador). No necesitan base de datos.
- El motor de amortización se comparó con una referencia exacta en 4,009 casos sin diferencias.
- El motor de pagos se probó con unos 57,000 pagos simulados, sin errores en las invariantes, y la renovación con 7,200 planes simulados.
- Las pruebas también detectan un error introducido a propósito.
- Una auditoría del código revisó la consola, las credenciales, el uso de consultas preparadas y las funciones no disponibles.
- Los scripts SQL cargan datos de prueba (14 personas, 11 clientes, 9 préstamos, 72 cuotas y 35 recibos).
- El envío de recibos por correo se probó en el hosting con SMTP de Gmail.

## Versiones

La rama `main` usa SQL Server para el desarrollo local y la rama `Host` usa MySQL / MariaDB para el hosting. La publicación se describe en `docs/PUBLICAR_EN_HOSTING.md`.
