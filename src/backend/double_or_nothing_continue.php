<?php
declare(strict_types=1);

ini_set('display_errors', 1);
error_reporting(E_ALL);

header("Content-Type: application/json");

require_once __DIR__ . "/connection.php";
require_once __DIR__ . "/auth.php";

function json_response(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

try {
    $userId = require_auth($conn);

    $sessionIdRaw = $_POST["session_id"] ?? "";
    if ($sessionIdRaw === "" || !preg_match('/^\d+$/', (string)$sessionIdRaw)) {
        json_response(["success" => false, "error" => "session_id required"], 400);
    }

    $sessionId = (int)$sessionIdRaw;

    $stmt = $conn->prepare("
        SELECT id, user_id, bet, current_winnings, status, step_count
        FROM double_or_nothing_games
        WHERE id = ?
        LIMIT 1
    ");
    if (!$stmt) {
        throw new Exception("Failed to prepare session lookup: " . $conn->error);
    }
    $stmt->bind_param("i", $sessionId);
    $stmt->execute();
    $result = $stmt->get_result();
    $session = $result ? $result->fetch_assoc() : null;
    $stmt->close();

    if (!$session) {
        json_response(["success" => false, "error" => "session not found"], 404);
    }

    if ((int)$session["user_id"] !== $userId) {
        json_response(["success" => false, "error" => "wrong session"], 403);
    }

    if ((string)$session["status"] !== "can_continue") {
        json_response(["success" => false, "error" => "session already finished"], 400);
    }

    $win = random_int(0, 1) === 1;
    $currentWinnings = (int)$session["current_winnings"];
    $newWinnings = $win ? $currentWinnings * 2 : 0;
    $outcome = $win ? "win" : "lose";
    $status = $win ? "can_continue" : "finished";

    $stmt = $conn->prepare("SELECT coins FROM users WHERE id = ? LIMIT 1");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    $user = $result ? $result->fetch_assoc() : null;
    $stmt->close();

    if (!$user) {
        json_response(["success" => false, "error" => "User not found"], 404);
    }

    $newBalance = (int)$user["coins"];

    $conn->begin_transaction();

    $newStepCount = (int)$session["step_count"] + 1;

    $update = $conn->prepare("
        UPDATE double_or_nothing_games
        SET current_winnings = ?, status = ?, step_count = ?, outcome = ?
        WHERE id = ?
    ");
    if (!$update) {
        throw new Exception("Failed to prepare update: " . $conn->error);
    }

    $update->bind_param("isisi", $newWinnings, $status, $newStepCount, $outcome, $sessionId);
    $update->execute();
    $update->close();

    $conn->commit();

    json_response([
        "success" => true,
        "session_id" => $sessionId,
        "current_winnings" => $newWinnings,
        "outcome" => $outcome,
        "new_balance" => $newBalance,
        "status" => $status,
    ]);
} catch (Throwable $e) {
    if ($conn->errno) {
        $conn->rollback();
    }
    json_response([
        "success" => false,
        "error" => "Failed to continue session",
        "details" => $e->getMessage()
    ], 500);
}