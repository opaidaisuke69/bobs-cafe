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
            $stmt = $db->prepare("INSERT INTO orders (order_number, order_type, table_number, subtotal, discount_percentage, discount_amount, vat_amount, total, payment_method, cash_received, change_amount, reference_number, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())");
            $stmt->execute([
                $data['order_number'], $data['order_type'], $data['table_number'] ?? null,
                $data['subtotal'] ?? 0, $data['discount_percentage'] ?? 0, $data['discount_amount'] ?? 0,
                $data['vat_amount'] ?? 0, $data['total'] ?? 0, $data['payment_method'] ?? 'Cash',
                $data['cash_received'] ?? null, $data['change_amount'] ?? null, $data['reference_number'] ?? null, $status
            ]);
            $orderId = $db->lastInsertId();

            // Insert items and deduct ingredients
            $itemStmt = $db->prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
            $recipeStmt = $db->prepare("SELECT * FROM recipes WHERE product_id = ?");
            $deductStmt = $db->prepare("UPDATE ingredients SET quantity = quantity - ? WHERE id = ?");

            foreach ($data['items'] as $item) {
                $itemStmt->execute([$orderId, $item['product_id'], $item['quantity'], $item['price']]);

                // Deduct ingredients based on recipe
                $recipeStmt->execute([$item['product_id']]);
                foreach ($recipeStmt->fetchAll() as $recipe) {
                    $deductStmt->execute([$recipe['quantity'] * $item['quantity'], $recipe['ingredient_id']]);
                }
            }

            // Generate receipt
            $receiptNumber = 'RC-' . str_pad($orderId, 6, '0', STR_PAD_LEFT);
            $db->prepare("INSERT INTO receipts (order_id, receipt_number, created_at) VALUES (?, ?, NOW())")
               ->execute([$orderId, $receiptNumber]);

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
            echo json_encode(['message' => 'Error creating order: ' . $e->getMessage()]);
        }
    }

    public function updateStatus($params) {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        // If trying to mark as completed, check if payment is done
        if ($data['status'] === 'completed') {
            $order = $db->prepare("SELECT payment_method FROM orders WHERE id = ?");
            $order->execute([$params['id']]);
            $row = $order->fetch();
            if ($row && $row['payment_method'] === 'Pending') {
                http_response_code(400);
                echo json_encode(['message' => 'Cannot complete order. Payment is still pending.']);
                return;
            }
        }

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

        $stmt = $db->prepare("SELECT o.* FROM orders o WHERE o.table_number = ? AND (o.payment_method IN ('Pending', 'Counter') OR o.payment_method IS NULL) AND o.status NOT IN ('completed', 'cancelled') AND o.status = 'pending' ORDER BY o.created_at DESC");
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
            $stmt = $db->prepare("UPDATE orders SET payment_method = ?, reference_number = ?, cash_received = ?, status = 'completed', updated_at = NOW() WHERE id IN ({$placeholders})");
            $params = [$data['payment_method'], $data['reference_number'], $data['cash_received']];
            $params = array_merge($params, $orderIds);
            $stmt->execute($params);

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

        // Check orders table - only show if not already paid
        $stmt = $db->prepare("SELECT * FROM orders WHERE order_number = ? AND payment_method IN ('Pending', 'Counter') AND status = 'pending'");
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
                $recipeStmt = $db->prepare("SELECT * FROM recipes WHERE product_id = ?");
                $deductStmt = $db->prepare("UPDATE ingredients SET quantity = quantity - ? WHERE id = ?");

                foreach ($items as $item) {
                    $itemStmt->execute([$orderId, $item['product_id'], $item['quantity'], $item['price']]);

                    // Deduct ingredients
                    $recipeStmt->execute([$item['product_id']]);
                    foreach ($recipeStmt->fetchAll() as $recipe) {
                        $deductStmt->execute([$recipe['quantity'] * $item['quantity'], $recipe['ingredient_id']]);
                    }
                }

                // Delete from pending
                $db->prepare("DELETE FROM pending_customer_orders WHERE id = ?")->execute([$pendingId]);

            } else {
                // Regular order already in orders table
                $stmt = $db->prepare("UPDATE orders SET payment_method = ?, reference_number = ?, cash_received = ?, status = 'preparing', updated_at = NOW() WHERE id = ?");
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

            $db->commit();
            echo json_encode(['message' => 'Payment processed', 'receipt_number' => $receiptNumber]);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(500);
            echo json_encode(['message' => 'Error processing payment: ' . $e->getMessage()]);
        }
    }
}
