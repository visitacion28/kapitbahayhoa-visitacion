<?php
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_response.php';

requireMethod(['POST']);

$_SESSION = [];

if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();

    setcookie(
        session_name(),
        '',
        time() - 42000,
        $params['path'],
        '',
        $params['secure'],
        $params['httponly']
    );
}

session_destroy();

jsonResponse(200, [
    'success' => true,
    'message' => 'Logged out successfully.'
]);
