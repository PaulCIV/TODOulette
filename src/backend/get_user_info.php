<?php

include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    json_out(["error" => "Invalid request method"], 405);
}

$user_id = require_auth($conn);

$stmt = $conn->prepare("SELECT id, username, completed_task_count, pfp_path, form_id FROM users WHERE id = ?");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();


if ($result->num_rows === 0) {
    json_out(["error" => "User not found"], 404);
}

$user = $result->fetch_assoc();

json_out([
    "success" => true,
    "data" => $user
]);
