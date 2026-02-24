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

if ($_SERVER["REQUEST_METHOD"] !== "GET") json_out(["error" => "Invalid request type"], 405);

$user_id = require_auth($conn);

$stmt = $conn->prepare("
  SELECT id, title, coin_reward, is_completed, completed_at, created_at
  FROM tasks
  WHERE user_id = ?
  ORDER BY is_completed ASC, created_at DESC
");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$res = $stmt->get_result();

$tasks = [];
while ($row = $res->fetch_assoc()) {
  $tasks[] = [
    "id" => (int)$row["id"],
    "title" => $row["title"],
    "coin_reward" => (int)$row["coin_reward"],
    "is_completed" => (int)$row["is_completed"],
    "completed_at" => $row["completed_at"],
    "created_at" => $row["created_at"],
  ];
}

json_out(["success" => true, "tasks" => $tasks]);
