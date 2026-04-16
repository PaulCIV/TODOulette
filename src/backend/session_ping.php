<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);

// 1. Update the timestamp in the DB (Lazy Cleanup will check this)
$stmt = $conn->prepare("UPDATE sessions SET last_heartbeat = CURRENT_TIMESTAMP WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();

// 2. Broadcast to opponent
triggerPusher("session-$session_id", 'heartbeat', ["user_id" => $my_id]);
