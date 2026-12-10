# Manual técnico

## 1. Arquitectura

```
Navegador (React) ──/api──► Vite (proxy) ──► PHP (router) ──► Controlador ──► Servicio ──► Modelo ──► SQL Server (main) / MySQL (Host)
```

- **Front controller:** `backend/public/index.php` carga la configuración, el autoload simple (clases por carpeta), el
  manejador de errores y las rutas, y despacha la petición.
- **Router propio** (`helpers/Router.php`): rutas con parámetros `{id}`; método + ruta → `[Controlador, método]`.
- **Controlador:** valida sesión (`Sesion::requerir()`), lee la petición (`Peticion`) y responde (`Respuesta::ok/error`). No tiene lógica de negocio.
- **Servicio:** reglas de negocio, validaciones y cálculos. Es el único lugar donde se calcula dinero.
- **Modelo:** SQL con consultas preparadas (PDO). No decide reglas.
- **Errores:** `ErrorApi(mensaje, estado, errores)` produce una respuesta JSON uniforme; cualquier otra excepción se
  registra en `backend/logs` y el usuario recibe un mensaje genérico (no se filtran detalles internos).
- **Sesión:** cookie `HttpOnly` y `SameSite=Lax`; los datos del usuario viven en el servidor; `session_regenerate_id` al iniciar sesión.
- **CORS:** orígenes permitidos en `config.php`. En desarrollo el proxy de Vite evita depender de CORS.

## 2. Modelo de datos

La rama `main` usa SQL Server y la rama `Host` (publicada en el hosting) usa MySQL / MariaDB; el modelo es el mismo. Las diferencias de motor están solo en `Database.php`, los modelos y los scripts de `database/`.

| Módulo | Tablas |
|---|---|
| Seguridad | `usuarios` |
| Catálogos | `tipos_documento`, `nacionalidades`, `tipos_prestamo`, `tipos_plazo`, `tipos_amortizacion`, `reglas_negocio` (límites configurables) |
| Clientes | `clientes` (toda persona registrada: `es_cliente = 1` puede recibir préstamos; `0` es solo garante), `clientes_telefonos`, `clientes_familiares`, `clientes_laborales`, `clientes_referencias`, `clientes_garantes` |
| Préstamos | `prestamos`, `prestamos_cuotas` |
| Recibos | `recibos_ingreso`, `recibos_ingreso_detalle` |
| Renovación | `renovaciones`, `renovaciones_detalle` |

Integridad: llaves primarias y foráneas, `UNIQUE` en documentos y números (`PR-000001`, `RC-000001` salen de las secuencias
`seq_prestamo` y `seq_recibo` en SQL Server; en MySQL, de la tabla `secuencias`), y restricciones `CHECK` en estados, algunos importes no negativos y coherencia (por ejemplo,
`valor_cuota = capital + interés + seguro + gasto`, `monto_recibido = suma de sus componentes`, lo pagado de cada
componente ≤ su total). Los importes con CHECK de no negativo (o positivo) son: `clientes.limite_credito`, `clientes_laborales.sueldo`,
`reglas_negocio.valor`, en `prestamos` el monto, el plazo y el desembolso (mayores que 0) y la tasa, el valor de mora, el seguro, el gasto de cierre y el capital pendiente
(este además ≤ monto), `prestamos_cuotas.balance`, `recibos_ingreso.monto_recibido` (mayor que 0) y, en `renovaciones_detalle`, el monto cancelado y el descuento.
Los demás importes (capital, interés, seguro y gasto de cada cuota, y los totales y detalles de los recibos) no tienen un CHECK propio de signo: la base solo
comprueba que cuadren entre sí. `prestamos`, `recibos_ingreso` y `renovaciones` guardan `usuario_creacion_id` y `fecha_creacion` (fecha y hora); también las tienen
`clientes` y `clientes_garantes`. Las tablas `prestamos_cuotas`, `recibos_ingreso_detalle` y `renovaciones_detalle` no tienen esos campos propios.

## 3. Reglas financieras (todas en PHP)

| Servicio | Responsabilidad |
|---|---|
| `AmortizacionService` | Cuotas de los tres tipos (absoluto, insoluto, saldo fijo), seguro y gasto de cierre financiado |
| `CalendarioService` | Fechas de las cuotas: meses de calendario, días, y exclusión de fines de semana (plazo diario) |
| `MoraService` | Mora una sola vez por cuota vencida, estado de cada cuota, sincronización con la base de datos |
| `PagoService` | Planificador de pagos (normal, solo mora, abono a capital); vista previa y cobro usan el mismo cálculo |
| `CancelacionService` | Saldos de cancelación por renovación (tres bases) y descuento |
| `RenovacionService` | Orquesta cancelaciones + préstamo nuevo |

