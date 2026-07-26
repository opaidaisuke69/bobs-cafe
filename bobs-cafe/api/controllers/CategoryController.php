<?php
class CategoryController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT c.*, COUNT(p.id) as product_count FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.deleted_at IS NULL WHERE c.deleted_at IS NULL GROUP BY c.id ORDER BY c.name");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("INSERT INTO categories (name, description, created_at) VALUES (?, ?, NOW())");
        $stmt->execute([$data['name'], $data['description'] ?? '']);
        echo json_encode(['id' => $db->lastInsertId(), 'message' => 'Category created']);
    }

    public function update($params) {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("UPDATE categories SET name = ?, description = ?, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$data['name'], $data['description'] ?? '', $params['id']]);
        echo json_encode(['message' => 'Category updated']);
    }

    public function destroy($params) {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("UPDATE categories SET deleted_at = NOW() WHERE id = ?");
        $stmt->execute([$params['id']]);
        echo json_encode(['message' => 'Category deleted']);
    }
}
