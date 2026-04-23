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
        SELECT id, user_id, current_winnings, status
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
        json_response(["success" => false, "error" => "no active session"], 400);
    }

    $finalWinnings = (int)$session["current_winnings"];

    $stmt = $conn->prepare("SELECT coins FROM users WHERE id = ? LIMIT 1");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    $user = $result ? $result->fetch_assoc() : null;
    $stmt->close();

    if (!$user) {
        json_response(["success" => false, "error" => "User not found"], 404);
    }

    $currentCoins = (int)$user["coins"];
    $newCoins = $currentCoins + $finalWinnings;

    $conn->begin_transaction();

    $updateCoins = $conn->prepare("UPDATE users SET coins = ? WHERE id = ?");
    $updateCoins->bind_param("ii", $newCoins, $userId);
    $updateCoins->execute();
    $updateCoins->close();

    $update = $conn->prepare("
        UPDATE double_or_nothing_games
        SET status = 'finished', outcome = 'cashout'
        WHERE id = ?
    ");
    if (!$update) {
        throw new Exception("Failed to prepare update: " . $conn->error);
    }
    $update->bind_param("i", $sessionId);
    $update->execute();
    $update->close();

    $conn->commit();

    json_response([
        "success" => true,
        "session_id" => $sessionId,
        "final_winnings" => $finalWinnings,
        "new_balance" => $newCoins,
        "status" => "finished",
    ]);
} catch (Throwable $e) {
    if ($conn->errno) {
        $conn->rollback();
    }
    json_response([
        "success" => false,
        "error" => "Failed to cash out",
        "details" => $e->getMessage()
    ], 500);
}