<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);

// 1. Fetch current state to check the timer
$stmt = $conn->prepare("SELECT user1_id, user2_id, last_spin_at, current_task_id FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$s = $stmt->get_result()->fetch_assoc();

if (!$s) {
    echo json_encode(["success" => false, "error" => "Session not found"]);
    exit;
}

// 2. Check the 60s lock
if (time() < ($s['last_spin_at'] + 60)) {
    echo json_encode(["success" => false, "error" => "Too fast! Wait for the lock."]);
    exit;
}

// 3. ATOMIC UPDATE
// We only update IF current_task_id is the one we think it is (not -1)
$score_col = ($my_id == $s['user1_id']) ? "user1_score" : "user2_score";
$task_to_complete = $s['current_task_id'];

if ($task_to_complete == -1) {
    echo json_encode(["success" => false, "error" => "Task already completed!"]);
    exit;
}

$update_query = "UPDATE sessions 
                 SET $score_col = $score_col + 1, current_task_id = -1 
                 WHERE id = ? AND current_task_id = ?";

$update_stmt = $conn->prepare($update_query);
$update_stmt->bind_param("ii", $session_id, $task_to_complete);
$update_stmt->execute();

// 4. Check if we actually won the race
if ($update_stmt->affected_rows > 0) {
    // Only trigger Pusher if THIS request was the one that successfully updated the DB
    triggerPusher("session-$session_id", 'score-update', [
      'player_id' => $my_id,
      'task_id' => $task_to_complete,
      'is_inviter' => ($my_id == $s['user1_id'])
    ]);
    echo json_encode(["success" => true]);
} else {
    // Someone else beat you to it between step 1 and step 3
    echo json_encode(["success" => false, "error" => "Beat by opponent!"]);
}
