<?php
class UploadController {
    public function store() {
        $uploadDir = __DIR__ . '/../../public/uploads/';

        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        if (empty($_FILES['image'])) {
            http_response_code(400);
            echo json_encode(['message' => 'No file uploaded']);
            return;
        }

        $file = $_FILES['image'];

        // Validate file type
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
        if (!in_array($file['type'], $allowedTypes)) {
            http_response_code(400);
            echo json_encode(['message' => 'Invalid file type. Allowed: JPG, PNG, GIF, WebP, SVG']);
            return;
        }

        // Validate file size (max 5MB)
        if ($file['size'] > 5 * 1024 * 1024) {
            http_response_code(400);
            echo json_encode(['message' => 'File too large. Max 5MB']);
            return;
        }

        // Generate unique filename
        $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = uniqid('prod_') . '.' . $ext;
        $destination = $uploadDir . $filename;

        if (move_uploaded_file($file['tmp_name'], $destination)) {
            $url = '/uploads/' . $filename;
            echo json_encode(['url' => $url, 'message' => 'File uploaded']);
        } else {
            http_response_code(500);
            echo json_encode(['message' => 'Failed to save file']);
        }
    }
}
