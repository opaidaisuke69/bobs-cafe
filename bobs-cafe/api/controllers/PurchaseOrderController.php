<?php
class PurchaseOrderController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT po.*, s.company_name as supplier, COUNT(poi.id) as items_count
            FROM purchase_orders po
            LEFT JOIN suppliers s ON s.id = po.supplier_id
            LEFT JOIN purchase_order_items poi ON poi.purchase_order_id = po.id
            GROUP BY po.id ORDER BY po.created_at DESC
        ");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->beginTransaction();
        try {
            $total = array_reduce($data['items'], fn($sum, $item) => $sum + ($item['cost'] * $item['quantity']), 0);

            $stmt = $db->prepare("INSERT INTO purchase_orders (supplier_id, total, delivery_date, status, created_at) VALUES (?, ?, ?, 'pending', NOW())");
            $stmt->execute([$data['supplier_id'], $total, $data['delivery_date']]);
            $poId = $db->lastInsertId();

            $itemStmt = $db->prepare("INSERT INTO purchase_order_items (purchase_order_id, ingredient_id, quantity, cost) VALUES (?, ?, ?, ?)");
            foreach ($data['items'] as $item) {
                $itemStmt->execute([$poId, $item['ingredient_id'], $item['quantity'], $item['cost']]);
            }

            $db->commit();
            echo json_encode(['id' => $poId, 'message' => 'Purchase order created']);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(500);
            echo json_encode(['message' => 'Error creating purchase order']);
        }
    }

    public function updateStatus($params) {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->beginTransaction();
        try {
            $stmt = $db->prepare("UPDATE purchase_orders SET status = ?, updated_at = NOW() WHERE id = ?");
            $stmt->execute([$data['status'], $params['id']]);

            // If delivered, update ingredient quantities
            if ($data['status'] === 'delivered') {
                $items = $db->prepare("SELECT * FROM purchase_order_items WHERE purchase_order_id = ?");
                $items->execute([$params['id']]);

                $updateStmt = $db->prepare("UPDATE ingredients SET quantity = quantity + ? WHERE id = ?");
                foreach ($items->fetchAll() as $item) {
                    $updateStmt->execute([$item['quantity'], $item['ingredient_id']]);
                }
            }

            $db->commit();
            echo json_encode(['message' => 'Status updated']);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(500);
            echo json_encode(['message' => 'Error updating status']);
        }
    }
}
