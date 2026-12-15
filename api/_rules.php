<?php
declare(strict_types=1);

require_once __DIR__ . '/_response.php';

function validPositiveId(mixed $value): ?int {
    $id = filter_var($value, FILTER_VALIDATE_INT);

    return ($id !== false && $id > 0) ? $id : null;
}

function validateLotInput(array $data): array {
    $block = trim((string)($data['block_no'] ?? ''));
    $lot = trim((string)($data['lot_no'] ?? ''));
    $owner = trim((string)($data['owner'] ?? ''));
    $userId = $data['user_id'] ?? null;
    $status = $data['status'] ?? 'occupied';

    if ($block === '' || $lot === '' || $owner === '') {
        jsonResponse(422, [
            'success' => false,
            'message' => 'block_no, lot_no, and owner are required.'
        ]);
    }

    if (!in_array($status, ['occupied', 'vacant'], true)) {
        jsonResponse(422, [
            'success' => false,
            'message' => 'status must be occupied or vacant.'
        ]);
    }

    if ($userId !== null && $userId !== '') {
        $userId = validPositiveId($userId);

        if ($userId === null) {
            jsonResponse(422, [
                'success' => false,
                'message' => 'user_id must be a positive integer or null.'
            ]);
        }
    } else {
        $userId = null;
    }

    return [$block, $lot, $owner, $userId, $status];
}

function validateDueInput(array $data): array {
    $month = trim((string)($data['month'] ?? ''));
    $amount = $data['monthly_amount'] ?? null;
    $description = trim((string)($data['description'] ?? ''));

    if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
        jsonResponse(422, [
            'success' => false,
            'message' => 'month must use YYYY-MM format.'
        ]);
    }

    if (!is_numeric($amount) || (float)$amount <= 0) {
        jsonResponse(422, [
            'success' => false,
            'message' => 'monthly_amount must be greater than zero.'
        ]);
    }

    if ($description === '') {
        jsonResponse(422, [
            'success' => false,
            'message' => 'description is required.'
        ]);
    }

    return [$month, round((float)$amount, 2), $description];
}

function validatePaymentInput(array $data, PDO $pdo): array {
    $lotId = validPositiveId($data['lot_id'] ?? null);
    $dueId = validPositiveId($data['due_id'] ?? null);
    $amount = $data['amount'] ?? null;
    $date = trim((string)($data['payment_date'] ?? ''));
    $method = $data['method'] ?? '';

    if (!$lotId || !$dueId || !is_numeric($amount) || (float)$amount <= 0) {
        jsonResponse(422, [
            'success' => false,
            'message' => 'Valid lot_id, due_id, and positive amount are required.'
        ]);
    }

    $dateObj = DateTime::createFromFormat('Y-m-d', $date);

    if (!$dateObj || $dateObj->format('Y-m-d') !== $date) {
        jsonResponse(422, [
            'success' => false,
            'message' => 'payment_date must use YYYY-MM-DD format.'
        ]);
    }

    if (!in_array($method, ['cash', 'gcash', 'bank_transfer', 'other'], true)) {
        jsonResponse(422, [
            'success' => false,
            'message' => 'Invalid payment method.'
        ]);
    }

    $stmt = $pdo->prepare(
        'SELECT monthly_amount FROM dues WHERE id = ?'
    );
    $stmt->execute([$dueId]);
    $due = $stmt->fetch();

    if (!$due) {
        jsonResponse(404, [
            'success' => false,
            'message' => 'Due record not found.'
        ]);
    }

    if (round((float)$amount, 2) !== round((float)$due['monthly_amount'], 2)) {
        jsonResponse(422, [
            'success' => false,
            'message' => 'Payment must equal the full monthly due amount.'
        ]);
    }

    $stmt = $pdo->prepare('SELECT id FROM lots WHERE id = ?');
    $stmt->execute([$lotId]);

    if (!$stmt->fetch()) {
        jsonResponse(404, [
            'success' => false,
            'message' => 'Lot record not found.'
        ]);
    }

    return [
        $lotId,
        $dueId,
        round((float)$amount, 2),
        $date,
        $method
    ];
}
