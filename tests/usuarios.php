<?php
declare(strict_types=1);

/** Validaciones del módulo Usuarios que se resuelven antes de tocar la base de datos. */
require_once dirname(__DIR__) . '/backend/src/models/UsuarioModel.php';
require_once dirname(__DIR__) . '/backend/src/services/ClienteValidador.php';
require_once dirname(__DIR__) . '/backend/src/services/UsuarioService.php';

return function (): void {
    $servicio = new UsuarioService();
    $claves = function (array $datos) use ($servicio): array {
        try {
            $servicio->guardar(null, $datos);
        } catch (ErrorApi $e) {
            return $e->estado === 422 ? array_keys($e->errores) : ['otro:' . $e->estado];
        }
        return ['sin error'];
    };
    $bueno = ['usuario' => 'maria.perez', 'nombre' => 'María Pérez', 'rol' => 'Cajero', 'clave' => 'Clave1234'];

    verificar('usuario con espacios se rechaza', $claves(['usuario' => 'ana lopez'] + $bueno) === ['usuario']);
    verificar('usuario muy corto se rechaza', $claves(['usuario' => 'ab'] + $bueno) === ['usuario']);
    verificar('usuario con símbolos raros se rechaza', $claves(['usuario' => "a'; DROP"] + $bueno) === ['usuario']);
    verificar('nombre vacío se rechaza', $claves(['nombre' => ' '] + $bueno) === ['nombre']);
    verificar('rol inexistente se rechaza', $claves(['rol' => 'Usuario'] + $bueno) === ['rol']);
    verificar('rol vacío se rechaza', $claves(['rol' => ''] + $bueno) === ['rol']);
    verificar('clave corta se rechaza', $claves(['clave' => '1234567'] + $bueno) === ['clave']);
    verificar('sin clave se rechaza al crear', $claves(['clave' => ''] + $bueno) === ['clave']);
    verificar('varios errores a la vez', $claves([]) === ['usuario', 'nombre', 'rol', 'clave']);

    verificar('nombre con números se rechaza', $claves(['nombre' => 'Ana 2'] + $bueno) === ['nombre']);
    verificar('nombre con símbolos se rechaza', $claves(['nombre' => 'Ana <b>'] + $bueno) === ['nombre']);
    verificar('nombre con tilde, ñ, apóstrofe y guion se acepta (llega a la base)', !in_array('nombre', array_merge(...array_map(fn($n) => (function () use ($servicio, $n, $bueno) {
        try { $servicio->guardar(null, ['nombre' => $n, 'usuario' => 'x'] + $bueno); } catch (ErrorApi $e) { return array_keys($e->errores); } catch (Throwable) { return []; }
        return [];
    })(), ['José Ñuñez', "O'Brien", 'Ana-María Pérez Jr.'])), true));
    verificar('clave sin mayúscula se rechaza', $claves(['clave' => 'clave1234'] + $bueno) === ['clave']);
    verificar('clave sin minúscula se rechaza', $claves(['clave' => 'CLAVE1234'] + $bueno) === ['clave']);
    verificar('clave sin número se rechaza', $claves(['clave' => 'ClaveClave'] + $bueno) === ['clave']);
    verificar('política de clave: Clave1234 cumple', UsuarioService::errorClave('Clave1234') === null);

    $clave = fn(string $c) => (function () use ($servicio, $c) {
        try {
            $servicio->cambiarClave(1, $c);
        } catch (ErrorApi $e) {
            return [$e->estado, array_keys($e->errores)];
        }
        return null;
    })();
    verificar('cambiar clave: 7 caracteres se rechaza', $clave('1234567') === [422, ['clave']]);
    verificar('cambiar clave: sin número se rechaza', $clave('ClaveClave') === [422, ['clave']]);

    $mia = function (string $actual, string $nueva) use ($servicio) {
        try {
            $servicio->cambiarMiClave(1, $actual, $nueva);
        } catch (ErrorApi $e) {
            return [$e->estado, array_keys($e->errores)];
        }
        return null;
    };
    verificar('mi clave: sin la actual se rechaza', $mia('', 'Clave1234') === [422, ['actual']]);
    verificar('mi clave: la nueva débil se rechaza', $mia('Vieja1234', 'clave') === [422, ['clave']]);
    verificar('mi clave: igual a la actual se rechaza', $mia('Clave1234', 'Clave1234') === [422, ['clave']]);
    verificar('mi clave: actual y nueva vacías', $mia('', '') === [422, ['actual', 'clave']]);

    // Dar el rol de Administrador sin confirmar con la contraseña se rechaza antes de tocar la base de datos.
    verificar('crear Administrador sin confirmar contraseña se rechaza', $claves(['rol' => 'Administrador'] + $bueno) === ['claveAdmin']);

    $estado = function (string $e) use ($servicio) {
        try {
            $servicio->cambiarEstado(1, $e);
        } catch (ErrorApi $x) {
            return $x->estado;
        }
        return null;
    };
    verificar('estado inválido se rechaza', $estado('Borrado') === 422);
};
