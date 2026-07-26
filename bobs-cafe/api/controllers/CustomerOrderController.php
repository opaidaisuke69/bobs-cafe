<?php
class CustomerOrderController {
    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        try {
            // If customer has a previous unpaid order from same table, delete it
            if (!empty($data['table_number'])) {
                $db->prepare("DELETE FROM pending_customer_orders WHERE table_number = ?")
                   ->execute([$data['table_number']]);
            }

            // Store in pending_customer_orders (NOT in orders table yet)
            $stmt = $db->prepare("INSERT INTO pending_customer_orders (order_number, order_type, table_number, items, total, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
            $stmt->execute([
                $data['order_number'],
                $data['order_type'],
                $data['table_number'],
                json_encode($data['items']),
                $data['total']
            ]);

            echo json_encode([
                'id' => $db->lastInsertId(),
                'order_number' => $data['order_number'],
                'message' => 'Order submitted. Please pay at the counter.'
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['message' => 'Error submitting order']);
        }
    }

    public function track($params) {
        $db = Database::getInstance()->getConnection();

        // First check if it's been paid (in orders table)
        $stmt = $db->prepare("SELECT * FROM orders WHERE order_number = ?");
        $stmt->execute([$params['orderNumber']]);
        $order = $stmt->fetch();

        if ($order) {
            $items = $db->prepare("SELECT oi.quantity as qty, oi.price, p.name FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?");
            $items->execute([$order['id']]);
            $order['items'] = $items->fetchAll();
            echo json_encode($order);
            return;
        }

        // Check pending orders
        $stmt = $db->prepare("SELECT * FROM pending_customer_orders WHERE order_number = ?");
        $stmt->execute([$params['orderNumber']]);
        $pending = $stmt->fetch();

        if ($pending) {
            $pending['status'] = 'pending';
            $items = json_decode($pending['items'], true);
            $pending['items'] = array_map(function($item) use ($db) {
                $p = $db->prepare("SELECT name FROM products WHERE id = ?");
                $p->execute([$item['product_id']]);
                $product = $p->fetch();
                return ['name' => $product ? $product['name'] : 'Item', 'qty' => $item['quantity'], 'price' => $item['price']];
            }, $items);
            echo json_encode($pending);
            return;
        }

        http_response_code(404);
        echo json_encode(['message' => 'Order not found']);
    }
}