Fórmulas (M = monto, n = cuotas, i = tasa mensual/100 × días del período/30):
- **Absoluto:** capital = M/n; interés = M·i.
- **Insoluto:** cuota = M·i / (1 − (1+i)^−n); interés = balance·i; capital = cuota − interés.
- **Saldo fijo:** capital = balance / cuotas restantes; interés = balance·i; solo se genera la primera cuota y cada siguiente nace al saldarse la anterior.

Todo importe se redondea a 2 decimales y el último ajuste cae en la última cuota. Los pagos se calculan en **centavos enteros**
para que el redondeo de la coma flotante nunca altere un total.

Las decisiones que el enunciado no fija están en `docs/SUPUESTOS.md`.

Reglas de crédito del cliente: el límite de crédito debe estar entre RD$ 5,000 y RD$ 10,000,000 y la clasificación debe corresponder
al límite (A: más de 1,000,000; B: más de 100,000 hasta 1,000,000; C: hasta 100,000). Se validan en React y PHP, y la base las refuerza con `CHECK`.
Las referencias personales (0 a 3) y los familiares son opcionales; si se llena una fila, nombre y teléfono son obligatorios.

### Reglas de negocio configurables

Los límites de la operación son políticas de la empresa y no están en el código: viven en las tablas `reglas_negocio` (tasa, monto mínimo, mora, seguro, gasto de cierre e interés total) y `tipos_plazo` (rango de cuotas de cada plazo). El servidor las lee en cada cálculo, así que un cambio en la base se aplica de inmediato, sin tocar ni volver a publicar el programa. Si una regla no existe, no hay límite. Ejemplo con los valores actuales (los cambia el administrador de la base de datos):

```sql
UPDATE reglas_negocio SET valor = 30  WHERE clave = 'tasa_maxima';               -- tasa mensual máxima (%)
UPDATE reglas_negocio SET valor = 300 WHERE clave = 'interes_total_maximo_pct';  -- interés total máximo (% del capital)

UPDATE tipos_plazo SET plazo_maximo = 90 WHERE nombre = 'Interdiario';
UPDATE tipos_plazo SET plazo_maximo = 52 WHERE nombre = 'Semanal';
UPDATE tipos_plazo SET plazo_maximo = 52 WHERE nombre = 'Intersemanal';
UPDATE tipos_plazo SET plazo_maximo = 48 WHERE nombre = 'Quincenal';
UPDATE tipos_plazo SET plazo_maximo = 36 WHERE nombre = 'Mensual';
```

Los valores iniciales están en `database/02_reglas_negocio.sql` (y `database/mysql/` para MySQL). El programa tiene además un tope fijo de 600 cuotas como protección general.

## 4. Transacciones

`Database::transaccion(callable)` hace `beginTransaction`, `commit` y `rollback` ante cualquier excepción.
Se usa en las cuatro operaciones multi-tabla:

| Operación | Qué escribe, todo o nada |
|---|---|
| Guardar cliente | cliente y sus teléfonos, datos laborales, familiares y referencias → garante (nuevo o existente) con sus datos y la relación cliente–garante |
| Guardar préstamo | número por secuencia + cabecera + cuotas (con el cliente bloqueado para validar el límite de crédito) |
| Aplicar recibo | préstamo bloqueado → cuotas modificadas/eliminadas/generadas → recibo + detalle → capital pendiente y estado |
| Renovación | clientes y préstamos bloqueados → por cada préstamo anterior: cuotas, recibo y estado «Renovado» → préstamo nuevo con sus cuotas → renovación y detalle |

Los bloqueos (`UPDLOCK, HOLDLOCK` en SQL Server; `FOR UPDATE` en MySQL) evitan que dos usuarios cobren el mismo préstamo a la vez; los préstamos se bloquean siempre
en orden de id para evitar bloqueos cruzados.

## 5. API

Todas las rutas requieren sesión, salvo `ping`, `salud`, `empresa`, `auth/login`, `auth/logout` y `auth/yo`. Respuesta: `{ "ok": true, "datos": ... }` o `{ "ok": false, "mensaje": ..., "errores": { campo: texto } }`.

