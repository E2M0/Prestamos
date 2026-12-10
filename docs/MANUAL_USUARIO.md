# Manual de usuario

Ingrese con un usuario del sistema (ver `README.md`). El menú lateral da acceso a cada módulo; el encabezado muestra su perfil y
permite cerrar sesión.

## Convenciones de la interfaz

- En **Clientes**, **Tipos de préstamo** y **Usuarios**, la lista se ve en la pantalla con su buscador y sus botones *Editar* e *Inactivar*; el formulario se abre en una ventana (modal) con *Nuevo* o *Editar*.
- En las demás pantallas, elegir un registro se hace con un botón *Buscar / Seleccionar*: se abre una ventana con buscador y lista y se elige con **doble clic** sobre la fila (o un clic y el botón *Seleccionar*).
- La ventana abierta queda en la dirección de la página: si recarga, sigue abierta. Si hay cambios sin guardar, al cerrarla se pide confirmar si desea descartarlos.
- Los campos con error se marcan en rojo con el motivo. Los mensajes verdes confirman una acción.
- Nada importante se borra: los clientes, los tipos de préstamo y los usuarios se **inactivan**; los préstamos cambian de estado.

## Dashboard
Seis indicadores (clientes activos, préstamos activos, capital colocado, pagos recibidos, cuotas vencidas y mora pendiente), tres
gráficos y la actividad reciente. Al abrirlo, la mora de las cuotas vencidas se actualiza a la fecha de hoy.

## Clientes y garantes
1. **Nuevo cliente:** presione *Nuevo*; se abre el formulario en una ventana con pestañas. Complete datos personales, dirección, teléfonos, **datos crediticios** (límite de crédito entre RD$ 5,000 y RD$ 10,000,000 y su clasificación: A más de 1,000,000, B más de 100,000 hasta 1,000,000, C hasta 100,000), datos laborales y, si desea, familiares y hasta **tres referencias** (de 0 a 3; ambos opcionales, pero si llena una, nombre y teléfono son obligatorios).
   El número de documento se valida según su tipo (cédula, pasaporte, RNC…).
2. **Garante:** escriba su documento. Si ya existe, sus datos se cargan solos; si no, se registra una persona nueva. Una persona
   que ya es cliente puede ser garante sin duplicarse.
3. **Modificar:** en la lista, busque al cliente y presione *Editar*; cambie los datos y guarde. Para **inactivar** o **activar** use el botón de la misma fila.
4. Un cliente inactivo no puede recibir préstamos nuevos.

## Tipos de préstamo
La lista muestra los tipos con su cantidad de préstamos. *Nuevo* y *Editar* abren el formulario (nombre y descripción) en una ventana. *Inactivar* quita el tipo de la apertura de préstamos nuevos; los préstamos existentes no cambian.

## Apertura de préstamos
1. **Seleccione el cliente.** Verá su límite de crédito, el capital pendiente y el **disponible** (límite − capital pendiente de sus préstamos activos).
2. Elija el **tipo de préstamo** (o cree uno con *Nuevo tipo* sin salir de la pantalla), el **monto**, el **plazo** (cantidad de cuotas),
   la **tasa mensual**, el **tipo de plazo** (diario, semanal, quincenal, mensual…) y el **tipo de amortización**.
3. Defina la **mora** (porcentaje de la cuota o monto fijo) y el **seguro** (fijo en cada cuota o repartido).
4. Indique el **gasto de cierre**. Si marca *Financiar el gasto de cierre*, se reparte dentro de las cuotas y el cliente recibe el monto completo; si no lo marca, se descuenta del desembolso.
5. Revise la **fecha de apertura** y la del **primer pago** (el sistema sugiere una; puede cambiarla).
6. Presione **Calcular**: aparece la tabla de amortización, el desembolso y los totales. No se guarda nada todavía.
7. Si todo está bien, **Guardar** y confirme. Si cambia cualquier dato, debe calcular de nuevo.

> En **saldo fijo** solo se muestra la primera cuota: las demás se generan al saldar la anterior.

### Límites que valida el sistema al abrir un préstamo
Si un dato los supera, el campo se marca en rojo con el motivo y no se puede calcular ni guardar. Estos valores son políticas de la empresa guardadas en la base (`reglas_negocio`). Si la empresa cambia su política, el administrador de la base de datos los modifica sin cambiar el programa.

