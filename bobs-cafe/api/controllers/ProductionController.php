<?php
class ProductionController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT pr.*, p.name as product FROM productions pr JOIN products p ON p.id = pr.product_id ORDER BY pr.created_at DESC");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->beginTransaction();
        try {
            // Get recipe for product
            $recipe = $db->prepare("SELECT * FROM recipes WHERE product_id = ?");
            $recipe->execute([$data['product_id']]);
            $ingredients = $recipe->fetchAll();

            if (empty($ingredients)) {
                throw new Exception('No recipe defined for this product');
            }

            // Check if enough ingredients
            foreach ($ingredients as $item) {
                $check = $db->prepare("SELECT quantity FROM ingredients WHERE id = ?");
                $check->execute([$item['ingredient_id']]);
                $available = $check->fetch()['quantity'];
                $needed = $item['quantity'] * $data['quantity'];

                if ($available < $needed) {
                    throw new Exception('Insufficient ingredients');
                }
            }

            // Deduct ingredients
            $deduct = $db->prepare("UPDATE ingredients SET quantity = quantity - ? WHERE id = ?");
            foreach ($ingredients as $item) {
                $deduct->execute([$item['quantity'] * $data['quantity'], $item['ingredient_id']]);
            }

            // Record production
            $stmt = $db->prepare("INSERT INTO productions (product_id, quantity, status, produced_at, created_at) VALUES (?, ?, 'completed', NOW(), NOW())");
            $stmt->execute([$data['product_id'], $data['quantity']]);

            $db->commit();
            echo json_encode(['message' => 'Production completed']);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(400);
            echo json_encode(['message' => $e->getMessage()]);
        }
    }
}
