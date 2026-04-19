<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

$my_id = require_auth($conn);

if (!isset($_GET['id'])) {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Missing session ID"]);
    exit;
}

$session_id = intval($_GET['id']);

$stmt = $conn->prepare("SELECT * FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$res = $stmt->get_result();
$session = $res->fetch_assoc();

if (!$session || ($session['user1_id'] !== $my_id && $session['user2_id'] !== $my_id)) {
    http_response_code(403);
    echo json_encode(["success" => false, "error" => "Access Denied"]);
    exit;
}

// Calculate total bet pool for the frontend to display
$bet_pool = intval($session['user1_bet']) + intval($session['user2_bet']);

// Get task details for the pool
$pool = json_decode($session['task_pool']);
$tasks = [];
if (!empty($pool)) {
    $ids = implode(',', array_map('intval', $pool));
    // It's safer to use a prepared statement or verify the IDs are integers (which array_map does here)
    $result = $conn->query("SELECT * FROM session_tasks WHERE id IN ($ids)");
    while($row = $result->fetch_assoc()) $tasks[] = $row;
}

echo json_encode([
    "success" => true, 
    "session" => $session, 
    "tasks" => $tasks,
    "bet_pool" => $bet_pool
]);
