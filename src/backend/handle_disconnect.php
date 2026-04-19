<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);
$disconnected_id = intval($_POST['disconnected_id']); 

// Fetch session to check status and bets
$stmt = $conn->prepare("SELECT user1_id, user2_id, status, user1_bet, user2_bet FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$s = $stmt->get_result()->fetch_assoc();

// If no session or already finished, just stop
if (!$s || $s['status'] === 'finished') exit;

$conn->begin_transaction();

try {
    // 1. Identify Winner vs Loser
    $winner_id = ($disconnected_id == $s['user1_id']) ? $s['user2_id'] : $s['user1_id'];
    $pot = intval($s['user1_bet']) + intval($s['user2_bet']);

    // 2. Handle Payouts based on phase
    if ($s['status'] === 'active') {
        // FORFEIT: Winner takes the whole pot
        if ($winner_id > 0 && $pot > 0) {
            $award = $conn->prepare("UPDATE users SET coins = coins + ? WHERE id = ?");
            $award->bind_param("ii", $pot, $winner_id);
            $award->execute();
        }
    } 
    else if ($s['status'] === 'pending') {
        // REFUND: Starter left before a match, give their bet back
        $starter_id = $s['user1_id'];
        $refund_amount = intval($s['user1_bet']);
        
        if ($refund_amount > 0) {
            $refund = $conn->prepare("UPDATE users SET coins = coins + ? WHERE id = ?");
            $refund->bind_param("ii", $refund_amount, $starter_id);
            $refund->execute();
        }
    }

    // 3. Close Session
    $close = $conn->prepare("UPDATE sessions SET status = 'finished', winner_id = ? WHERE id = ?");
    $close_winner = ($s['status'] === 'active') ? $winner_id : -1; // -1 indicates no winner (refunded)
    $close->bind_param("ii", $close_winner, $session_id);
    $close->execute();

    $conn->commit();

    // 4. Notify Frontend
    triggerPusher("session-$session_id", 'opponent-quit', [
        "winner_id" => ($s['status'] === 'active') ? $winner_id : null,
        "disconnected_id" => $disconnected_id,
        "refunded" => ($s['status'] === 'pending')
    ]);

} catch (Exception $e) {
    $conn->rollback();
    // Silent fail or log error
}
