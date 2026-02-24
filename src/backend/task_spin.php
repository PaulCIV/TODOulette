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
    json_out(["error" => "Invalid request type"], 405);
}

$user_id = require_auth($conn);

// Grab ONE random incomplete task
$stmt = $conn->prepare("
    SELECT id, title, coin_reward
    FROM tasks
    WHERE user_id = ? AND is_completed = 0
    ORDER BY RAND()
    LIMIT 1
");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$res = $stmt->get_result();

if ($res->num_rows === 0) {
    json_out([
        "success" => true,
        "task" => null,
        "message" => "No incomplete tasks to spin"
    ]);
}

$row = $res->fetch_assoc();

json_out([
    "success" => true,
    "task" => [
        "id" => (int)$row["id"],
        "title" => $row["title"],
        "coin_reward" => (int)$row["coin_reward"]
    ]
]);
