<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);
header('Content-Type: application/json');

include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

$my_id = require_auth($conn);

if ($_SERVER["REQUEST_METHOD"] != "POST") {
    json_out(["error" => "Method not allowed"], 405);
}

if (!isset($_POST["friend_id"]) || !isset($_POST["bet"])) {
    json_out(["error" => "Missing required fields"], 400);
}

$user_id = intval($my_id);
$friend_id = intval($_POST['friend_id']);
$raw_bet = $_POST['bet'];
$bet_amount = intval($raw_bet);

// Validation: No decimals, no negatives, no zeros
if ($bet_amount <= 0 || strpos($raw_bet, '.') !== false) {
    json_out(["success" => false, "error" => "Invalid bet amount"], 400);
}

if ($user_id === $friend_id) {
    json_out(["success" => false, "error" => "Cannot session with yourself"], 400);
}

// --- GHOST SESSION CLEANUP ---
$active_timeout = date("Y-m-d H:i:s", time() - 30);
$pending_timeout = date("Y-m-d H:i:s", time() - 30);

$cleanup_stmt = $conn->prepare("
    UPDATE sessions 
    SET status = 'finished' 
    WHERE (status = 'active' AND last_heartbeat < ?)
       OR (status = 'pending' AND last_heartbeat < ?)
    AND (user1_id = ? OR user2_id = ?)
");
$cleanup_stmt->bind_param("ssii", $active_timeout, $pending_timeout, $user_id, $user_id);
$cleanup_stmt->execute();

// Prevent duplicate sessions
$stmt = $conn->prepare("
    SELECT id FROM sessions 
    WHERE ((user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?))
    AND (status = 'pending' OR status = 'active')
");
$stmt->bind_param("iiii", $user_id, $friend_id, $friend_id, $user_id);
$stmt->execute();
$stmt->store_result();

if ($stmt->num_rows > 0) {
    $stmt->bind_result($existing_id);
    $stmt->fetch();
    json_out([
        "success" => false, 
        "error" => "A session is already in progress.",
        "session_id" => $existing_id
    ], 400);
}

// Check Coin Balance
$balance_stmt = $conn->prepare("SELECT coins FROM users WHERE id = ?");
$balance_stmt->bind_param("i", $user_id);
$balance_stmt->execute();
$res = $balance_stmt->get_result()->fetch_assoc();

if ($res['coins'] < $bet_amount) {
    json_out(["success" => false, "error" => "Insufficient funds"], 400);
}

// Start Transaction
$conn->begin_transaction();

try {
    // 1. Deduct Coins
    $deduct_stmt = $conn->prepare("UPDATE users SET coins = coins - ? WHERE id = ?");
    $deduct_stmt->bind_param("ii", $bet_amount, $user_id);
    $deduct_stmt->execute();

    // 2. Generate Tasks
    $result = $conn->query("SELECT id FROM session_tasks ORDER BY RAND() LIMIT 3");
    $task_ids = [];
    while ($row = $result->fetch_assoc()) {
        $task_ids[] = $row['id'];
    }
    $task_pool_json = json_encode($task_ids);
    
    // 3. Insert Session with user1_bet
    $stmt = $conn->prepare("INSERT INTO sessions (user1_id, user2_id, status, task_pool, user1_score, user2_score, current_task_id, winner_id, user1_bet) VALUES (?, ?, 'pending', ?, 0, 0, -1, -1, ?)");
    $stmt->bind_param("iisi", $user_id, $friend_id, $task_pool_json, $bet_amount);
    
    if (!$stmt->execute()) {
        throw new Exception("Session creation failed");
    }  
    
    $sessionId = $conn->insert_id;

    $conn->commit();
    echo json_encode([
        "success" => true, 
        "session_id" => $sessionId
    ]);

} catch (Exception $e) {
    $conn->rollback();
    echo json_encode([
        "success" => false, 
        "error" => $e->getMessage()
    ]);
}
