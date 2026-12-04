<?php
declare(strict_types=1);

/** Acceso a datos de la tabla usuarios (solo consultas preparadas). */
final class UsuarioModel
{
    public function buscarPorUsuario(string $usuario): ?array
    {
        $st = Database::conexion()->prepare(
            'SELECT id, usuario, nombre, clave_hash, rol, estado
               FROM usuarios
              WHERE usuario = ? LIMIT 1'
        );
        $st->execute([$usuario]);
        return $st->fetch() ?: null;
    }

    public function buscarPorId(int $id): ?array
    {
        $st = Database::conexion()->prepare(
            'SELECT id, usuario, nombre, clave_hash, rol, estado
               FROM usuarios
              WHERE id = ? LIMIT 1'
        );
        $st->execute([$id]);
        return $st->fetch() ?: null;
    }

    /** $f: buscar (usuario o nombre), estado (Activo|Inactivo|''). Nunca devuelve clave_hash. */
    public function listar(array $f): array
    {
        $where = [];
        $params = [];

        if (in_array($f['estado'] ?? '', ['Activo', 'Inactivo'], true)) {
            $where[] = 'u.estado = ?';
            $params[] = $f['estado'];
        }
        $buscar = trim((string) ($f['buscar'] ?? ''));
        if ($buscar !== '') {
            $patron = Sql::contiene($buscar);
            $where[] = '(u.usuario LIKE ? OR u.nombre LIKE ?)';
            array_push($params, $patron, $patron);
        }

        $sql = 'SELECT u.id, u.usuario, u.nombre, u.rol, u.estado
                  FROM usuarios AS u'
             . ($where ? ' WHERE ' . implode(' AND ', $where) : '')
             . ' ORDER BY u.usuario LIMIT 200';
        $st = Database::conexion()->prepare($sql);
        $st->execute($params);
        return $st->fetchAll();
    }

    /** ¿Existe otro usuario con ese nombre? (no distingue mayúsculas, según la colación de la BD). */
    public function existeUsuario(string $usuario, ?int $exceptoId = null): bool
    {
        $st = Database::conexion()->prepare('SELECT COUNT(*) FROM usuarios WHERE usuario = ? AND id <> ?');
        $st->execute([$usuario, $exceptoId ?? 0]);
        return (int) $st->fetchColumn() > 0;
    }

    public function insertar(string $usuario, string $nombre, string $claveHash, string $rol): int
    {
        $st = Database::conexion()->prepare(
            "INSERT INTO usuarios (usuario, nombre, clave_hash, rol, estado) VALUES (?, ?, ?, ?, 'Activo')"
        );
        $st->execute([$usuario, $nombre, $claveHash, $rol]);
        return (int) Database::conexion()->lastInsertId();
    }

    public function actualizar(int $id, string $nombre, string $rol): void
    {
        Database::conexion()
            ->prepare('UPDATE usuarios SET nombre = ?, rol = ? WHERE id = ?')
            ->execute([$nombre, $rol, $id]);
    }

    public function cambiarEstado(int $id, string $estado): void
    {
        Database::conexion()
            ->prepare('UPDATE usuarios SET estado = ? WHERE id = ?')
            ->execute([$estado, $id]);
    }

    public function cambiarClave(int $id, string $claveHash): void
    {
        Database::conexion()
            ->prepare('UPDATE usuarios SET clave_hash = ? WHERE id = ?')
            ->execute([$claveHash, $id]);
    }

    public function contarAdministradoresActivos(): int
    {
        $st = Database::conexion()->query(
            "SELECT COUNT(*) FROM usuarios WHERE rol = 'Administrador' AND estado = 'Activo'"
        );
        return (int) $st->fetchColumn();
    }
}
