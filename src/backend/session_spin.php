<?php
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");
require_once 'pusher_helper.php';

$my_id = require_auth($conn);
$session_id = intval($_POST['session_id']);

// 1. Fetch pool and bets
$stmt = $conn->prepare("SELECT user1_id, user2_id, task_pool, user1_bet, user2_bet, user1_score, user2_score FROM sessions WHERE id = ?");
$stmt->bind_param("i", $session_id);
$stmt->execute();
$row = $stmt->get_result()->fetch_assoc();

if (!$row) {
    echo json_encode(["success" => false, "error" => "Session not found"]);
    exit;
}

// Security: Ensure the person spinning is actually in this game
if ($my_id != $row['user1_id'] && $my_id != $row['user2_id']) {
    echo json_encode(["success" => false, "error" => "Unauthorized"]);
    exit;
}

$pool = json_decode($row['task_pool']);

// 2. Handle Game Over (Pool is empty)
if (empty($pool)) {
    $user1_score = $row['user1_score'];
    $user2_score = $row['user2_score'];
    $pot = intval($row['user1_bet']) + intval($row['user2_bet']);
    
    $winner_id = 0;
    if ($user1_score > $user2_score) {
        $winner_id = $row['user1_id'];
    } elseif ($user2_score > $user1_score) {
        $winner_id = $row['user2_id'];
    }

    $conn->begin_transaction();
    try {
        // Update session to finished
        $updateStmt = $conn->prepare("UPDATE sessions SET status = 'finished', winner_id = ? WHERE id = ?");
        $updateStmt->bind_param("ii", $winner_id, $session_id);
        $updateStmt->execute();

        // Award the Pot to the winner (if not a draw)
        if ($winner_id > 0 && $pot > 0) {
            $awardStmt = $conn->prepare("UPDATE users SET coins = coins + ? WHERE id = ?");
            $awardStmt->bind_param("ii", $pot, $winner_id);
            $awardStmt->execute();
        }

        $conn->commit();

        triggerPusher("session-$session_id", 'game-over', [
            "winner_id" => $winner_id,
            "note" => ($winner_id == 0) ? "It's a draw!" : "We have a winner",
            "pot_awarded" => $pot
        ]);
        exit;

    } catch (Exception $e) {
        $conn->rollback();
        echo json_encode(["success" => false, "error" => "Failed to finalize game"]);
        exit;
    }
}

// 3. Handle Next Spin
$next_index = array_rand($pool);
$next_task_id = $pool[$next_index];
unset($pool[$next_index]); 

$new_pool = json_encode(array_values($pool));
$unlock_at = time() + 60; 

$update = $conn->prepare("UPDATE sessions SET task_pool = ?, current_task_id = ?, last_spin_at = ? WHERE id = ?");
$now_ts = time();
$update->bind_param("siii", $new_pool, $next_task_id, $now_ts, $session_id);
$update->execute();

triggerPusher("session-$session_id", 'new-task', [
    'task_id' => $next_task_id,
    'unlock_at' => $unlock_at
]);
