<?php
declare(strict_types=1);

/**
 * Reglas del módulo Usuarios (solo Administrador).
 *  - El nombre de usuario es único y no se puede cambiar después de crearlo.
 *  - Nunca se eliminan: solo se inactivan (un usuario inactivo no puede iniciar sesión).
 *  - La contraseña se guarda con password_hash() y nunca se devuelve en ninguna respuesta.
 *  - La contraseña debe tener al menos 8 caracteres, con mayúscula, minúscula y número.
 *  - Para cambiar el rol de un usuario (dar o quitar Administrador) o crear un Administrador, el administrador que lo hace
 *    debe confirmar su identidad con su contraseña actual.
 *  - Cualquier usuario cambia su propia contraseña desde "Mi cuenta", indicando la actual (cambiarMiClave).
 *  - El nombre solo admite letras, espacios, punto, apóstrofe y guion (sin números).
 *  - Un administrador no puede desactivarse ni quitarse el rol a sí mismo, y siempre debe quedar
 *    al menos un administrador activo.
 */
final class UsuarioService
{
    public const ROLES = ['Administrador', 'Cajero'];
    public const CLAVE_MINIMA = 8;
    public const PATRON_NOMBRE = "/^\\p{L}[\\p{L} .'-]*$/u";

    /** Mensaje de error de una contraseña nueva, o null si cumple la política. */
    public static function errorClave(string $clave): ?string
    {
        if (ClienteValidador::largo($clave) < self::CLAVE_MINIMA) {
            return 'La contraseña debe tener al menos ' . self::CLAVE_MINIMA . ' caracteres.';
        }
        if (!preg_match('/\\p{Lu}/u', $clave) || !preg_match('/\\p{Ll}/u', $clave) || !preg_match('/\\d/', $clave)) {
            return 'La contraseña debe tener mayúscula, minúscula y número.';
        }
        return null;
    }

    public function __construct(private UsuarioModel $usuarios = new UsuarioModel())
    {
    }

    public function listar(array $q): array
    {
        $filtros = [
            'estado' => (string) ($q['estado'] ?? ''),
            'buscar' => substr(trim((string) ($q['buscar'] ?? '')), 0, 100),
        ];
        return array_map([$this, 'formato'], $this->usuarios->listar($filtros));
    }

    public function obtener(int $id): array
    {
        $fila = $this->usuarios->buscarPorId($id);
        if ($fila === null) {
            throw new ErrorApi('Usuario no encontrado.', 404);
        }
        return $this->formato($fila);
    }

    /** Crea (id null) o modifica un usuario. Al modificar solo cambian nombre y rol. */
    public function guardar(?int $id, array $datos): array
    {
        $actual = null;
        if ($id !== null) {
            $actual = $this->usuarios->buscarPorId($id);
            if ($actual === null) {
                throw new ErrorApi('Usuario no encontrado.', 404);
            }
        }

        $usuario = $actual['usuario'] ?? ClienteValidador::limpiar($datos['usuario'] ?? '');
        $nombre = ClienteValidador::limpiar($datos['nombre'] ?? '');
        $rol = ClienteValidador::limpiar($datos['rol'] ?? '');
        $clave = (string) ($datos['clave'] ?? '');

        $errores = [];
        if ($actual === null && !preg_match('/^[A-Za-z0-9._-]{3,50}$/', $usuario)) {
            $errores['usuario'] = 'Use de 3 a 50 caracteres: letras, números, punto, guion o guion bajo (sin espacios).';
        }
        $largoNombre = ClienteValidador::largo($nombre);
        if ($largoNombre < 2 || $largoNombre > 100) {
            $errores['nombre'] = 'Ingrese el nombre (entre 2 y 100 caracteres).';
        } elseif (!preg_match(self::PATRON_NOMBRE, $nombre)) {
            $errores['nombre'] = 'El nombre solo puede tener letras y espacios, sin números.';
        }
        if (!in_array($rol, self::ROLES, true)) {
            $errores['rol'] = 'Seleccione el rol.';
        }
        if ($actual === null && ($mensaje = self::errorClave($clave)) !== null) {
            $errores['clave'] = $mensaje;
        }
        if ($errores) {
            throw new ErrorApi('Revise los datos del usuario.', 422, $errores);
        }

        // Cambiar el rol (dar o quitar Administrador) y crear un Administrador exigen la contraseña de quien lo hace.
        $cambiaRol = $actual === null ? $rol === 'Administrador' : $rol !== $actual['rol'];
        if ($cambiaRol) {
            $this->confirmarAdministrador((string) ($datos['claveAdmin'] ?? ''));
        }

        if ($actual === null && $this->usuarios->existeUsuario($usuario)) {
            throw new ErrorApi('Ya existe un usuario con ese nombre.', 409, ['usuario' => 'Usuario ya registrado.']);
        }
        if ($actual !== null) {
            $this->protegerAdministrador($actual, $rol, $actual['estado']);
        }

        try {
            if ($actual === null) {
                $id = $this->usuarios->insertar($usuario, $nombre, password_hash($clave, PASSWORD_DEFAULT), $rol);
            } else {
                $this->usuarios->actualizar($id, $nombre, $rol);
            }
        } catch (PDOException $e) {
            // 1062 (MySQL) / 2601 / 2627 (SQL Server): dos guardados simultáneos con el mismo usuario
            if (in_array((int) ($e->errorInfo[1] ?? 0), [1062, 2601, 2627], true)) {
                throw new ErrorApi('Ya existe un usuario con ese nombre.', 409, ['usuario' => 'Usuario ya registrado.']);
            }
            throw $e;
        }
        return $this->obtener($id);
    }

