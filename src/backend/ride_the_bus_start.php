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

function fresh_deck(): array {
    $suits = ["Hearts", "Diamonds", "Clubs", "Spades"];
    $ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    $deck = [];

    foreach ($suits as $suit) {
        foreach ($ranks as $rank) {
            $deck[] = ["rank" => $rank, "suit" => $suit];
        }
    }

    shuffle($deck);
    return $deck;
}

function draw_card(array &$deck): array {
    if (count($deck) === 0) {
        $deck = fresh_deck();
    }
    return array_shift($deck);
}

function ride_bus_prompt(int $round): string {
    return match ($round) {
        1 => "Red or Black?",
        2 => "Higher or Lower?",
        3 => "Inside or Outside?",
        4 => "Guess the Suit",
        default => "",
    };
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

    $newBalance = $currentCoins - $bet;

    $deck = fresh_deck();
    $firstCard = draw_card($deck);
    $revealedCards = [$firstCard];

    $round = 1;
    $prompt = ride_bus_prompt($round);
    $multiplier = 1;

    $conn->begin_transaction();

    $updateCoins = $conn->prepare("UPDATE users SET coins = ? WHERE id = ?");
    $updateCoins->bind_param("ii", $newBalance, $userId);
    $updateCoins->execute();
    $updateCoins->close();

    $deckJson = json_encode(array_values($deck), JSON_UNESCAPED_UNICODE);
    $revealedJson = json_encode($revealedCards, JSON_UNESCAPED_UNICODE);

    $insert = $conn->prepare("
        INSERT INTO ride_the_bus_games
        (user_id, bet, deck_json, revealed_cards_json, round_num, current_prompt, multiplier, status, outcome, payout)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'in_progress', NULL, 0)
    ");

    if (!$insert) {
        throw new Exception("Failed to prepare insert: " . $conn->error);
    }

    $insert->bind_param("iissisi", $userId, $bet, $deckJson, $revealedJson, $round, $prompt, $multiplier);
    $insert->execute();
    $gameId = (int)$insert->insert_id;
    $insert->close();

    $conn->commit();

    $color = in_array($firstCard["suit"], ["Hearts", "Diamonds"], true) ? "Red" : "Black";

    json_response([
        "success" => true,
        "game_id" => $gameId,
        "bet" => $bet,
        "round" => 1,
        "prompt" => $prompt,
        "card" => [
            "rank" => $firstCard["rank"],
            "suit" => $firstCard["suit"],
            "color" => $color,
        ],
        "multiplier" => 1,
        "status" => "in_progress",
        "new_balance" => $newBalance,
    ]);
} catch (Throwable $e) {
    if ($conn->errno) {
        $conn->rollback();
    }
    json_response([
        "success" => false,
        "error" => "Failed to start game",
        "details" => $e->getMessage()
    ], 500);
}