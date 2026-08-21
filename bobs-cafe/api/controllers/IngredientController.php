<?php
class IngredientController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $search = $_GET['search'] ?? '';
        $sql = "SELECT * FROM ingredients WHERE deleted_at IS NULL";
        $params = [];
        if ($search) { $sql .= " AND name LIKE ?"; $params[] = "%{$search}%"; }
        $sql .= " ORDER BY name";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        echo json_encode($stmt->fetchAll());
    }

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("INSERT INTO ingredients (name, unit, quantity, min_stock, cost, expiration_date, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())");
        $stmt->execute([$data['name'], $data['unit'], $data['quantity'], $data['min_stock'], $data['cost'], $data['expiration_date'] ?: null]);
        echo json_encode(['id' => $db->lastInsertId(), 'message' => 'Ingredient added']);
    }

    public function update($params) {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("UPDATE ingredients SET name = ?, unit = ?, quantity = ?, min_stock = ?, cost = ?, expiration_date = ?, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$data['name'], $data['unit'], $data['quantity'], $data['min_stock'], $data['cost'], $data['expiration_date'] ?: null, $params['id']]);
        echo json_encode(['message' => 'Ingredient updated']);
    }

    public function destroy($params) {
        $id = $params['id'];
        $db = Database::getInstance()->getConnection();

        // Check if ingredient is used in any product recipe
        $check = $db->prepare("SELECT COUNT(*) as count FROM recipes r JOIN products p ON p.id = r.product_id WHERE r.ingredient_id = ? AND p.deleted_at IS NULL");
        $check->execute([$id]);
        $result = $check->fetch();

        if ($result['count'] > 0) {
            http_response_code(409);
            echo json_encode(['message' => 'Cannot delete this ingredient because it is used in product recipes']);
            return;
        }

        $stmt = $db->prepare("UPDATE ingredients SET deleted_at = NOW() WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['message' => 'Ingredient deleted']);
    }
}
