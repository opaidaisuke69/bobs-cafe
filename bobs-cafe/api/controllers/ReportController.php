<?php
class ReportController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $type = $_GET['type'] ?? 'Sales';
        $from = $_GET['from'] ?? date('Y-m-01');
        $to = $_GET['to'] ?? date('Y-m-d');

        switch ($type) {
            case 'Sales':
                // Daily sales with revenue, VAT, cost, and profit
                $stmt = $db->prepare("
                    SELECT 
                        DATE(o.created_at) as date,
                        COUNT(DISTINCT o.id) as orders,
                        SUM(o.total) as revenue,
                        SUM(o.total) * 0.12 as vat,
                        SUM(o.total) - SUM(o.total) * 0.12 as net_sales
                    FROM orders o
                    WHERE DATE(o.created_at) BETWEEN ? AND ? AND o.status != 'cancelled' AND o.payment_status = 'paid'
                    GROUP BY DATE(o.created_at)
                    ORDER BY date DESC
                ");
                $stmt->execute([$from, $to]);
                $salesData = $stmt->fetchAll();

                // Calculate ingredient cost per order for profit
                $costStmt = $db->prepare("
                    SELECT 
                        DATE(o.created_at) as date,
                        SUM(oi.quantity * r.quantity * i.cost) as ingredient_cost
                    FROM orders o
                    JOIN order_items oi ON oi.order_id = o.id
                    JOIN recipes r ON r.product_id = oi.product_id
                    JOIN ingredients i ON i.id = r.ingredient_id
                    WHERE DATE(o.created_at) BETWEEN ? AND ? AND o.status != 'cancelled' AND o.payment_status = 'paid'
                    GROUP BY DATE(o.created_at)
                ");
                $costStmt->execute([$from, $to]);
                $costs = [];
                foreach ($costStmt->fetchAll() as $row) {
                    $costs[$row['date']] = $row['ingredient_cost'];
                }

                foreach ($salesData as &$row) {
                    $row['cost'] = $costs[$row['date']] ?? 0;
                    $row['profit'] = $row['net_sales'] - $row['cost'];
                }

                // Totals
                $totalRevenue = array_sum(array_column($salesData, 'revenue'));
                $totalVat = array_sum(array_column($salesData, 'vat'));
                $totalCost = array_sum(array_column($salesData, 'cost'));
                $totalProfit = array_sum(array_column($salesData, 'profit'));
                $totalOrders = array_sum(array_column($salesData, 'orders'));

                echo json_encode([
                    'data' => $salesData,
                    'summary' => [
                        'total_revenue' => $totalRevenue,
                        'total_vat' => $totalVat,
                        'total_cost' => $totalCost,
                        'total_profit' => $totalProfit,
                        'total_orders' => $totalOrders,
                    ]
                ]);
                return;

            case 'Inventory':
                $stmt = $db->prepare("SELECT name, unit, quantity, min_stock, cost, (quantity * cost) as total_value FROM ingredients WHERE deleted_at IS NULL ORDER BY name");
                $stmt->execute();
                $data = $stmt->fetchAll();
                $totalValue = array_sum(array_column($data, 'total_value'));
                $lowStock = count(array_filter($data, fn($i) => $i['quantity'] < $i['min_stock']));
                echo json_encode([
                    'data' => $data,
                    'summary' => ['total_value' => $totalValue, 'total_items' => count($data), 'low_stock' => $lowStock]
                ]);
                return;

            case 'Purchase Orders':
                $stmt = $db->prepare("
                    SELECT po.*, s.company_name as supplier
                    FROM purchase_orders po
                    JOIN suppliers s ON s.id = po.supplier_id
                    WHERE DATE(po.created_at) BETWEEN ? AND ?
                    ORDER BY po.created_at DESC
                ");
                $stmt->execute([$from, $to]);
                $data = $stmt->fetchAll();
                $totalSpent = array_sum(array_column($data, 'total'));
                echo json_encode([
                    'data' => $data,
                    'summary' => ['total_spent' => $totalSpent, 'total_orders' => count($data)]
                ]);
                return;

            case 'Production':
                $stmt = $db->prepare("
                    SELECT p.name as product, SUM(pr.quantity) as total_produced, COUNT(*) as batches, DATE(pr.produced_at) as date
                    FROM productions pr
                    JOIN products p ON p.id = pr.product_id
                    WHERE DATE(pr.produced_at) BETWEEN ? AND ?
                    GROUP BY p.id, DATE(pr.produced_at)
                    ORDER BY date DESC, total_produced DESC
                ");
                $stmt->execute([$from, $to]);
                $data = $stmt->fetchAll();
                $totalProduced = array_sum(array_column($data, 'total_produced'));
                echo json_encode([
                    'data' => $data,
                    'summary' => ['total_produced' => $totalProduced, 'total_batches' => array_sum(array_column($data, 'batches'))]
                ]);
                return;

            case 'Disposal':
                $stmt = $db->prepare("
                    SELECT i.name as ingredient, i.unit, d.quantity, d.reason, DATE(d.created_at) as date, (d.quantity * i.cost) as loss
                    FROM disposals d
                    JOIN ingredients i ON i.id = d.ingredient_id
                    WHERE DATE(d.created_at) BETWEEN ? AND ?
                    ORDER BY d.created_at DESC
                ");
                $stmt->execute([$from, $to]);
                $data = $stmt->fetchAll();
                $totalLoss = array_sum(array_column($data, 'loss'));
                echo json_encode([
                    'data' => $data,
                    'summary' => ['total_loss' => $totalLoss, 'total_disposals' => count($data)]
                ]);
                return;

            case 'Best Sellers':
                $stmt = $db->prepare("
                    SELECT p.name, p.price, SUM(oi.quantity) as sold, SUM(oi.quantity * oi.price) as revenue
                    FROM order_items oi
                    JOIN products p ON p.id = oi.product_id
                    JOIN orders o ON o.id = oi.order_id
                    WHERE DATE(o.created_at) BETWEEN ? AND ? AND o.status != 'cancelled' AND o.payment_status = 'paid'
                    GROUP BY p.id
                    ORDER BY sold DESC
                    LIMIT 20
                ");
                $stmt->execute([$from, $to]);
                echo json_encode(['data' => $stmt->fetchAll()]);
                return;

            case 'VAT':
                $stmt = $db->prepare("
                    SELECT 
                        DATE(created_at) as date,
                        COUNT(*) as transactions,
                        SUM(total) as gross_sales,
                        SUM(total) * 0.12 as vat_amount,
                        SUM(total) - SUM(total) * 0.12 as net_sales
                    FROM orders
                    WHERE DATE(created_at) BETWEEN ? AND ? AND status != 'cancelled' AND payment_status = 'paid'
                    GROUP BY DATE(created_at)
                    ORDER BY date DESC
                ");
                $stmt->execute([$from, $to]);
                $data = $stmt->fetchAll();
                $totalGross = array_sum(array_column($data, 'gross_sales'));
                $totalVatAmt = array_sum(array_column($data, 'vat_amount'));
                echo json_encode([
                    'data' => $data,
                    'summary' => ['total_gross' => $totalGross, 'total_vat' => $totalVatAmt, 'total_net' => $totalGross - $totalVatAmt]
                ]);
                return;

            case 'Discounts':
                $stmt = $db->prepare("
                    SELECT 
                        DATE(created_at) as date,
                        COUNT(*) as orders_with_discount,
                        SUM(discount_amount) as total_discount,
                        AVG(discount_percentage) as avg_discount_pct
                    FROM orders
                    WHERE DATE(created_at) BETWEEN ? AND ? AND status != 'cancelled' AND discount_amount > 0
                    GROUP BY DATE(created_at)
                    ORDER BY date DESC
                ");
                $stmt->execute([$from, $to]);
                $data = $stmt->fetchAll();
                $totalDiscount = array_sum(array_column($data, 'total_discount'));
                echo json_encode([
                    'data' => $data,
                    'summary' => ['total_discount' => $totalDiscount, 'total_discounted_orders' => array_sum(array_column($data, 'orders_with_discount'))]
                ]);
                return;

            default:
                echo json_encode(['data' => [], 'summary' => []]);
        }
    }

    public function export() {
        echo json_encode(['message' => 'Export functionality - implement with PDF/Excel library']);
    }
}
