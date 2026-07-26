-- Cafe BOBS Database Schema
CREATE DATABASE IF NOT EXISTS cafe_bobs CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cafe_bobs;

-- Users & Roles
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- Categories
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_name (name)
);

-- Products
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    category_id INT,
    description TEXT,
    image VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_category (category_id),
    INDEX idx_name (name)
);

-- Ingredients (Raw Materials)
CREATE TABLE ingredients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
    min_stock DECIMAL(10,2) NOT NULL DEFAULT 0,
    cost DECIMAL(10,2) NOT NULL DEFAULT 0,
    expiration_date DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_name (name)
);

-- Recipes (links products to ingredients)
CREATE TABLE recipes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    ingredient_id INT NOT NULL,
    quantity DECIMAL(10,4) NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE,
    INDEX idx_product (product_id)
);

-- Suppliers
CREATE TABLE suppliers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    company_name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(100),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL
);

-- Purchase Orders
CREATE TABLE purchase_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    supplier_id INT NOT NULL,
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    delivery_date DATE,
    status ENUM('pending', 'ordered', 'delivered', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
    INDEX idx_status (status)
);

-- Purchase Order Items
CREATE TABLE purchase_order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    purchase_order_id INT NOT NULL,
    ingredient_id INT NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- Productions
CREATE TABLE productions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    status ENUM('completed', 'failed') DEFAULT 'completed',
    produced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id),
    INDEX idx_date (produced_at)
);

-- Disposals
CREATE TABLE disposals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ingredient_id INT NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    reason ENUM('Rotten', 'Expired', 'Damaged', 'Wasted') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- Orders
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(20) UNIQUE NOT NULL,
    order_type ENUM('dine_in', 'take_out') NOT NULL,
    table_number INT NULL,
    subtotal DECIMAL(12,2) DEFAULT 0,
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    vat_amount DECIMAL(12,2) DEFAULT 0,
    total DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(50),
    cash_received DECIMAL(12,2) NULL,
    change_amount DECIMAL(12,2) NULL,
    reference_number VARCHAR(100) NULL,
    status ENUM('pending', 'preparing', 'ready', 'completed', 'cancelled') DEFAULT 'pending',
    source ENUM('pos', 'customer_qr') DEFAULT 'pos',
    cashier_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (cashier_id) REFERENCES users(id),
    INDEX idx_status (status),
    INDEX idx_order_number (order_number),
    INDEX idx_created (created_at)
);

-- Order Items
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id),
    INDEX idx_order (order_id)
);

-- Receipts
CREATE TABLE receipts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    receipt_number VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- Settings (key-value store)
CREATE TABLE settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    `key` VARCHAR(100) UNIQUE NOT NULL,
    `value` TEXT NOT NULL,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP
);

-- Audit Logs
CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INT,
    details JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_action (action),
    INDEX idx_created (created_at)
);

-- Seed data
INSERT INTO users (name, email, password, role) VALUES
('Admin', 'admin@cafebobs.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin'),
('Staff', 'staff@cafebobs.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'staff');
-- Default password: "password"

INSERT INTO categories (name, description) VALUES
('Coffee', 'Hot and iced coffee drinks'),
('Non Coffee', 'Non-coffee beverages'),
('Milk Tea', 'Classic and flavored milk teas'),
('Drinks', 'Refreshing beverages'),
('Pastries', 'Freshly baked goods'),
('Bread', 'Artisan bread'),
('Desserts', 'Sweet treats and cakes'),
('Snacks', 'Light bites');

INSERT INTO ingredients (name, unit, quantity, min_stock, cost) VALUES
('Coffee Beans', 'kg', 15, 5, 850),
('Milk', 'liters', 20, 10, 95),
('Sugar', 'kg', 8, 3, 65),
('Chocolate Syrup', 'liters', 5, 2, 320),
('Flour', 'kg', 12, 5, 55),
('Butter', 'kg', 4, 2, 420),
('Cheese', 'kg', 3, 1, 580),
('Cups (16oz)', 'pcs', 500, 100, 5),
('Straw', 'pcs', 1000, 200, 2),
('Ice', 'kg', 30, 10, 20),
('Matcha Powder', 'kg', 2, 1, 1200),
('Vanilla Syrup', 'liters', 3, 1, 380);

INSERT INTO settings (`key`, `value`) VALUES
('vat_enabled', '1'),
('vat_percentage', '12'),
('discount_senior', '20'),
('discount_pwd', '20');

INSERT INTO products (name, price, category_id, description, image) VALUES
('Caramel Latte', 165, 1, 'Smooth espresso with caramel drizzle', '☕'),
('Iced Americano', 135, 1, 'Bold espresso over ice', '🧊'),
('Matcha Frappe', 185, 2, 'Creamy matcha blended with ice', '🍵'),
('Classic Milk Tea', 120, 3, 'Pearl milk tea classic', '🧋'),
('Butter Croissant', 95, 5, 'Buttery flaky French pastry', '🥐'),
('Cheesecake Slice', 155, 7, 'Rich New York style cheesecake', '🍰'),
('Espresso', 110, 1, 'Pure bold espresso', '☕'),
('Mocha Frappe', 175, 1, 'Chocolate coffee blend', '☕');

INSERT INTO recipes (product_id, ingredient_id, quantity) VALUES
(1, 1, 0.02), (1, 2, 0.15), (1, 3, 0.01),
(2, 1, 0.02), (2, 10, 0.1),
(3, 11, 0.01), (3, 2, 0.15), (3, 10, 0.1),
(5, 5, 0.1), (5, 6, 0.05),
(7, 1, 0.02),
(8, 1, 0.02), (8, 4, 0.03), (8, 2, 0.15);

INSERT INTO suppliers (company_name, contact_person, phone, email, address) VALUES
('Bean Masters PH', 'Juan dela Cruz', '09171234567', 'juan@beanmasters.ph', 'Makati City'),
('Fresh Dairy Co.', 'Maria Santos', '09189876543', 'maria@freshdairy.ph', 'Quezon City'),
('Sweet Supplies Inc.', 'Pedro Reyes', '09201112233', 'pedro@sweetsupplies.ph', 'Pasig City');
