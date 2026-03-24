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

$stmt = $conn->prepare("
  SELECT task
  FROM weekly_tasks
  WHERE user_id = ?
  ORDER BY created_at DESC
");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$res = $stmt->get_result();

$tasks = [];
while ($row = $res->fetch_assoc()) {
  $tasks[] = $row["task"];  
}

json_out([
  "success" => true,
  "tasks" => $tasks
]);