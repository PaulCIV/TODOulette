<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);

$stmt = $conn->prepare("SELECT * FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$s = $stmt->get_result()->fetch_assoc();

// Check if 60s lock has passed
if (time() < ($s['last_spin_at'] + 60)) {
    echo json_encode(["success" => false, "error" => "Too fast! Wait for the lock."]);
    exit;
}

// Determine which score to update
$score_col = ($my_id == $s['user1_id']) ? "user1_score" : "user2_score";
$conn->query("UPDATE sessions SET $score_col = $score_col + 1, current_task_id = -1 WHERE id = $session_id");

triggerPusher("session-$session_id", 'score-update', [
    'player_id' => $my_id,
    'new_task_ready' => true
]);
