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

$task = trim($_POST["task"] ?? "");

if ($task === "") {
    json_out(["error" => "task required"], 400);
}


$get = $conn->prepare("
    SELECT task
    FROM weekly_tasks
    WHERE task = ? AND user_id = ?
    LIMIT 1
");

$get->bind_param("si", $task, $user_id);
$get->execute();
$res = $get->get_result();

if ($res->num_rows === 0) {
    json_out(["error" => "Weekly task not found"], 404);
}

$taskRow = $res->fetch_assoc();


$stmt = $conn->prepare("
    DELETE FROM weekly_tasks
    WHERE task = ? AND user_id = ?
    LIMIT 1
");

$stmt->bind_param("si", $task, $user_id);
$stmt->execute();

if ($stmt->affected_rows !== 1) {
    json_out(["error" => "Failed to delete weekly task"], 500);
}

json_out([
    "success" => true,
    "deleted" => [
        "task" => $taskRow["task"]
    ]
]);