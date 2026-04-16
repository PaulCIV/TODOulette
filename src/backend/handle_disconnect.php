<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);
$disconnected_id = intval($_POST['disconnected_id']); // New: who actually dropped

// Fetch session to see who is left
$stmt = $conn->prepare("SELECT user1_id, user2_id, status FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$s = $stmt->get_result()->fetch_assoc();

if (!$s || $s['status'] === 'finished') exit;

// If the opponent disconnected, I win. If I disconnected (ping failed), they win.
$winner_id = ($disconnected_id == $s['user1_id']) ? $s['user2_id'] : $s['user1_id'];

$stmt = $conn->prepare("UPDATE sessions SET status = 'finished' WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();

triggerPusher("session-$session_id", 'opponent-quit', [
    "winner_id" => $winner_id,
    "disconnected_id" => $disconnected_id
]);
