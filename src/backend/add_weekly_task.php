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

$stmt = $conn->prepare("
  INSERT INTO weekly_tasks (user_id, task)
  VALUES (?, ?)
");
$stmt->bind_param("is", $user_id, $task);
$stmt->execute();

json_out([
  "success" => true,
  "task_id" => (int)$conn->insert_id
]);
