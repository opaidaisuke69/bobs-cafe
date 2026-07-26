<?php
class Router {
    private $routes = [];

    public function get($path, $handler, $auth = false) {
        $this->routes[] = ['method' => 'GET', 'path' => $path, 'handler' => $handler, 'auth' => $auth];
    }

    public function post($path, $handler, $auth = false) {
        $this->routes[] = ['method' => 'POST', 'path' => $path, 'handler' => $handler, 'auth' => $auth];
    }

    public function put($path, $handler, $auth = false) {
        $this->routes[] = ['method' => 'PUT', 'path' => $path, 'handler' => $handler, 'auth' => $auth];
    }

    public function delete($path, $handler, $auth = false) {
        $this->routes[] = ['method' => 'DELETE', 'path' => $path, 'handler' => $handler, 'auth' => $auth];
    }

    public function dispatch() {
        $requestMethod = $_SERVER['REQUEST_METHOD'];
        $requestUri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

        foreach ($this->routes as $route) {
            if ($route['method'] !== $requestMethod) continue;

            $pattern = preg_replace('/\{(\w+)\}/', '(?P<$1>[^/]+)', $route['path']);
            $pattern = "#^{$pattern}$#";

            if (preg_match($pattern, $requestUri, $matches)) {
                if ($route['auth']) {
                    Auth::validateToken();
                }

                $params = array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY);
                [$controllerName, $method] = explode('@', $route['handler']);

                require_once __DIR__ . "/../controllers/{$controllerName}.php";
                $controller = new $controllerName();
                $controller->$method($params);
                return;
            }
        }

        http_response_code(404);
        echo json_encode(['message' => 'Route not found']);
    }
}