    public function cambiarEstado(int $id, string $estado): array
    {
        if (!in_array($estado, ['Activo', 'Inactivo'], true)) {
            throw new ErrorApi('Estado inválido.', 422);
        }
        $actual = $this->usuarios->buscarPorId($id);
        if ($actual === null) {
            throw new ErrorApi('Usuario no encontrado.', 404);
        }
        $this->protegerAdministrador($actual, $actual['rol'], $estado);
        $this->usuarios->cambiarEstado($id, $estado);
        return $this->obtener($id);
    }

    /** Restablecimiento por un administrador (por ejemplo, si el usuario olvidó su contraseña). */
    public function cambiarClave(int $id, string $clave): array
    {
        $mensaje = self::errorClave($clave);
        if ($mensaje !== null) {
            throw new ErrorApi($mensaje, 422, ['clave' => $mensaje]);
        }
        $this->obtener($id); // 404 si no existe
        $this->usuarios->cambiarClave($id, password_hash($clave, PASSWORD_DEFAULT));
        return $this->obtener($id);
    }

    /** Cambio de la propia contraseña (cualquier rol): exige la contraseña actual. */
    public function cambiarMiClave(int $usuarioId, string $actual, string $nueva): void
    {
        $errores = [];
        if ($actual === '') {
            $errores['actual'] = 'Ingrese su contraseña actual.';
        }
        $mensaje = self::errorClave($nueva);
        if ($mensaje !== null) {
            $errores['clave'] = $mensaje;
        } elseif ($actual !== '' && $nueva === $actual) {
            $errores['clave'] = 'La contraseña nueva debe ser distinta de la actual.';
        }
        if ($errores) {
            throw new ErrorApi('Revise los datos.', 422, $errores);
        }

        $fila = $this->usuarios->buscarPorId($usuarioId);
        if ($fila === null || !password_verify($actual, (string) $fila['clave_hash'])) {
            throw new ErrorApi('Su contraseña actual no es correcta.', 422, ['actual' => 'Contraseña incorrecta.']);
        }
        $this->usuarios->cambiarClave($usuarioId, password_hash($nueva, PASSWORD_DEFAULT));
    }

    /** Verifica la contraseña del administrador conectado. */
    private function confirmarAdministrador(string $claveAdmin): void
    {
        if ($claveAdmin === '') {
            throw new ErrorApi('Confirme con su contraseña actual.', 422, ['claveAdmin' => 'Ingrese su contraseña para confirmar el cambio de rol.']);
        }
        $quien = $this->usuarios->buscarPorId((int) (Sesion::usuario()['id'] ?? 0));
        if ($quien === null || !password_verify($claveAdmin, (string) $quien['clave_hash'])) {
            throw new ErrorApi('Su contraseña no es correcta.', 422, ['claveAdmin' => 'Contraseña incorrecta.']);
        }
    }

    /** Impide que un administrador se desactive o se baje de rol a sí mismo, o que no quede ningún administrador activo. */
    private function protegerAdministrador(array $actual, string $nuevoRol, string $nuevoEstado): void
    {
        $dejaDeSerAdminActivo = $actual['rol'] === 'Administrador' && $actual['estado'] === 'Activo'
            && ($nuevoRol !== 'Administrador' || $nuevoEstado !== 'Activo');
        if (!$dejaDeSerAdminActivo) {
            return;
        }
        if ((int) $actual['id'] === (int) (Sesion::usuario()['id'] ?? 0)) {
            throw new ErrorApi('No puede desactivar su propio usuario ni quitarse el rol de Administrador.', 422);
        }
        if ($this->usuarios->contarAdministradoresActivos() <= 1) {
            throw new ErrorApi('Debe quedar al menos un administrador activo.', 422);
        }
    }

    private function formato(array $f): array
    {
        return [
            'id'      => (int) $f['id'],
            'usuario' => $f['usuario'],
            'nombre'  => $f['nombre'],
            'rol'     => $f['rol'],
            'estado'  => $f['estado'],
        ];
    }
}
