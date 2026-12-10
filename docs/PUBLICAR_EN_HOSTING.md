# Publicar el sistema en un hosting gratuito (versión MySQL)

Esta versión usa **MySQL / MariaDB** en lugar de SQL Server para poder alojarse en un hosting
compartido. El PHP, el React y toda la lógica de cálculo son los mismos. Los scripts SQL de SQL Server
siguen en `database/` y los de MySQL están en `database/mysql/`.

La rama para publicar es **`Host`** (MySQL / MariaDB); la rama `main` usa SQL Server y es la de desarrollo local. Antes de publicar,
pase los cambios de `main` a `Host` con `git merge main` y ejecute `publicar.ps1` estando en `Host`.

> La versión MySQL está publicada y funcionando en InfinityFree. Los cálculos (pruebas automáticas) no dependen de la base de datos. Al final hay una lista para comprobar el sitio después de publicar.

## Hosting sugerido: InfinityFree (gratis, sin tarjeta)
Según su página: PHP 8.4, MySQL 8.0 / MariaDB 11.4, 5 GB, FTP, .htaccess y SSL gratis. Confirme los límites actuales
en https://www.infinityfree.com antes de registrarse.

## Pasos
1. **Cuenta y sitio.** Cree la cuenta, un "hosting account" y un subdominio gratuito.
2. **Base de datos.** En el panel, MySQL Databases -> cree una base. Anote: *MySQL Hostname*, nombre completo de la base
   (con prefijo), usuario y clave.
3. **Importar los scripts.** Abra phpMyAdmin, seleccione la base e importe, en este orden:
   `database/mysql/01_estructura.sql`, `02_reglas_negocio.sql` y (opcional, datos de ejemplo) `03_datos_prueba.sql`.
4. **Configuración.** Copie `despliegue/config.hosting.example.php` como `despliegue/config.hosting.php` y complete
   `servidor`, `base`, `usuario` y `clave`. Ese archivo no se sube a Git.
5. **Armar la carpeta a subir.** En PowerShell, desde la carpeta del proyecto:
   ```
   .\publicar.ps1
   ```
   Compila React y deja todo en `publicar\htdocs`.
6. **Subir por FTP** (FileZilla; datos en el panel del hosting): todo el contenido de `publicar\htdocs` a la carpeta
   `htdocs` del hosting. Incluya los archivos que empiezan con punto (`.htaccess`, `app\.htaccess`).
7. **Abrir** `https://su-subdominio.infinityfreeapp.com` (o el que le asignen) y entrar con `administrador` / `Admin123*`.
   **Cambie esa clave** en *Mi cuenta* antes de compartir el enlace.

## Estructura en el hosting
```
htdocs/
  index.html, assets/        <- React compilado
  index.php, .htaccess       <- entrada de la API y rutas de React
  app/                       <- código PHP (bloqueado por web con .htaccess)
     src/ (incluye config/config.php con las claves), lib/, logs/
```

## Usuarios y contraseñas
Los usuarios se gestionan desde la pantalla **Usuarios** (solo Administrador) y cada uno cambia su contraseña en **Mi cuenta**. Los scripts de datos base crean `administrador` y `cajero`; cambie sus contraseñas al entrar por primera vez.
Si se perdiera el acceso del único administrador, genere un hash en su PC: `php -r "echo password_hash('NuevaClave1', PASSWORD_DEFAULT);"` y en phpMyAdmin (pestaña SQL):
```sql
UPDATE usuarios SET clave_hash = 'PEGUE_EL_HASH' WHERE usuario = 'administrador';
```

## Qué cambió respecto a SQL Server
| SQL Server | MySQL |
|---|---|
| `SEQUENCE` (números PR-/RC-) | tabla `secuencias` + `UPDATE ... LAST_INSERT_ID(valor + 1)` (atómico) |
| `OUTPUT INSERTED.id` | `lastInsertId()` |
| `SELECT TOP n` | `LIMIT n` |
| `WITH (UPDLOCK, HOLDLOCK)` | `SELECT ... FOR UPDATE` |
| índices únicos filtrados (`WHERE principal = 1`) | columna generada + índice único |
| `ISNULL`, `SYSDATETIME()`, `+` entre textos | `IFNULL`, `NOW()`, `CONCAT()` |
| error de clave duplicada 2601/2627 | 1062 |
| Autenticación de Windows | usuario y clave de MySQL |

## Lista de comprobación tras publicar
1. El login funciona y el dashboard muestra cifras (si cargó `03_datos_prueba.sql`: 11 clientes, 7 préstamos activos).
2. `https://su-sitio/api/salud` responde `baseDatos: conectada`.
3. Entrar como administrador, abrir Usuarios y Mi cuenta.
4. Crear un cliente y buscarlo en el modal.
5. Abrir un préstamo (prueba el contador `secuencias` y el bloqueo `FOR UPDATE`).
6. Cobrar un recibo e imprimirlo.
7. Renovar un préstamo.
Si algo falla, el detalle técnico queda en `app/logs/` (descárguelo por FTP) y el mensaje de la pantalla.

## Límites
- Hosting gratuito: puede suspender el sitio por inactividad o por exceso de uso; no es para producción real.
- El envío de recibos por correo requiere configurar SMTP (se probó con Gmail) y algunos hostings gratuitos limitan el correo.
- Las pruebas automáticas (`php tests/ejecutar.php`) siguen siendo válidas porque prueban los cálculos en PHP.