| Método y ruta | Función |
|---|---|
| `GET /api/ping`, `/api/salud` | API viva / conexión a SQL Server |
| `POST /api/auth/login`, `/logout`; `GET /api/auth/yo` | Sesión |
| `PUT /api/auth/clave` | Cambio de la propia contraseña (pide la actual; cualquier rol) |
| `GET /api/usuarios`; `POST`, `PUT /api/usuarios/{id}`; `PATCH …/estado`; `PUT …/clave` | Usuarios y restablecer contraseña (solo Administrador) |
| `GET /api/dashboard` | Indicadores, gráficos y actividad reciente |
| `GET /api/clientes`, `/clientes/{id}`; `POST`, `PUT /api/clientes/{id}`; `PATCH …/estado` | Clientes y garantes |
| `GET /api/personas/buscar` | Búsqueda de persona por documento (garante) |
| `GET/POST/PUT/PATCH /api/tipos-prestamo…` | Tipos de préstamo |
| `GET /api/catalogos/clientes`, `/catalogos/prestamos` | Catálogos de formularios |
| `GET /api/clientes/{id}/credito` | Límite, capital pendiente, disponible y garante |
| `GET /api/prestamos/fecha-primer-pago` | Fecha sugerida del primer pago |
| `POST /api/prestamos/calcular`, `POST /api/prestamos` | Tabla virtual / guardar préstamo |
| `GET /api/prestamos`, `/prestamos/{id}/cuenta` | Consulta para cobrar |
| `POST /api/recibos/calcular`, `POST /api/recibos` | Vista previa / cobrar |
| `GET /api/recibos/{id}`; `PATCH …/formato`; `POST …/correo` | Recibo, formato de impresión, envío por correo |
| `GET /api/clientes/{id}/prestamos-renovables` | Préstamos activos con sus tres saldos |
| `POST /api/renovaciones/calcular`, `POST /api/renovaciones` | Renovación |

## 6. Frontend

- `pages/` una pantalla por módulo; `components/` piezas reutilizables (`Modal`, `ModalConsulta`, `Tabla`, `Campo`, `ConfirmDialog`, `Alerta`…).
- `ModalConsulta` es el modal de búsqueda para elegir un registro (buscador + lista; doble clic o botón Seleccionar). `ListaMantenimiento` es la lista reutilizable de los mantenimientos (buscador, filtro de estado, Nuevo y botones Editar e Inactivar por fila); Clientes, Tipos de préstamo y Usuarios abren su formulario dentro de un `Modal` desde esa lista. El hook `useModalUrl` guarda el modal abierto en la URL (`?modal=nuevo`, `?modal=editar&id=N`): abrir agrega una entrada al historial y cerrar la reemplaza. El formulario de usuarios compara su estado con el inicial y, si hay cambios, usa `ConfirmDialog` antes de cerrar.
- `services/` encapsula las llamadas Axios; `utils/validaciones*.js` repiten las validaciones del servidor con las mismas claves de error.
- La renovación reutiliza el formulario de apertura (`Prestamos.jsx` con `modo="renovacion"`).
- Impresión: el recibo se monta en una zona aparte y el CSS de impresión oculta el resto; `@page` cambia entre A4 y 80 mm.
- No se escribe nada sensible en la consola; no hay credenciales en el frontend.

## 7. Seguridad

Consultas preparadas en todo el backend; contraseñas con `password_hash`; cookie `HttpOnly`, `SameSite=Lax` y `Secure` (se activa sola cuando la petición llega por HTTPS); credenciales fuera de Git (la base de datos y el correo están solo en `backend/src/config/config.php` y `despliegue/config.hosting.php`, ambos en `.gitignore`; en el repositorio solo hay las plantillas `config.example.php` y `config.hosting.example.php`, con valores de relleno); errores
internos solo en el log; validación del lado del servidor aunque ya exista en React. Al publicar se cambian las contraseñas
iniciales y se configuran los orígenes CORS reales.

### Usuarios y contraseñas

`UsuarioService` concentra las reglas: roles válidos (Administrador y Cajero), contraseña de mínimo 8 caracteres con mayúscula, minúscula y número, nombre con letras, usuario de 3 a 50 caracteres permitidos, y protección del administrador (no puede inactivarse ni quitarse el rol a sí mismo y siempre queda uno activo). Dar o quitar el rol Administrador, o crear uno, exige `claveAdmin`, que se verifica con `password_verify` contra el usuario de la sesión. Restablecer la clave de otro usuario es exclusivo del Administrador; la propia clave se cambia en `PUT /api/auth/clave` con la actual. Los usuarios nunca se eliminan: solo pasan a Activo o Inactivo.

## 8. Pruebas

Las pruebas automatizadas están en `tests/` y se ejecutan con `php tests/ejecutar.php` (cálculo de amortizaciones, pagos, cancelaciones, reglas de negocio reglas de crédito y reglas de usuarios; no necesitan base de datos).
