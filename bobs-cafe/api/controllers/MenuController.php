<?php
class MenuController {
    public function products() {
        $db = Database::getInstance()->getConnection();
        $search = $_GET['search'] ?? '';
        $category = $_GET['category'] ?? '';

        $sql = "SELECT p.*, c.name as category FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.deleted_at IS NULL";
        $params = [];

        if ($search) { $sql .= " AND p.name LIKE ?"; $params[] = "%{$search}%"; }
        if ($category) { $sql .= " AND c.name = ?"; $params[] = $category; }

        $sql .= " ORDER BY p.name";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        echo json_encode($stmt->fetchAll());
    }

    public function categories() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT * FROM categories WHERE deleted_at IS NULL ORDER BY name");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }
}
