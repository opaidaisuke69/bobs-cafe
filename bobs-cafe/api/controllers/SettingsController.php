<?php
class SettingsController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT `key`, `value` FROM settings");
        $stmt->execute();
        $rows = $stmt->fetchAll();

        $settings = [];
        foreach ($rows as $row) {
            $settings[$row['key']] = $row['value'];
        }

        echo json_encode($settings);
    }

    public function updateVat() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->prepare("INSERT INTO settings (`key`, `value`) VALUES ('vat_enabled', ?), ('vat_percentage', ?)
            ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)")
           ->execute([$data['enabled'] ? '1' : '0', $data['percentage']]);

        echo json_encode(['message' => 'VAT settings updated']);
    }

    public function updateDiscounts() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $db->prepare("INSERT INTO settings (`key`, `value`) VALUES ('discount_senior', ?), ('discount_pwd', ?)
            ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)")
           ->execute([$data['senior'], $data['pwd']]);

        echo json_encode(['message' => 'Discount settings updated']);
    }

    public function changePassword() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $payload = Auth::validateToken();
        $userId = $payload['user_id'];

        if (strlen($data['new_password']) < 6) {
            http_response_code(400);
            echo json_encode(['message' => 'New password must be at least 6 characters']);
            return;
        }

        // Update password
        $hashed = password_hash($data['new_password'], PASSWORD_DEFAULT);
        $stmt = $db->prepare("UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$hashed, $userId]);

        echo json_encode(['message' => 'Password updated successfully']);
    }

    public function getUsers() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT id, name, email, role, created_at FROM users WHERE deleted_at IS NULL ORDER BY role, name");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }

    public function createUser() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        // Check if email already exists
        $check = $db->prepare("SELECT id FROM users WHERE email = ? AND deleted_at IS NULL");
        $check->execute([$data['email']]);
        if ($check->fetch()) {
            http_response_code(400);
            echo json_encode(['message' => 'Email already exists']);
            return;
        }

        if (strlen($data['password']) < 6) {
            http_response_code(400);
            echo json_encode(['message' => 'Password must be at least 6 characters']);
            return;
        }

        $hashed = password_hash($data['password'], PASSWORD_DEFAULT);
        $stmt = $db->prepare("INSERT INTO users (name, email, password, role, created_at) VALUES (?, ?, ?, ?, NOW())");
        $stmt->execute([$data['name'], $data['email'], $hashed, $data['role'] ?? 'staff']);

        echo json_encode(['id' => $db->lastInsertId(), 'message' => 'User created']);
    }

    public function updateUser($params) {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();
        $id = $params['id'];

        // Check email uniqueness (exclude current user)
        $check = $db->prepare("SELECT id FROM users WHERE email = ? AND id != ? AND deleted_at IS NULL");
        $check->execute([$data['email'], $id]);
        if ($check->fetch()) {
            http_response_code(400);
            echo json_encode(['message' => 'Email already exists']);
            return;
        }

        if (!empty($data['password'])) {
            if (strlen($data['password']) < 6) {
                http_response_code(400);
                echo json_encode(['message' => 'Password must be at least 6 characters']);
                return;
            }
            $hashed = password_hash($data['password'], PASSWORD_DEFAULT);
            $stmt = $db->prepare("UPDATE users SET name = ?, email = ?, password = ?, role = ?, updated_at = NOW() WHERE id = ?");
            $stmt->execute([$data['name'], $data['email'], $hashed, $data['role'], $id]);
        } else {
            $stmt = $db->prepare("UPDATE users SET name = ?, email = ?, role = ?, updated_at = NOW() WHERE id = ?");
            $stmt->execute([$data['name'], $data['email'], $data['role'], $id]);
        }

        echo json_encode(['message' => 'User updated']);
    }

    public function deleteUser($params) {
        $db = Database::getInstance()->getConnection();
        $id = $params['id'];

        // Don't allow deleting yourself
        $payload = Auth::validateToken();
        if ($payload['user_id'] == $id) {
            http_response_code(400);
            echo json_encode(['message' => 'Cannot delete your own account']);
            return;
        }

        $stmt = $db->prepare("UPDATE users SET deleted_at = NOW() WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['message' => 'User deleted']);
    }
}
