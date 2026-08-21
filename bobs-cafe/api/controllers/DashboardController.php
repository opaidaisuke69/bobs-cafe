<?php
class DashboardController {
    public function stats() {
        $db = Database::getInstance()->getConnection();

        $today = date('Y-m-d');
        $weekAgo = date('Y-m-d', strtotime('-7 days'));
        $monthAgo = date('Y-m-d', strtotime('-30 days'));

        $stmt = $db->prepare("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE DATE(created_at) = ? AND status != 'cancelled' AND payment_status = 'paid'");
        $stmt->execute([$today]);
        $dailySales = (float) $stmt->fetch()['total'];

        $stmt = $db->prepare("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE DATE(created_at) >= ? AND status != 'cancelled' AND payment_status = 'paid'");
        $stmt->execute([$weekAgo]);
        $weeklySales = (float) $stmt->fetch()['total'];

        $stmt = $db->prepare("SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE DATE(created_at) >= ? AND status != 'cancelled' AND payment_status = 'paid'");
        $stmt->execute([$monthAgo]);
        $monthlySales = (float) $stmt->fetch()['total'];

        $stmt = $db->prepare("SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = ? AND status != 'cancelled'");
        $stmt->execute([$today]);
        $totalOrders = (int) $stmt->fetch()['count'];

        // Today's ingredient cost
        $stmt = $db->prepare("
            SELECT COALESCE(SUM(oi.quantity * r.quantity * i.cost), 0) as cost
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            JOIN recipes r ON r.product_id = oi.product_id
            JOIN ingredients i ON i.id = r.ingredient_id
            WHERE DATE(o.created_at) = ? AND o.status != 'cancelled' AND o.payment_status = 'paid'
        ");
        $stmt->execute([$today]);
        $dailyCost = (float) $stmt->fetch()['cost'];

        $dailyVat = $dailySales * 0.12;
        $dailyProfit = $dailySales - $dailyVat - $dailyCost;

        // Low stock items
        $stmt = $db->prepare("SELECT name, quantity, unit, min_stock FROM ingredients WHERE deleted_at IS NULL AND quantity < min_stock ORDER BY (quantity / min_stock) ASC LIMIT 10");
        $stmt->execute();
        $lowStockItems = $stmt->fetchAll();

        // Pending payments count
        $stmt = $db->prepare("SELECT COUNT(*) as count FROM orders WHERE payment_status = 'pending' AND status != 'cancelled'");
        $stmt->execute();
        $pendingPayments = (int) $stmt->fetch()['count'];

        echo json_encode([
            'daily_sales' => $dailySales,
            'weekly_sales' => $weeklySales,
            'monthly_sales' => $monthlySales,
            'total_orders' => $totalOrders,
            'daily_cost' => $dailyCost,
            'daily_vat' => $dailyVat,
            'daily_profit' => $dailyProfit,
            'low_stock' => $lowStockItems,
            'pending_payments' => $pendingPayments,
        ]);
    }

    public function salesChart() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT DATE(created_at) as date, SUM(total) as sales, COUNT(*) as orders
            FROM orders
            WHERE DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) AND status != 'cancelled' AND payment_status = 'paid'
            GROUP BY DATE(created_at) ORDER BY date
        ");
        $stmt->execute();
        $data = $stmt->fetchAll();

        $result = array_map(function($row) {
            return [
                'name' => date('D', strtotime($row['date'])),
                'date' => $row['date'],
                'sales' => (float) $row['sales'],
                'orders' => (int) $row['orders'],
            ];
        }, $data);

        echo json_encode($result);
    }

    public function topProducts() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("
            SELECT p.name, SUM(oi.quantity) as value, SUM(oi.quantity * oi.price) as revenue
            FROM order_items oi
            JOIN products p ON p.id = oi.product_id
            JOIN orders o ON o.id = oi.order_id
            WHERE o.status != 'cancelled' AND o.payment_status = 'paid' AND DATE(o.created_at) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY p.id ORDER BY value DESC LIMIT 5
        ");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }
}
