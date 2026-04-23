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

    $betRaw = $_POST["bet"] ?? "";
    if ($betRaw === "" || !preg_match('/^\d+$/', (string)$betRaw)) {
        json_response(["success" => false, "error" => "bet required"], 400);
    }

    $bet = (int)$betRaw;
    if ($bet <= 0) {
        json_response(["success" => false, "error" => "invalid bet amount"], 400);
    }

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
    if ($bet > $currentCoins) {
        json_response(["success" => false, "error" => "insufficient coins"], 400);
    }

    $newCoins = $currentCoins - $bet;

    $firstWin = random_int(0, 1) === 1;
    $currentWinnings = $firstWin ? $bet * 2 : 0;
    $outcome = $firstWin ? "win" : "lose";
    $status = $firstWin ? "can_continue" : "finished";

    $conn->begin_transaction();

    $updateCoins = $conn->prepare("UPDATE users SET coins = ? WHERE id = ?");
    $updateCoins->bind_param("ii", $newCoins, $userId);
    $updateCoins->execute();
    $updateCoins->close();

    $stepCount = 1;
    $stmt = $conn->prepare("
        INSERT INTO double_or_nothing_games
        (user_id, bet, current_winnings, status, step_count, outcome)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    if (!$stmt) {
        throw new Exception("Failed to prepare insert: " . $conn->error);
    }

    $stmt->bind_param("iiisis", $userId, $bet, $currentWinnings, $status, $stepCount, $outcome);
    $stmt->execute();
    $sessionId = (int)$stmt->insert_id;
    $stmt->close();

    $conn->commit();

    json_response([
        "success" => true,
        "session_id" => $sessionId,
        "bet" => $bet,
        "current_winnings" => $currentWinnings,
        "outcome" => $outcome,
        "status" => $status,
        "new_balance" => $newCoins,
    ]);
} catch (Throwable $e) {
    if ($conn->errno) {
        $conn->rollback();
    }
    json_response([
        "success" => false,
        "error" => "Failed to start session",
        "details" => $e->getMessage()
    ], 500);
}