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
                    'SELECT l.*, u.email AS homeowner_email
                     FROM lots l
                     LEFT JOIN users u ON u.id = l.user_id
                     ORDER BY l.block_no, l.lot_no'
                );

                $rows = $stmt->fetchAll();

            } else {
                $stmt = $pdo->prepare(
                    'SELECT l.*, u.email AS homeowner_email
                     FROM lots l
                     LEFT JOIN users u ON u.id = l.user_id
                     WHERE l.user_id = ?
                     ORDER BY l.block_no, l.lot_no'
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

            [$block, $lot, $owner, $userId, $status] =
                validateLotInput(getJsonInput());

            $stmt = $pdo->prepare(
                'INSERT INTO lots
                 (block_no, lot_no, owner, user_id, status)
                 VALUES (?, ?, ?, ?, ?)'
            );

            $stmt->execute([
                $block,
                $lot,
                $owner,
                $userId,
                $status
            ]);

            jsonResponse(201, [
                'success' => true,
                'message' => 'Lot created.',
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

            [$block, $lot, $owner, $userId, $status] =
                validateLotInput(getJsonInput());

            $stmt = $pdo->prepare(
                'UPDATE lots
                 SET block_no = ?, lot_no = ?, owner = ?,
                     user_id = ?, status = ?
                 WHERE id = ?'
            );

            $stmt->execute([
                $block,
                $lot,
                $owner,
                $userId,
                $status,
                $id
            ]);

            if ($stmt->rowCount() === 0) {
                $check = $pdo->prepare('SELECT id FROM lots WHERE id = ?');
                $check->execute([$id]);

                if (!$check->fetch()) {
                    jsonResponse(404, [
                        'success' => false,
                        'message' => 'Lot not found.'
                    ]);
                }
            }

            jsonResponse(200, [
                'success' => true,
                'message' => 'Lot updated.'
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

            $stmt = $pdo->prepare('DELETE FROM lots WHERE id = ?');
            $stmt->execute([$id]);

            if ($stmt->rowCount() === 0) {
                jsonResponse(404, [
                    'success' => false,
                    'message' => 'Lot not found.'
                ]);
            }

            jsonResponse(200, [
                'success' => true,
                'message' => 'Lot deleted.'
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
            'message' => 'A lot with this block and lot number already exists.'
        ]);
    }

    if (($e->errorInfo[1] ?? null) == 1451) {
        jsonResponse(409, [
            'success' => false,
            'message' => 'Cannot delete this lot because payment records are linked to it.'
        ]);
    }

    jsonResponse(500, [
        'success' => false,
        'message' => 'Database operation failed.'
    ]);
}
