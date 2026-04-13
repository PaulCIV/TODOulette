<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$user_id = require_auth($conn);

$session_id = isset($_POST['session_id']) ? intval($_POST['session_id']) : null;
$message = isset($_POST['message']) ? trim($_POST['message']) : '';

if (!$session_id || $message === '') {
    echo json_encode(["success" => false, "error" => "Missing session ID or message"]);
    exit;
}

// Security Check: Is user a participant?
$stmt = $conn->prepare("SELECT user1_id, user2_id FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$session = $stmt->get_result()->fetch_assoc();

if (!$session || ($user_id != $session['user1_id'] && $user_id != $session['user2_id'])) {
    echo json_encode(["success" => false, "error" => "Unauthorized participation"]);
    exit;
}

// Get username for Pusher
$stmt = $conn->prepare("SELECT username FROM users WHERE id = ?");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$username = $stmt->get_result()->fetch_assoc()['username'];

// Insert using 'timestamp' column
$stmt = $conn->prepare("INSERT INTO session_messages (session_id, user_id, message) VALUES (?, ?, ?)");
$stmt->bind_param("iis", $session_id, $user_id, $message);

if ($stmt->execute()) {
    triggerPusher("session-$session_id", 'incoming-msg', [
        "username" => $username,
        "message" => $message,
        "user_id" => $user_id,
        "timestamp" => date("H:i")
    ]);

    echo json_encode(["success" => true]);
} else {
    echo json_encode(["success" => false, "error" => "Failed to save message"]);
}
