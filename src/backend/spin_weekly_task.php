<?php
header("Content-Type: application/json");
header("Content-Type: application/json");
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);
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
// Grab ONE random weekly task
$stmt = $conn->prepare("
    SELECT id, task
    FROM weekly_tasks
    WHERE user_id = ?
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
        "message" => "No weekly tasks"
    ]);
}
$task = $res->fetch_assoc();
$response_task = [
    "id" => (int)$task["id"],
    "title" => $task["task"],
];
json_out([
    "success" => true,
    "task" => $response_task
]);
