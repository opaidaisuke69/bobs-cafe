<?php
class SettingsController {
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
}