| Dato | Límite |
|---|---|
| Tasa de interés | De 0.5 % a 30 % mensual |
| Monto | Mínimo RD$ 1,000 y no más que el límite de crédito disponible del cliente |
| Mora en porcentaje | Hasta 10 % de la cuota |
| Mora en monto fijo | Hasta 5 % del monto del préstamo |
| Seguro total | Hasta 10 % del monto |
| Gasto de cierre | Hasta 10 % del monto |
| Interés total del préstamo | Hasta 300 % del capital (se comprueba al calcular la tabla; en saldo fijo, solo sobre la primera cuota) |

La cantidad de cuotas depende del tipo de plazo, por eso se elige primero el tipo de plazo: diario de 15 a 365, interdiario de 10 a 90, semanal de 4 a 52, intersemanal de 2 a 52, quincenal de 2 a 48, mensual de 1 a 36, trimestral de 1 a 40, semestral de 1 a 20 y anual de 1 a 15.

## Recibos de ingreso (cobros)
1. **Seleccionar préstamo** (por número, cliente o documento). Verá el resumen, la mora pendiente, las cuotas y los recibos anteriores.
2. Elija el **tipo de pago**:
   - **Pago normal:** se aplica a las cuotas más antiguas (seguro → mora → interés → gasto → capital).
   - **Solo mora:** paga únicamente la mora acumulada.
   - **Abono a capital:** reduce el capital de las cuotas aún no vencidas; elija **reducir cuota** (mismo plazo) o **reducir plazo** (menos cuotas). No se permite con mora pendiente.
3. Escriba el **monto** o use un valor sugerido (próxima cuota, total vencido, mora, abono máximo).
4. **Calcular pago** muestra cómo se repartiría. Si está bien, **Cobrar** y confirme.
5. Aparece el **recibo**: elija formato **A4** o **POS 80 mm** e **Imprimir**; **Compartir** envía un resumen en texto (menú del dispositivo o WhatsApp), **Copiar resumen**
   o envíelo por **correo** al del cliente o a uno que digite (el correo respeta el formato elegido; requiere configurar SMTP).
6. Doble clic en un recibo del historial para verlo o reimprimirlo.

## Renovación de préstamos
1. **Seleccione el cliente**; se listan sus préstamos activos.
2. Marque de **1 a 3** y elija la **base de saldo** de cada uno:
   - **Capital pendiente:** solo el capital que falta.
   - **Balance a la fecha:** capital + mora, interés, seguro y gasto de las cuotas ya exigibles.
   - **Balance general:** todo lo pendiente, incluidos intereses futuros.
3. Complete las condiciones del **préstamo nuevo** igual que en una apertura. Su monto debe cubrir los saldos a cancelar.
4. **Calcular** muestra los saldos, el descuento (lo que no se cobra) y el **desembolso final** (desembolso del nuevo − saldos).
5. **Renovar** y confirme: se generan los recibos de cancelación, los préstamos anteriores pasan a *Renovado* y se crea el nuevo, todo junto o nada.

## Usuarios (solo Administrador)
1. La lista muestra usuario, nombre, rol y estado, con buscador y filtro de estado.
2. **Nuevo:** indique usuario (letras, números, punto, guion y guion bajo; 3 a 50), nombre completo (sin números), rol (*Administrador* o *Cajero*) y contraseña con su confirmación.
3. **Editar:** puede cambiar nombre y rol; el usuario no se puede cambiar. Deje las contraseñas vacías para conservar la actual; si las llena, se restablece la contraseña de ese usuario.
4. Al crear un Administrador, o al dar o quitar ese rol a un usuario, se pide **su propia contraseña** para confirmar.
5. **Inactivar** o **Activar** con el botón de la fila. Un usuario inactivo no puede entrar. No puede inactivarse ni cambiarse el rol a sí mismo, y siempre debe quedar un Administrador activo.
6. Contraseña válida: mínimo 8 caracteres con mayúscula, minúscula y número.

## Mi cuenta (todos los roles)
Muestra su nombre, usuario, rol y estado. En *Seguridad de la cuenta* escriba su contraseña actual, la nueva y su confirmación, y presione *Actualizar contraseña*. La nueva debe cumplir la regla de contraseñas y ser distinta de la actual.

## Estados
- **Cuota:** Pendiente · Parcial (con pagos) · Vencida (fecha pasada sin pagos) · Pagada (todo cubierto, incluida la mora).
- **Préstamo:** Activo · Saldado (pagado por completo) · Renovado (cancelado por una renovación).
