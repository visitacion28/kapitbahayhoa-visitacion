<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';
require_once __DIR__ . '/_response.php';

$user = requireLogin();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    switch ($method) {

        case 'GET':
            if ($user['role'] === 'treasurer') {
                $stmt = $pdo->query(
                    "SELECT p.*, d.`month`, l.block_no, l.lot_no, l.owner
                     FROM payments p
                     JOIN dues d ON d.id = p.due_id
                     JOIN lots l ON l.id = p.lot_id
                     ORDER BY p.payment_date DESC, p.id DESC"
                );

                $rows = $stmt->fetchAll();

            } else {
                $stmt = $pdo->prepare(
                    "SELECT p.*, d.`month`, l.block_no, l.lot_no, l.owner
                     FROM payments p
                     JOIN dues d ON d.id = p.due_id
                     JOIN lots l ON l.id = p.lot_id
                     WHERE l.user_id = ?
                     ORDER BY p.payment_date DESC, p.id DESC"
                );

                $stmt->execute([$user['id']]);
                $rows = $stmt->fetchAll();
            }

            jsonResponse(200, [
                'success' => true,
                'data' => $rows
            ]);

        case 'POST':
            requireTreasurer();

            [$lotId, $dueId, $amount, $date, $methodName] =
                validatePaymentInput(getJsonInput(), $pdo);

            $stmt = $pdo->prepare(
                'INSERT INTO payments
                 (lot_id, due_id, amount, payment_date, method)
                 VALUES (?, ?, ?, ?, ?)'
            );

            $stmt->execute([
                $lotId,
                $dueId,
                $amount,
                $date,
                $methodName
            ]);

            jsonResponse(201, [
                'success' => true,
                'message' => 'Payment recorded.',
                'id' => (int)$pdo->lastInsertId()
            ]);

        case 'PUT':
            requireTreasurer();

            $id = validPositiveId($_GET['id'] ?? null);

            if (!$id) {
                jsonResponse(422, [
                    'success' => false,
                    'message' => 'A valid id query parameter is required.'
                ]);
            }

            [$lotId, $dueId, $amount, $date, $methodName] =
                validatePaymentInput(getJsonInput(), $pdo);

            $stmt = $pdo->prepare(
                'UPDATE payments
                 SET lot_id = ?, due_id = ?, amount = ?,
                     payment_date = ?, method = ?
                 WHERE id = ?'
            );

            $stmt->execute([
                $lotId,
                $dueId,
                $amount,
                $date,
                $methodName,
                $id
            ]);

            if ($stmt->rowCount() === 0) {
                $check = $pdo->prepare(
                    'SELECT id FROM payments WHERE id = ?'
                );

                $check->execute([$id]);

                if (!$check->fetch()) {
                    jsonResponse(404, [
                        'success' => false,
                        'message' => 'Payment not found.'
                    ]);
                }
            }

            jsonResponse(200, [
                'success' => true,
                'message' => 'Payment updated.'
            ]);

        case 'DELETE':
            requireTreasurer();

            $id = validPositiveId($_GET['id'] ?? null);

            if (!$id) {
                jsonResponse(422, [
                    'success' => false,
                    'message' => 'A valid id query parameter is required.'
                ]);
            }

            $stmt = $pdo->prepare(
                'DELETE FROM payments WHERE id = ?'
            );

            $stmt->execute([$id]);

            if ($stmt->rowCount() === 0) {
                jsonResponse(404, [
                    'success' => false,
                    'message' => 'Payment not found.'
                ]);
            }

            jsonResponse(200, [
                'success' => true,
                'message' => 'Payment deleted.'
            ]);

        default:
            header('Allow: GET, POST, PUT, DELETE');

            jsonResponse(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
    }

} catch (PDOException $e) {

    if (($e->errorInfo[1] ?? null) == 1062) {
        jsonResponse(409, [
            'success' => false,
            'message' => 'This lot already has a payment for that due month.'
        ]);
    }

    jsonResponse(500, [
        'success' => false,
        'message' => 'Database operation failed.'
    ]);
}
