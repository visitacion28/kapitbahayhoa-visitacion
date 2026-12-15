<?php
declare(strict_types=1);

function jsonResponse(int $status, array $data): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function getJsonInput(): array {
    $raw = file_get_contents('php://input');

    if ($raw === false || trim($raw) === '') {
        return [];
    }

    $data = json_decode($raw, true);

    if (!is_array($data)) {
        jsonResponse(400, [
            'success' => false,
            'message' => 'Request body must be valid JSON.'
        ]);
    }

    return $data;
}

function requireMethod(array $allowed): void {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if (!in_array($method, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));

        jsonResponse(405, [
            'success' => false,
            'message' => 'Method not allowed.'
        ]);
    }
}
