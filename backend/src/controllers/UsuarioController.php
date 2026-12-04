<?php
declare(strict_types=1);

/** Endpoints de usuarios. Todo el módulo es exclusivo del rol Administrador. */
final class UsuarioController
{
    public function listar(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        Respuesta::ok((new UsuarioService())->listar($_GET));
    }

    public function obtener(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        Respuesta::ok((new UsuarioService())->obtener(Peticion::id($parametros)));
    }

    public function crear(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        Respuesta::ok((new UsuarioService())->guardar(null, Peticion::json()), 201);
    }

    public function actualizar(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        Respuesta::ok((new UsuarioService())->guardar(Peticion::id($parametros), Peticion::json()));
    }

    public function cambiarEstado(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        $id = Peticion::id($parametros);
        $datos = Peticion::json();
        Respuesta::ok((new UsuarioService())->cambiarEstado($id, (string) ($datos['estado'] ?? '')));
    }

    public function cambiarClave(array $parametros): void
    {
        Sesion::requerirRol('Administrador');
        $id = Peticion::id($parametros);
        $datos = Peticion::json();
        Respuesta::ok((new UsuarioService())->cambiarClave($id, (string) ($datos['clave'] ?? '')));
    }
}
