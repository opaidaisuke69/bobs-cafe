<?php
date_default_timezone_set('Asia/Manila');
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/config/Database.php';
require_once __DIR__ . '/middleware/Auth.php';
require_once __DIR__ . '/routes/Router.php';

$router = new Router();

// Auth routes
$router->post('/api/auth/login', 'AuthController@login');

// Dashboard
$router->get('/api/dashboard/stats', 'DashboardController@stats', true);
$router->get('/api/dashboard/sales-chart', 'DashboardController@salesChart', true);
$router->get('/api/dashboard/top-products', 'DashboardController@topProducts', true);

// Products
$router->get('/api/products', 'ProductController@index', true);
$router->post('/api/products', 'ProductController@store', true);
$router->put('/api/products/{id}', 'ProductController@update', true);
$router->delete('/api/products/{id}', 'ProductController@destroy', true);

// Categories
$router->get('/api/categories', 'CategoryController@index', true);
$router->post('/api/categories', 'CategoryController@store', true);
$router->put('/api/categories/{id}', 'CategoryController@update', true);
$router->delete('/api/categories/{id}', 'CategoryController@destroy', true);

// Ingredients
$router->get('/api/ingredients', 'IngredientController@index', true);
$router->post('/api/ingredients', 'IngredientController@store', true);
$router->put('/api/ingredients/{id}', 'IngredientController@update', true);
$router->delete('/api/ingredients/{id}', 'IngredientController@destroy', true);

// Suppliers
$router->get('/api/suppliers', 'SupplierController@index', true);
$router->post('/api/suppliers', 'SupplierController@store', true);
$router->put('/api/suppliers/{id}', 'SupplierController@update', true);
$router->delete('/api/suppliers/{id}', 'SupplierController@destroy', true);

// Purchase Orders
$router->get('/api/purchase-orders', 'PurchaseOrderController@index', true);
$router->post('/api/purchase-orders', 'PurchaseOrderController@store', true);
$router->put('/api/purchase-orders/{id}/status', 'PurchaseOrderController@updateStatus', true);

// Production
$router->get('/api/productions', 'ProductionController@index', true);
$router->post('/api/productions', 'ProductionController@store', true);

// Disposal
$router->get('/api/disposals', 'DisposalController@index', true);
$router->post('/api/disposals', 'DisposalController@store', true);

// Orders
$router->get('/api/orders', 'OrderController@index', true);
$router->get('/api/orders/by-table', 'OrderController@byTable', true);
$router->get('/api/orders/by-number', 'OrderController@byNumber', true);
$router->post('/api/orders', 'OrderController@store', true);
$router->post('/api/orders/pay-table', 'OrderController@payTable', true);
$router->post('/api/orders/pay-order', 'OrderController@payOrder', true);
$router->put('/api/orders/{id}/status', 'OrderController@updateStatus', true);

// Settings
$router->get('/api/settings', 'SettingsController@index', true);
$router->put('/api/settings/vat', 'SettingsController@updateVat', true);
$router->put('/api/settings/discounts', 'SettingsController@updateDiscounts', true);
$router->put('/api/settings/password', 'SettingsController@changePassword', true);
$router->get('/api/settings/users', 'SettingsController@getUsers', true);
$router->post('/api/settings/users', 'SettingsController@createUser', true);
$router->put('/api/settings/users/{id}', 'SettingsController@updateUser', true);
$router->delete('/api/settings/users/{id}', 'SettingsController@deleteUser', true);

// Reports
$router->get('/api/reports', 'ReportController@index', true);
$router->get('/api/reports/export', 'ReportController@export', true);

// Customer (no auth required)
$router->get('/api/menu/products', 'MenuController@products');
$router->get('/api/menu/categories', 'MenuController@categories');
$router->post('/api/customer/orders', 'CustomerOrderController@store');
$router->get('/api/customer/orders/{orderNumber}', 'CustomerOrderController@track');

// Upload
$router->post('/api/upload', 'UploadController@store', true);

$router->dispatch();
