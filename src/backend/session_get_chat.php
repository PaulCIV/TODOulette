<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

$user_id = require_auth($conn);
$session_id = isset($_GET['session_id']) ? intval($_GET['session_id']) : null;

if (!$session_id) {
    echo json_encode(["success" => false, "error" => "Missing session ID"]);
    exit;
}

// Security Check: Is user a participant?
$stmt = $conn->prepare("SELECT user1_id, user2_id FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$session = $stmt->get_result()->fetch_assoc();

if (!$session || ($user_id != $session['user1_id'] && $user_id != $session['user2_id'])) {
    echo json_encode(["success" => false, "error" => "Unauthorized access"]);
    exit;
}

// Fetch history using 'timestamp' column
$stmt = $conn->prepare("
    SELECT m.message, u.username, m.user_id, DATE_FORMAT(m.timestamp, '%H:%i') as time
    FROM session_messages m
    JOIN users u ON m.user_id = u.id
    WHERE m.session_id = ?
    ORDER BY m.timestamp ASC
");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$result = $stmt->get_result();

$messages = [];
while ($row = $result->fetch_assoc()) {
    $messages[] = $row;
}

echo json_encode([
    "success" => true,
    "messages" => $messages
]);
