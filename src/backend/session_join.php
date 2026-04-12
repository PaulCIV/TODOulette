<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);

// 1. Update status and ensure this user is the intended invitee
$stmt = $conn->prepare("UPDATE sessions SET status = 'active' WHERE id = ? AND user2_id = ? AND status = 'pending'");
$stmt->bind_param("ii", $session_id, $my_id);
$stmt->execute();

if ($stmt->affected_rows > 0) {
    // 2. Alert User 1 that the game is starting
    triggerPusher("session-$session_id", 'player-joined', ['user2_id' => $my_id]);
    echo json_encode(["success" => true]);
} else {
    echo json_encode(["success" => false, "error" => "Could not join session."]);
}
