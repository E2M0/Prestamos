<?php
declare(strict_types=1);

/** Enrutador mínimo: asocia método + ruta (con parámetros {id}) a [Controlador, método]. */
final class Router
{
    private array $rutas = [];

    /**
     * Registra una ruta. El patrón admite parámetros con llaves, por ejemplo /api/clientes/{id}:
     * se convierte en una expresión regular con un grupo con nombre por cada parámetro.
     */
    public function agregar(string $metodo, string $patron, array $manejador): void
    {
        $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $patron) . '$#';
        $this->rutas[] = [strtoupper($metodo), $regex, $manejador];
    }

    // Atajos por método HTTP.
    public function get(string $patron, array $manejador): void    { $this->agregar('GET', $patron, $manejador); }
    public function post(string $patron, array $manejador): void   { $this->agregar('POST', $patron, $manejador); }
    public function put(string $patron, array $manejador): void    { $this->agregar('PUT', $patron, $manejador); }
    public function patch(string $patron, array $manejador): void  { $this->agregar('PATCH', $patron, $manejador); }

    /**
     * Busca la ruta que coincide con el método y la ruta de la petición y ejecuta su acción.
     * Responde 405 si la ruta existe pero con otro método, y 404 si no existe.
     */
    public function despachar(string $metodo, string $ruta): void
    {
        // Se ignora la barra final: /api/clientes/ equivale a /api/clientes.
        $ruta = rtrim($ruta, '/') ?: '/';
        $metodoRuta = false;

        // Se recorre la tabla en el orden en que se registró en routes/api.php.
        foreach ($this->rutas as [$m, $regex, $manejador]) {
            if (!preg_match($regex, $ruta, $coincidencias)) {
                continue;
            }
            if ($m !== strtoupper($metodo)) {
                $metodoRuta = true;
                continue;
            }
            // Solo se conservan los grupos con nombre (los parámetros de la ruta), no los índices numéricos.
            $parametros = array_filter($coincidencias, 'is_string', ARRAY_FILTER_USE_KEY);
            [$clase, $accion] = $manejador;
            // Cada petición crea su controlador; este responde y termina la ejecución.
            (new $clase())->$accion($parametros);
            return;
        }

        if ($metodoRuta) {
            Respuesta::error('Método no permitido.', 405);
        }
        Respuesta::error('Ruta no encontrada.', 404);
    }
}
