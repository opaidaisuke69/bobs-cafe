<?php
class DisposalController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT d.*, i.name as ingredient, i.unit FROM disposals d JOIN ingredients i ON i.id = d.ingredient_id ORDER BY d.created_at DESC");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->beginTransaction();
        try {
            // Deduct from inventory
            $db->prepare("UPDATE ingredients SET quantity = quantity - ? WHERE id = ?")
               ->execute([$data['quantity'], $data['ingredient_id']]);

            // Record disposal
            $db->prepare("INSERT INTO disposals (ingredient_id, quantity, reason, created_at) VALUES (?, ?, ?, NOW())")
               ->execute([$data['ingredient_id'], $data['quantity'], $data['reason']]);

            $db->commit();
            echo json_encode(['message' => 'Disposal recorded']);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(500);
            echo json_encode(['message' => 'Error recording disposal']);
        }
    }
}
