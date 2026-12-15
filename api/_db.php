<?php

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://kapitbahayhoa-visitacion.vercel.app'
];

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}

header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Use EthioDeploy database when deployed.
// Keep XAMPP settings for local development.
$databaseUrl = getenv('DATABASE_URL');

if ($databaseUrl) {
    $db = parse_url($databaseUrl);

    if ($db === false || empty($db['host']) || empty($db['path'])) {
        http_response_code(500);
        exit(json_encode([
            'success' => false,
            'message' => 'Invalid database configuration.'
        ]));
    }

    $host = $db['host'];
    $port = $db['port'] ?? 3306;
    $name = ltrim($db['path'], '/');
    $user = urldecode($db['user'] ?? '');
    $pass = urldecode($db['pass'] ?? '');
} else {
    $host = '127.0.0.1';
    $port = 3306;
    $name = 'hoa_dues_tracker';
    $user = 'root';
    $pass = '';
}

$isHttps = (
    (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'
);

session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => $origin === 'https://kapitbahaya-visitacion.vercel.app'
        ? 'None'
        : 'Lax'
]);

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

try {
    $pdo = new PDO(
        "mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4",
        $user,
        $pass,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed. Check your database settings.'
    ]);
    exit;
}
