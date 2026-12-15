<?php
declare(strict_types=1);

require_once __DIR__ . '/_db.php';

try {
    $pdo->query("SELECT 1");

    http_response_code(200);

    echo json_encode([
        'success' => true,
        'ok' => true,
        'db' => 'connected',
        'message' => 'Database connection successful.'
    ]);
} catch (Throwable $e) {
    http_response_code(500);

    echo json_encode([
        'success' => false,
        'ok' => false,
        'message' => 'Database health check failed.'
    ]);
}
