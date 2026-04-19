<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);
header('Content-Type: application/json');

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

if (!isset($_POST["session_id"]) || !isset($_POST["bet"])) {
    json_out(["error" => "Missing required fields"], 400);
}

$user_id = intval($my_id);
$session_id = intval($_POST['session_id']);
$raw_bet = $_POST['bet'];
$bet_amount = intval($raw_bet);

// Validation: No decimals, no negatives, no zeros
if ($bet_amount <= 0 || strpos($raw_bet, '.') !== false) {
    json_out(["success" => false, "error" => "Invalid bet amount"], 400);
}

// 1. Fetch the session to check existence and match the starter's bet
$stmt = $conn->prepare("SELECT user1_bet, status FROM sessions WHERE id = ? AND user2_id = ?");
$stmt->bind_param("ii", $session_id, $user_id);
$stmt->execute();
$session = $stmt->get_result()->fetch_assoc();

if (!$session || $session['status'] !== 'pending') {
    json_out(["success" => false, "error" => "Session not found or already started"], 404);
}

// 2. Check Coin Balance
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
    // 3. Deduct Coins
    $deduct_stmt = $conn->prepare("UPDATE users SET coins = coins - ? WHERE id = ?");
    $deduct_stmt->bind_param("ii", $bet_amount, $user_id);
    $deduct_stmt->execute();

    // 4. Update status to active and set user2_bet
    $update_stmt = $conn->prepare("UPDATE sessions SET status = 'active', user2_bet = ? WHERE id = ? AND user2_id = ? AND status = 'pending'");
    $update_stmt->bind_param("iii", $bet_amount, $session_id, $user_id);
    $update_stmt->execute();

    if ($conn->affected_rows === 0) {
        throw new Exception("Could not join session.");
    }

    $conn->commit();
    $total_pool = intval($session['user1_bet']) + intval($bet_amount);
    // 5. Alert User 1 that the game is starting
    triggerPusher("session-$session_id", 'player-joined', ['user2_id' => $user_id, 'bet_pool'=>$total_pool]);

    echo json_encode(["success" => true]);

} catch (Exception $e) {
    $conn->rollback();
    echo json_encode([
        "success" => false, 
        "error" => $e->getMessage()
    ]);
}
