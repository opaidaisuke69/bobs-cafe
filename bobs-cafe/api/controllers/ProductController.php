<?php
class ProductController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $search = $_GET['search'] ?? '';
        $category = $_GET['category'] ?? '';

        $sql = "SELECT p.*, c.name as category FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.deleted_at IS NULL";
        $params = [];

        if ($search) {
            $sql .= " AND p.name LIKE ?";
            $params[] = "%{$search}%";
        }
        if ($category) {
            $sql .= " AND c.name = ?";
            $params[] = $category;
        }

        $sql .= " ORDER BY p.created_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        echo json_encode($stmt->fetchAll());
    }

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $stmt = $db->prepare("INSERT INTO products (name, price, category_id, description, image, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
        $stmt->execute([$data['name'], $data['price'], $data['category_id'] ?: null, $data['description'] ?? '', $data['image'] ?? '']);

        $productId = $db->lastInsertId();

        // Save recipe
        if (!empty($data['recipe'])) {
            $recipeStmt = $db->prepare("INSERT INTO recipes (product_id, ingredient_id, quantity) VALUES (?, ?, ?)");
            foreach ($data['recipe'] as $item) {
                if ($item['ingredient_id'] && $item['quantity']) {
                    $recipeStmt->execute([$productId, $item['ingredient_id'], $item['quantity']]);
                }
            }
        }

        echo json_encode(['id' => $productId, 'message' => 'Product created']);
    }

    public function update($params) {
        $id = $params['id'];
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $stmt = $db->prepare("UPDATE products SET name = ?, price = ?, category_id = ?, description = ?, image = ?, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$data['name'], $data['price'], $data['category_id'] ?: null, $data['description'] ?? '', $data['image'] ?? '', $id]);

        // Update recipe
        $db->prepare("DELETE FROM recipes WHERE product_id = ?")->execute([$id]);
        if (!empty($data['recipe'])) {
            $recipeStmt = $db->prepare("INSERT INTO recipes (product_id, ingredient_id, quantity) VALUES (?, ?, ?)");
            foreach ($data['recipe'] as $item) {
                if ($item['ingredient_id'] && $item['quantity']) {
                    $recipeStmt->execute([$id, $item['ingredient_id'], $item['quantity']]);
                }
            }
        }

        echo json_encode(['message' => 'Product updated']);
    }

    public function destroy($params) {
        $id = $params['id'];
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("UPDATE products SET deleted_at = NOW() WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['message' => 'Product deleted']);
    }
}
