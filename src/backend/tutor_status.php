<?php
header("Content-Type: application/json");
include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    json_out(["success" => false, "error" => "Invalid request type"], 405);
}

$user_id = require_auth($conn);

/* fetch tutor status */
$stmt = $conn->prepare("SELECT tutor FROM users WHERE id = ? LIMIT 1");

if (!$stmt) {
    json_out(["success" => false, "error" => $conn->error], 500);
}

$stmt->bind_param("i", $user_id);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();

if (!$row) {
    json_out(["success" => false, "error" => "User not found"], 404);
}

json_out([
    "success" => true,
    "is_tutor" => (int)$row["tutor"]
]);