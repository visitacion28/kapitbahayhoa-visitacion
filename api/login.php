<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_response.php';

requireMethod(['POST']);

$data = getJsonInput();

$email = trim((string)($data['email'] ?? ''));
$password = (string)($data['password'] ?? '');

if ($email === '' || $password === '') {
    jsonResponse(422, [
        'success' => false,
        'message' => 'Email and password are required.'
    ]);
}

$stmt = $pdo->prepare(
    'SELECT id, name, email, password, role
     FROM users
     WHERE email = ?
     LIMIT 1'
);

$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password'])) {
    jsonResponse(401, [
        'success' => false,
        'message' => 'Invalid email or password.'
    ]);
}

session_regenerate_id(true);

unset($user['password']);

$_SESSION['user'] = $user;

jsonResponse(200, [
    'success' => true,
    'message' => 'Login successful.',
    'user' => $user
]);
