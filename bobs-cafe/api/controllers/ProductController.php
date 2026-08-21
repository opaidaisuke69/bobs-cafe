<?php
class ProductController {
    public function index() {
        $db = Database::getInstance()->getConnection();
        $search = $_GET['search'] ?? '';
        $category = $_GET['category'] ?? '';

        $sql = "SELECT p.*, c.name as category FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.deleted_at IS NULL";
        $params = [];

        if ($search) {
            $sql .= " AND p.name LIKE ?";
            $params[] = "%{$search}%";
        }
        if ($category) {
            $sql .= " AND c.name = ?";
            $params[] = $category;
        }

        $sql .= " ORDER BY p.created_at DESC";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $products = $stmt->fetchAll();

        // Check ingredient availability and load recipe for each product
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
                    // How many of this product can be made based on this ingredient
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

    public function store() {
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        $stmt = $db->prepare("INSERT INTO products (name, price, category_id, description, image, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
        $stmt->execute([$data['name'], $data['price'], $data['category_id'] ?: null, $data['description'] ?? '', $data['image'] ?? '']);

        $productId = $db->lastInsertId();

        // Save recipe
        if (!empty($data['recipe'])) {
            $recipeStmt = $db->prepare("INSERT INTO recipes (product_id, ingredient_id, quantity) VALUES (?, ?, ?)");
            foreach ($data['recipe'] as $item) {
                if ($item['ingredient_id'] && $item['quantity']) {
                    $recipeStmt->execute([$productId, $item['ingredient_id'], $item['quantity']]);
                }
            }
        }

        echo json_encode(['id' => $productId, 'message' => 'Product created']);
    }

    public function update($params) {
        $id = $params['id'];
        $data = json_decode(file_get_contents('php://input'), true);
        $db = Database::getInstance()->getConnection();

        // Delete old image if it's being replaced
        $oldStmt = $db->prepare("SELECT image FROM products WHERE id = ?");
        $oldStmt->execute([$id]);
        $oldProduct = $oldStmt->fetch();
        $newImage = $data['image'] ?? '';

        if ($oldProduct && $oldProduct['image'] && $oldProduct['image'] !== $newImage && strpos($oldProduct['image'], '/uploads/') === 0) {
            $oldFile = __DIR__ . '/../../public' . $oldProduct['image'];
            if (file_exists($oldFile)) {
                unlink($oldFile);
            }
        }

        $stmt = $db->prepare("UPDATE products SET name = ?, price = ?, category_id = ?, description = ?, image = ?, updated_at = NOW() WHERE id = ?");
        $stmt->execute([$data['name'], $data['price'], $data['category_id'] ?: null, $data['description'] ?? '', $newImage, $id]);

        // Update recipe
        $db->prepare("DELETE FROM recipes WHERE product_id = ?")->execute([$id]);
        if (!empty($data['recipe'])) {
            $recipeStmt = $db->prepare("INSERT INTO recipes (product_id, ingredient_id, quantity) VALUES (?, ?, ?)");
            foreach ($data['recipe'] as $item) {
                if ($item['ingredient_id'] && $item['quantity']) {
                    $recipeStmt->execute([$id, $item['ingredient_id'], $item['quantity']]);
                }
            }
        }

        echo json_encode(['message' => 'Product updated']);
    }

    public function destroy($params) {
        $id = $params['id'];
        $db = Database::getInstance()->getConnection();

        // Get the product image before deleting
        $stmt = $db->prepare("SELECT image FROM products WHERE id = ?");
        $stmt->execute([$id]);
        $product = $stmt->fetch();

        // Delete the image file if it's an uploaded file
        if ($product && $product['image'] && strpos($product['image'], '/uploads/') === 0) {
            $filePath = __DIR__ . '/../../public' . $product['image'];
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }

        $stmt = $db->prepare("UPDATE products SET deleted_at = NOW() WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['message' => 'Product deleted']);
    }
}
