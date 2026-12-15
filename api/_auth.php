<?php
declare(strict_types=1);

require_once __DIR__ . '/_response.php';

function currentUser(): ?array {
    return $_SESSION['user'] ?? null;
}

function requireLogin(): array {
    $user = currentUser();

    if (!$user) {
        jsonResponse(401, [
            'success' => false,
            'message' => 'Please log in first.'
        ]);
    }

    return $user;
}

function requireRole(string $role): array {
    $user = requireLogin();

    if (($user['role'] ?? '') !== $role) {
        jsonResponse(403, [
            'success' => false,
            'message' => 'You do not have permission to perform this action.'
        ]);
    }

    return $user;
}

function requireTreasurer(): array {
    return requireRole('treasurer');
}
