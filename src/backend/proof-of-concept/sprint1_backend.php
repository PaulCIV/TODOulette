<?php

function loadEnv($path) {
    if (!file_exists($path)) {
        die(json_encode(["error" => ".env file not found"]));
    }

    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) {
            continue;
        }

        list($name, $value) = explode('=', $line, 2);
        $name = trim($name);
        $value = trim($value);

        $_ENV[$name] = $value;
    }
}

loadEnv(__DIR__ . "/../.env");

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(["error" => "Only GET method allowed"]);
    exit;
}

$conn = new mysqli(
    $_ENV['DB_HOST'],
    $_ENV['DB_USER'],
    $_ENV['DB_PASS'],
    $_ENV['DB_NAME']
);


//$data = json_decode(file_get_contents("php://input"), true);

$username = $_GET["username"];
//echo $username;
//$password = $_POST["password"];
//$hash = password_hash($password, PASSWORD_DEFAULT);

if (empty($username)) {
    http_response_code(400);
    echo json_encode(["error" => "Cannot retreive user info without username"]);
    exit;
}

$stmt = $conn->prepare("SELECT id, username, coins, completed_task_count FROM users WHERE username = ?");
$stmt->bind_param("s", $username);
$stmt->execute();

$result = $stmt->get_result();

if ($result->num_rows === 0) {
    http_response_code(401);
    echo json_encode(["error" => "User does not exist"]);
    exit;
}

$userdata = $result->fetch_assoc();

echo json_encode([
    "success" => true,
    "userdata" => $userdata
]);

$stmt->close();
$conn->close();

