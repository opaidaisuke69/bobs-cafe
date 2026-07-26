<?php
class SupplierController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT * FROM suppliers WHERE deleted_at IS NULL ORDER BY company_name");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("INSERT INTO suppliers (company_name, contact_person, phone, email, address, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
        $stmt->execute([$data['company_name'], $data['contact_person'], $data['phone'] ?? '', $data['email'] ?? '', $data['address'] ?? '']);
        echo json_encode(['id' => $db->lastInsertId(), 'message' => 'Supplier added']);
    }

    public function update($params) {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("UPDATE suppliers SET company_name = ?, contact_person = ?, phone = ?, email = ?, address = ?, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$data['company_name'], $data['contact_person'], $data['phone'] ?? '', $data['email'] ?? '', $data['address'] ?? '', $params['id']]);
        echo json_encode(['message' => 'Supplier updated']);
    }

    public function destroy($params) {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("UPDATE suppliers SET deleted_at = NOW() WHERE id = ?");
        $stmt->execute([$params['id']]);
        echo json_encode(['message' => 'Supplier deleted']);
    }
}
