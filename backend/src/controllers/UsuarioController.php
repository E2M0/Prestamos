<?php
declare(strict_types=1);

/** Endpoints de usuarios. Todo el módulo es exclusivo del rol Administrador. */
final class UsuarioController
{
    /** Lista usuarios con búsqueda y filtro de estado (parámetros de la URL). */
    public function listar(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        Respuesta::ok((new UsuarioService())->listar($_GET));
    }

    /** Devuelve un usuario por id. */
    public function obtener(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        Respuesta::ok((new UsuarioService())->obtener(Peticion::id($parametros)));
    }

    /** Crea un usuario. Si el rol es Administrador, el servicio exige la contraseña de quien lo crea. */
    public function crear(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        Respuesta::ok((new UsuarioService())->guardar(null, Peticion::json()), 201);
    }

    /** Modifica nombre y rol (el nombre de usuario no cambia). Un cambio de rol exige confirmar con la contraseña del administrador. */
    public function actualizar(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        Respuesta::ok((new UsuarioService())->guardar(Peticion::id($parametros), Peticion::json()));
    }

    /** Activa o inactiva un usuario; los usuarios no se eliminan. */
    public function cambiarEstado(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        $id = Peticion::id($parametros);
        $datos = Peticion::json();
        Respuesta::ok((new UsuarioService())->cambiarEstado($id, (string) ($datos['estado'] ?? '')));
    }

    /** Restablece la contraseña de otro usuario (caso de olvido). La propia contraseña se cambia en AuthController. */
    public function cambiarClave(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        $id = Peticion::id($parametros);
        $datos = Peticion::json();
        Respuesta::ok((new UsuarioService())->cambiarClave($id, (string) ($datos['clave'] ?? '')));
    }
}
