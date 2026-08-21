<?php
class OrderController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $status = $_GET['status'] ?? '';

        $sql = "SELECT o.*, COUNT(oi.id) as items FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id WHERE 1=1";
        $params = [];

        if ($status && $status !== 'all') {
            if (strpos($status, ',') !== false) {
                $statuses = explode(',', $status);
                $placeholders = implode(',', array_fill(0, count($statuses), '?'));
                $sql .= " AND o.status IN ({$placeholders})";
                $params = array_merge($params, $statuses);
            } else {
                $sql .= " AND o.status = ?";
                $params[] = $status;
            }
        }

        $sql .= " GROUP BY o.id ORDER BY o.created_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $orders = $stmt->fetchAll();

        // Get items for each order
        $itemStmt = $db->prepare("SELECT oi.*, p.name FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?");
        foreach ($orders as &$order) {
            $itemStmt->execute([$order['id']]);
            $order['items'] = array_map(function($item) {
                return ['name' => $item['name'], 'qty' => $item['quantity']];
            }, $itemStmt->fetchAll());
        }

        echo json_encode($orders);
    }

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->beginTransaction();
        try {
            $status = 'preparing';
            $paymentStatus = ($data['payment_method'] === 'Pending') ? 'pending' : 'paid';

            // Validate required fields
            if (empty($data['order_number']) || empty($data['items'])) {
                throw new Exception('Missing order_number or items');
            }

            $stmt = $db->prepare("INSERT INTO orders (order_number, order_type, table_number, subtotal, discount_percentage, discount_amount, vat_amount, total, payment_method, payment_status, cash_received, change_amount, reference_number, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())");
            $stmt->execute([
                $data['order_number'], $data['order_type'] ?? 'take_out', $data['table_number'] ?? null,
                $data['subtotal'] ?? 0, $data['discount_percentage'] ?? 0, $data['discount_amount'] ?? 0,
                $data['vat_amount'] ?? 0, $data['total'] ?? 0, $data['payment_method'] ?? 'Cash', $paymentStatus,
                $data['cash_received'] ?? null, $data['change_amount'] ?? null, $data['reference_number'] ?? null, $status
            ]);
            $orderId = $db->lastInsertId();

            // Insert items and deduct ingredients
            $itemStmt = $db->prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
            $recipeStmt = $db->prepare("SELECT r.*, i.name as ingredient_name, i.quantity as available FROM recipes r JOIN ingredients i ON i.id = r.ingredient_id WHERE r.product_id = ?");
            $deductStmt = $db->prepare("UPDATE ingredients SET quantity = quantity - ? WHERE id = ?");

            // First, validate all ingredients have sufficient stock
            foreach ($data['items'] as $item) {
                $recipeStmt->execute([$item['product_id']]);
                $recipes = $recipeStmt->fetchAll();
                foreach ($recipes as $recipe) {
                    $needed = $recipe['quantity'] * $item['quantity'];
                    if ($recipe['available'] < $needed) {
                        throw new Exception("Insufficient stock for ingredient: {$recipe['ingredient_name']}");
                    }
                }
            }

            // All checks passed, now insert and deduct
            foreach ($data['items'] as $item) {
                $itemStmt->execute([$orderId, $item['product_id'], $item['quantity'], $item['price']]);

                // Deduct ingredients based on recipe
                $recipeStmt->execute([$item['product_id']]);
                $recipes = $recipeStmt->fetchAll();
                foreach ($recipes as $recipe) {
                    $deductStmt->execute([$recipe['quantity'] * $item['quantity'], $recipe['ingredient_id']]);
                }
            }

            // Generate receipt
            $receiptNumber = 'RC-' . date('ymd') . '-' . str_pad($orderId, 4, '0', STR_PAD_LEFT);
            $db->prepare("INSERT INTO receipts (order_id, receipt_number, created_at) VALUES (?, ?, NOW())")
               ->execute([$orderId, $receiptNumber]);

            // Record production for each item
            $prodStmt = $db->prepare("INSERT INTO productions (product_id, quantity, status, produced_at, created_at) VALUES (?, ?, 'completed', NOW(), NOW())");
            foreach ($data['items'] as $item) {
                $prodStmt->execute([$item['product_id'], $item['quantity']]);
            }

            $db->commit();
            echo json_encode([
                'id' => $orderId,
                'order_number' => $data['order_number'],
                'receipt_number' => $receiptNumber,
                'message' => 'Order placed'
            ]);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(500);
            echo json_encode(['message' => $e->getMessage()]);
        }
    }

    public function updateStatus($params) {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$data['status'], $params['id']]);
        echo json_encode(['message' => 'Order status updated']);
    }

    public function byTable() {
        $db = Database::getInstance()->getConnection();
        $tableNumber = $_GET['table_number'] ?? '';

        if (!$tableNumber) {
            echo json_encode([]);
            return;
        }

        $stmt = $db->prepare("SELECT o.* FROM orders o WHERE o.table_number = ? AND o.payment_status = 'pending' AND o.status NOT IN ('cancelled') ORDER BY o.created_at DESC");
        $stmt->execute([$tableNumber]);
        $orders = $stmt->fetchAll();

        $itemStmt = $db->prepare("SELECT oi.quantity as qty, oi.price, p.name FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?");
        foreach ($orders as &$order) {
            $itemStmt->execute([$order['id']]);
            $order['items'] = $itemStmt->fetchAll();
        }

        echo json_encode($orders);
    }

    public function payTable() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->beginTransaction();
        try {
            $orderIds = $data['order_ids'];
            $placeholders = implode(',', array_fill(0, count($orderIds), '?'));

            // Update all orders to paid
            $stmt = $db->prepare("UPDATE orders SET payment_method = ?, payment_status = 'paid', reference_number = ?, cash_received = ?, updated_at = NOW() WHERE id IN ({$placeholders})");
            $params = [$data['payment_method'], $data['reference_number'], $data['cash_received']];
            $params = array_merge($params, $orderIds);
            $stmt->execute($params);

            // Record production for each order's items
            $itemStmt = $db->prepare("SELECT product_id, quantity FROM order_items WHERE order_id IN ({$placeholders})");
            $itemStmt->execute($orderIds);
            $items = $itemStmt->fetchAll();

            $prodStmt = $db->prepare("INSERT INTO productions (product_id, quantity, status, produced_at, created_at) VALUES (?, ?, 'completed', NOW(), NOW())");
            foreach ($items as $item) {
                $prodStmt->execute([$item['product_id'], $item['quantity']]);
            }

            $db->commit();
            echo json_encode(['message' => 'Table payment processed']);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(500);
            echo json_encode(['message' => 'Error processing payment']);
        }
    }

    public function byNumber() {
        $db = Database::getInstance()->getConnection();
        $orderNumber = $_GET['order_number'] ?? '';

        if (!$orderNumber) {
            http_response_code(400);
            echo json_encode(['message' => 'Order number required']);
            return;
        }

        // Check pending_customer_orders first (unpaid QR orders)
        $stmt = $db->prepare("SELECT * FROM pending_customer_orders WHERE order_number = ?");
        $stmt->execute([$orderNumber]);
        $pending = $stmt->fetch();

        if ($pending) {
            $items = json_decode($pending['items'], true);
            $pending['items'] = array_map(function($item) use ($db) {
                $p = $db->prepare("SELECT name FROM products WHERE id = ?");
                $p->execute([$item['product_id']]);
                $product = $p->fetch();
                return ['name' => $product ? $product['name'] : 'Unknown', 'qty' => $item['quantity'], 'price' => $item['price']];
            }, $items);
            $pending['source'] = 'pending';
            echo json_encode($pending);
            return;
        }

        // Check orders table - only show if payment not yet done
        $stmt = $db->prepare("SELECT * FROM orders WHERE order_number = ? AND payment_status = 'pending'");
        $stmt->execute([$orderNumber]);
        $order = $stmt->fetch();

        if (!$order) {
            http_response_code(404);
            echo json_encode(['message' => 'Order not found or already paid']);
            return;
        }

        $items = $db->prepare("SELECT oi.quantity as qty, oi.price, p.name FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?");
        $items->execute([$order['id']]);
        $order['items'] = $items->fetchAll();

        echo json_encode($order);
    }

    public function payOrder() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->beginTransaction();
        try {
            $orderId = $data['order_id'] ?? null;
            $pendingId = $data['pending_id'] ?? null;

            if ($pendingId) {
                // This is a pending customer order - move it to orders table
                $pending = $db->prepare("SELECT * FROM pending_customer_orders WHERE id = ?");
                $pending->execute([$pendingId]);
                $pendingOrder = $pending->fetch();

                if (!$pendingOrder) {
                    throw new Exception('Pending order not found');
                }

                $items = json_decode($pendingOrder['items'], true);

                // Insert into orders table
                $stmt = $db->prepare("INSERT INTO orders (order_number, order_type, table_number, subtotal, vat_amount, total, payment_method, cash_received, reference_number, status, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'preparing', 'customer_qr', NOW())");
                $stmt->execute([
                    $pendingOrder['order_number'],
                    $pendingOrder['order_type'],
                    $pendingOrder['table_number'],
                    $pendingOrder['total'],
                    $data['total'] - $pendingOrder['total'], // vat portion
                    $data['total'],
                    $data['payment_method'],
                    $data['cash_received'],
                    $data['reference_number']
                ]);
                $orderId = $db->lastInsertId();

                // Insert order items and deduct ingredients
                $itemStmt = $db->prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
                $recipeStmt = $db->prepare("SELECT r.*, i.name as ingredient_name, i.quantity as available FROM recipes r JOIN ingredients i ON i.id = r.ingredient_id WHERE r.product_id = ?");
                $deductStmt = $db->prepare("UPDATE ingredients SET quantity = quantity - ? WHERE id = ?");

                // Validate stock first
                foreach ($items as $item) {
                    $recipeStmt->execute([$item['product_id']]);
                    $recipes = $recipeStmt->fetchAll();
                    foreach ($recipes as $recipe) {
                        $needed = $recipe['quantity'] * $item['quantity'];
                        if ($recipe['available'] < $needed) {
                            throw new Exception("Insufficient stock for ingredient: {$recipe['ingredient_name']}");
                        }
                    }
                }

                // All checks passed, insert and deduct
                foreach ($items as $item) {
                    $itemStmt->execute([$orderId, $item['product_id'], $item['quantity'], $item['price']]);

                    $recipeStmt->execute([$item['product_id']]);
                    foreach ($recipeStmt->fetchAll() as $recipe) {
                        $deductStmt->execute([$recipe['quantity'] * $item['quantity'], $recipe['ingredient_id']]);
                    }
                }

                // Delete from pending
                $db->prepare("DELETE FROM pending_customer_orders WHERE id = ?")->execute([$pendingId]);

            } else {
                // Regular order already in orders table - update payment info
                $stmt = $db->prepare("UPDATE orders SET payment_method = ?, payment_status = 'paid', reference_number = ?, cash_received = ?, updated_at = NOW() WHERE id = ?");
                $stmt->execute([$data['payment_method'], $data['reference_number'], $data['cash_received'], $orderId]);
            }

            // Generate receipt
            $receiptNumber = 'RC-' . str_pad($orderId, 6, '0', STR_PAD_LEFT);
            $existing = $db->prepare("SELECT id FROM receipts WHERE order_id = ?");
            $existing->execute([$orderId]);
            if (!$existing->fetch()) {
                $db->prepare("INSERT INTO receipts (order_id, receipt_number, created_at) VALUES (?, ?, NOW())")
                   ->execute([$orderId, $receiptNumber]);
            }

            // Record production for each item in this order
            $orderItems = $db->prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?");
            $orderItems->execute([$orderId]);
            $prodStmt = $db->prepare("INSERT INTO productions (product_id, quantity, status, produced_at, created_at) VALUES (?, ?, 'completed', NOW(), NOW())");
            foreach ($orderItems->fetchAll() as $item) {
                $prodStmt->execute([$item['product_id'], $item['quantity']]);
            }

            $db->commit();
            echo json_encode(['message' => 'Payment processed', 'receipt_number' => $receiptNumber]);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(500);
            echo json_encode(['message' => 'Error processing payment: ' . $e->getMessage()]);
        }
    }
}
