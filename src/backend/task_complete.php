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

$task_id = (int)($_POST["task_id"] ?? 0);
if ($task_id <= 0) json_out(["error" => "task_id required"], 400);

$conn->begin_transaction();

try {
  // Lock the task row so two requests can't both award coins
  $stmt = $conn->prepare("
    SELECT id, coin_reward, is_completed
    FROM tasks
    WHERE id = ? AND user_id = ?
    FOR UPDATE
  ");
  $stmt->bind_param("ii", $task_id, $user_id);
  $stmt->execute();
  $res = $stmt->get_result();

  if ($res->num_rows === 0) {
    $conn->rollback();
    json_out(["error" => "Task not found"], 404);
  }

  $task = $res->fetch_assoc();
  if ((int)$task["is_completed"] === 1) {
    $conn->rollback();
    json_out(["error" => "Task already completed"], 409);
  }

  $reward = (int)$task["coin_reward"];

  // Mark task complete
  $stmt2 = $conn->prepare("
    UPDATE tasks
    SET is_completed = 1, completed_at = NOW()
    WHERE id = ? AND user_id = ? AND is_completed = 0
  ");
  $stmt2->bind_param("ii", $task_id, $user_id);
  $stmt2->execute();

  if ($stmt2->affected_rows !== 1) {
    $conn->rollback();
    json_out(["error" => "Failed to complete task"], 500);
  }

  // Award coins + increment completed_task_count
  $stmt3 = $conn->prepare("
    UPDATE users
    SET coins = coins + ?, completed_task_count = completed_task_count + 1
    WHERE id = ?
  ");
  $stmt3->bind_param("ii", $reward, $user_id);
  $stmt3->execute();

  // Return updated coins
  $stmt4 = $conn->prepare("SELECT coins, completed_task_count FROM users WHERE id = ? LIMIT 1");
  $stmt4->bind_param("i", $user_id);
  $stmt4->execute();
  $u = $stmt4->get_result()->fetch_assoc();

  $conn->commit();

  json_out([
    "success" => true,
    "task_id" => $task_id,
    "reward" => $reward,
    "coins" => (int)$u["coins"],
    "completed_task_count" => (int)$u["completed_task_count"]
  ]);

} catch (Throwable $e) {
  $conn->rollback();
  json_out(["error" => "Server error", "details" => $e->getMessage()], 500);
}
