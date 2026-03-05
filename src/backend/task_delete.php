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

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    json_out(["error" => "Invalid request type"], 405);
}

$user_id = require_auth($conn);

$task_id = (int)($_POST["task_id"] ?? 0);
if ($task_id <= 0) json_out(["error" => "task_id required"], 400);

// (Optional) fetch task info before delete (nice for UI)
$get = $conn->prepare("SELECT id, title, is_completed FROM tasks WHERE id = ? AND user_id = ? LIMIT 1");
$get->bind_param("ii", $task_id, $user_id);
$get->execute();
$res = $get->get_result();

if ($res->num_rows === 0) {
    json_out(["error" => "Task not found"], 404);
}

$task = $res->fetch_assoc();

$stmt = $conn->prepare("DELETE FROM tasks WHERE id = ? AND user_id = ? LIMIT 1");
$stmt->bind_param("ii", $task_id, $user_id);
$stmt->execute();

if ($stmt->affected_rows !== 1) {
    json_out(["error" => "Failed to delete task"], 500);
}

json_out([
    "success" => true,
    "deleted" => [
        "id" => (int)$task["id"],
        "title" => $task["title"],
        "was_completed" => (int)$task["is_completed"]
    ]
]);
