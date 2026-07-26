<?php
// Router for PHP built-in development server
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Serve static files directly
if ($uri !== '/' && file_exists(__DIR__ . $uri)) {
    return false;
}

// Route all requests to index.php
require_once __DIR__ . '/index.php';
