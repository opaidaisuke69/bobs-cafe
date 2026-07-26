<?php
class DashboardController {
    public function stats() {
        $db = Database::getInstance()->getConnection();

        $today = date('Y-m-d');
        $weekAgo = date('Y-m-d', strtotime('-7 days'));
        $monthAgo = date('Y-m-d', strtotime('-30 days'));

        $dailySales = $db->prepare("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE DATE(created_at) = ? AND status != 'cancelled'");
        $dailySales->execute([$today]);

        $weeklySales = $db->prepare("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE DATE(created_at) >= ? AND status != 'cancelled'");
        $weeklySales->execute([$weekAgo]);

        $monthlySales = $db->prepare("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE DATE(created_at) >= ? AND status != 'cancelled'");
        $monthlySales->execute([$monthAgo]);

        $totalOrders = $db->prepare("SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = ?");
        $totalOrders->execute([$today]);

        echo json_encode([
            'daily_sales' => (float) $dailySales->fetch()['total'],
            'weekly_sales' => (float) $weeklySales->fetch()['total'],
            'monthly_sales' => (float) $monthlySales->fetch()['total'],
            'total_orders' => (int) $totalOrders->fetch()['count'],
        ]);
    }

    public function salesChart() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT DATE(created_at) as date, SUM(total) as sales
            FROM orders WHERE DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) AND status != 'cancelled'
            GROUP BY DATE(created_at) ORDER BY date
        ");
        $stmt->execute();
        $data = $stmt->fetchAll();

        $result = array_map(function($row) {
            return ['name' => date('D', strtotime($row['date'])), 'sales' => (float) $row['sales']];
        }, $data);

        echo json_encode($result);
    }

    public function topProducts() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT p.name, SUM(oi.quantity) as value
            FROM order_items oi
            JOIN products p ON p.id = oi.product_id
            JOIN orders o ON o.id = oi.order_id
            WHERE o.status != 'cancelled' AND DATE(o.created_at) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY p.id ORDER BY value DESC LIMIT 5
        ");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }
}
