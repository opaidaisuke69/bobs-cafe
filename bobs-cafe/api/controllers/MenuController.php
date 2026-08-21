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
        $products = $stmt->fetchAll();

        // Check ingredient availability and calculate max_qty for each product
        $recipeStmt = $db->prepare("SELECT r.ingredient_id, r.quantity as needed, i.quantity as available FROM recipes r JOIN ingredients i ON i.id = r.ingredient_id WHERE r.product_id = ?");
        
        foreach ($products as &$product) {
            $recipeStmt->execute([$product['id']]);
            $recipes = $recipeStmt->fetchAll();
            
            if (empty($recipes)) {
                $product['available'] = false;
                $product['max_qty'] = 0;
                $product['recipe'] = [];
            } else {
                $product['recipe'] = [];
                $maxQty = PHP_INT_MAX;
                foreach ($recipes as $recipe) {
                    $product['recipe'][] = [
                        'ingredient_id' => $recipe['ingredient_id'],
                        'quantity' => $recipe['needed']
                    ];
                    if ($recipe['needed'] > 0) {
                        $possible = floor($recipe['available'] / $recipe['needed']);
                        $maxQty = min($maxQty, $possible);
                    }
                }
                $product['max_qty'] = ($maxQty === PHP_INT_MAX) ? 0 : (int)$maxQty;
                $product['available'] = $product['max_qty'] > 0;
            }
        }

        echo json_encode($products);
    }

    public function categories() {
        $db = Database::getInstance()->getConnection();
        $stmt = $db->prepare("SELECT * FROM categories WHERE deleted_at IS NULL ORDER BY name");
        $stmt->execute();
        echo json_encode($stmt->fetchAll());
    }
}
