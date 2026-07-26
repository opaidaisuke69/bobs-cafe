<?php
class ReportController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $type = $_GET['type'] ?? 'Sales';
        $from = $_GET['from'] ?? date('Y-m-01');
        $to = $_GET['to'] ?? date('Y-m-d');

        switch ($type) {
            case 'Sales':
                $stmt = $db->prepare("SELECT DATE(created_at) as date, COUNT(*) as orders, SUM(total) as revenue, SUM(vat_amount) as vat, SUM(total - vat_amount) as net FROM orders WHERE DATE(created_at) BETWEEN ? AND ? AND status != 'cancelled' GROUP BY DATE(created_at) ORDER BY date DESC");
                $stmt->execute([$from, $to]);
                break;
            case 'Best Sellers':
                $stmt = $db->prepare("SELECT p.name, SUM(oi.quantity) as sold, SUM(oi.quantity * oi.price) as revenue FROM order_items oi JOIN products p ON p.id = oi.product_id JOIN orders o ON o.id = oi.order_id WHERE DATE(o.created_at) BETWEEN ? AND ? AND o.status != 'cancelled' GROUP BY p.id ORDER BY sold DESC LIMIT 20");
                $stmt->execute([$from, $to]);
                break;
            default:
                echo json_encode([]);
                return;
        }

        echo json_encode($stmt->fetchAll());
    }

    public function export() {
        // In production, use a library like TCPDF or PhpSpreadsheet
        echo json_encode(['message' => 'Export functionality - implement with PDF/Excel library']);
    }
}
