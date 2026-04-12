<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);

$stmt = $conn->prepare("SELECT user1_id, user2_id FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$s = $stmt->get_result()->fetch_assoc();

$winner_id = ($my_id == $s['user1_id']) ? $s['user2_id'] : $s['user1_id'];

$update = $conn->prepare("UPDATE sessions SET status = 'finished', winner_id = ? WHERE id = ?");
$update->bind_param("ii", $winner_id, $session_id);
$update->execute();

triggerPusher("session-$session_id", 'opponent-quit', ['winner_id' => $winner_id]);
