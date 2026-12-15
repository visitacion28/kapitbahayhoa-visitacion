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
            $stmt = $pdo->query(
                'SELECT * FROM dues ORDER BY `month` DESC'
            );

            jsonResponse(200, [
                'success' => true,
                'data' => $stmt->fetchAll()
            ]);

        case 'POST':
            requireTreasurer();

            [$month, $amount, $description] =
                validateDueInput(getJsonInput());

            $stmt = $pdo->prepare(
                'INSERT INTO dues (`month`, monthly_amount, description)
                 VALUES (?, ?, ?)'
            );

            $stmt->execute([
                $month,
                $amount,
                $description
            ]);

            jsonResponse(201, [
                'success' => true,
                'message' => 'Monthly due created.',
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

            [$month, $amount, $description] =
                validateDueInput(getJsonInput());

            $stmt = $pdo->prepare(
                'UPDATE dues
                 SET `month` = ?, monthly_amount = ?, description = ?
                 WHERE id = ?'
            );

            $stmt->execute([
                $month,
                $amount,
                $description,
                $id
            ]);

            if ($stmt->rowCount() === 0) {
                $check = $pdo->prepare('SELECT id FROM dues WHERE id = ?');
                $check->execute([$id]);

                if (!$check->fetch()) {
                    jsonResponse(404, [
                        'success' => false,
                        'message' => 'Due record not found.'
                    ]);
                }
            }

            jsonResponse(200, [
                'success' => true,
                'message' => 'Monthly due updated.'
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

            $stmt = $pdo->prepare('DELETE FROM dues WHERE id = ?');
            $stmt->execute([$id]);

            if ($stmt->rowCount() === 0) {
                jsonResponse(404, [
                    'success' => false,
                    'message' => 'Due record not found.'
                ]);
            }

            jsonResponse(200, [
                'success' => true,
                'message' => 'Monthly due deleted.'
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
            'message' => 'A due record for this month already exists.'
        ]);
    }

    if (($e->errorInfo[1] ?? null) == 1451) {
        jsonResponse(409, [
            'success' => false,
            'message' => 'Cannot delete this due because payment records are linked to it.'
        ]);
    }

    jsonResponse(500, [
        'success' => false,
        'message' => 'Database operation failed.'
    ]);
}
