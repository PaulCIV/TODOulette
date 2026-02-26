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

if ($_SERVER["REQUEST_METHOD"] !== "POST") json_out(["error" => "Invalid request type"], 405);

$user_id = require_auth($conn);

$title = trim($_POST["title"] ?? "");
$coin_reward = (int)($_POST["coin_reward"] ?? 5);

if ($title === "") json_out(["error" => "title required"], 400);
if ($coin_reward < 0) $coin_reward = 0;
if ($coin_reward > 1000) $coin_reward = 1000;

$stmt = $conn->prepare("
  INSERT INTO tasks (user_id, title, coin_reward, is_completed, created_at)
  VALUES (?, ?, ?, 0, NOW())
");
$stmt->bind_param("isi", $user_id, $title, $coin_reward);
$stmt->execute();

json_out([
  "success" => true,
  "task_id" => (int)$conn->insert_id
]);
