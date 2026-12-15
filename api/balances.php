<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_response.php';

requireMethod(['GET']);

$user = requireLogin();

$sql = "
SELECT
    l.id AS lot_id,
    l.block_no,
    l.lot_no,
    l.owner,
    l.user_id,

    COALESCE(SUM(d.monthly_amount), 0) AS total_dues,

    COALESCE(
        (SELECT SUM(p2.amount)
         FROM payments p2
         WHERE p2.lot_id = l.id),
        0
    ) AS total_paid,

    COUNT(
        DISTINCT CASE
            WHEN p.id IS NULL THEN d.id
        END
    ) AS months_unpaid

FROM lots l

LEFT JOIN dues d ON 1 = 1

LEFT JOIN payments p
    ON p.lot_id = l.id
    AND p.due_id = d.id

WHERE l.status = 'occupied'
";

if ($user['role'] === 'homeowner') {
    $sql .= " AND l.user_id = ?";
}

$sql .= "
GROUP BY
    l.id,
    l.block_no,
    l.lot_no,
    l.owner,
    l.user_id

ORDER BY l.block_no, l.lot_no
";

$stmt = $pdo->prepare($sql);

if ($user['role'] === 'homeowner') {
    $stmt->execute([$user['id']]);
} else {
    $stmt->execute();
}

$rows = $stmt->fetchAll();

foreach ($rows as &$row) {

    $row['total_dues'] = (float)$row['total_dues'];

    $row['total_paid'] = (float)$row['total_paid'];

    $row['balance'] = round(
        $row['total_dues'] - $row['total_paid'],
        2
    );

    $row['months_unpaid'] = (int)$row['months_unpaid'];

    $row['is_delinquent'] = $row['months_unpaid'] >= 3;
}

unset($row);

jsonResponse(200, [
    'success' => true,
    'data' => $rows
]);
