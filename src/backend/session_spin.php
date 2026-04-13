<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);

// Fetch pool
$stmt = $conn->prepare("SELECT task_pool FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();
$pool = json_decode($row['task_pool']);

if (empty($pool)) {
  $stmt = $conn->prepare("
        SELECT 
            CASE 
                WHEN user1_score > user2_score THEN user1_id
                WHEN user2_score > user1_score THEN user2_id
                ELSE 0 
            END AS winner_id
        FROM sessions 
        WHERE id = ?
    ");
  $stmt->bind_param("i", $session_id);
  $stmt->execute();
  $result = $stmt->get_result()->fetch_assoc();
  $winner_id = $result['winner_id'];

    // Update the session status to 'finished' in the DB so snoopers can't keep playing
  $updateStmt = $conn->prepare("UPDATE sessions SET status = 'finished' WHERE id = ?");
  $updateStmt->bind_param("i", $session_id);
  $updateStmt->execute();

  triggerPusher("session-$session_id", 'game-over', [
    "winner_id" => $winner_id,
    "note" => ($winner_id == 0) ? "It's a draw!" : "We have a winner"
  ]);
  exit;
}

$next_index = array_rand($pool);
$next_task_id = $pool[$next_index];
unset($pool[$next_index]); // Remove from pool

$new_pool = json_encode(array_values($pool));
$unlock_at = time() + 60; // 60 seconds from now

$update = $conn->prepare("UPDATE sessions SET task_pool = ?, current_task_id = ?, last_spin_at = ? WHERE id = ?");
$now_ts = time();
$update->bind_param("siii", $new_pool, $next_task_id, $now_ts, $session_id);
$update->execute();

triggerPusher("session-$session_id", 'new-task', [
    'task_id' => $next_task_id,
    'unlock_at' => $unlock_at
]);
