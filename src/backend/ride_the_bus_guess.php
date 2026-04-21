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

function ride_bus_multiplier(int $round): int {
    return match ($round) {
        1 => 1,
        2 => 2,
        3 => 4,
        4 => 6,
        default => 1,
    };
}

function rank_value(string $rank): int {
    return match ($rank) {
        "A" => 14,
        "K" => 13,
        "Q" => 12,
        "J" => 11,
        default => (int)$rank,
    };
}

try {
    $userId = require_auth($conn);

    $gameIdRaw = $_POST["game_id"] ?? "";
    $guess = trim((string)($_POST["guess"] ?? ""));

    if ($gameIdRaw === "" || !preg_match('/^\d+$/', (string)$gameIdRaw)) {
        json_response(["success" => false, "error" => "game_id required"], 400);
    }

    if ($guess === "") {
        json_response(["success" => false, "error" => "guess required"], 400);
    }

    $gameId = (int)$gameIdRaw;

    $stmt = $conn->prepare("SELECT * FROM ride_the_bus_games WHERE id = ? LIMIT 1");
    $stmt->bind_param("i", $gameId);
    $stmt->execute();
    $result = $stmt->get_result();
    $game = $result ? $result->fetch_assoc() : null;
    $stmt->close();

    if (!$game) {
        json_response(["success" => false, "error" => "game not found"], 404);
    }

    if ((int)$game["user_id"] !== $userId) {
        json_response(["success" => false, "error" => "wrong game"], 403);
    }

    if ((string)$game["status"] !== "in_progress") {
        json_response(["success" => false, "error" => "game already finished"], 400);
    }

    $bet = (int)$game["bet"];
    $round = (int)$game["round_num"];
    $deck = json_decode((string)$game["deck_json"], true) ?: [];
    $revealedCards = json_decode((string)$game["revealed_cards_json"], true) ?: [];

    if (count($revealedCards) === 0) {
        json_response(["success" => false, "error" => "corrupt game state"], 500);
    }

    $previousCard = $revealedCards[count($revealedCards) - 1];
    $nextCard = draw_card($deck);
    $correct = false;

    switch ($round) {
        case 1:
            if (!in_array($guess, ["Red", "Black"], true)) {
                json_response(["success" => false, "error" => "invalid guess for current round"], 400);
            }
            $nextColor = in_array($nextCard["suit"], ["Hearts", "Diamonds"], true) ? "Red" : "Black";
            $correct = ($guess === $nextColor);
            break;

        case 2:
            if (!in_array($guess, ["Higher", "Lower"], true)) {
                json_response(["success" => false, "error" => "invalid guess for current round"], 400);
            }
            $prevValue = rank_value((string)$previousCard["rank"]);
            $nextValue = rank_value((string)$nextCard["rank"]);
            $correct = ($guess === "Higher") ? ($nextValue > $prevValue) : ($nextValue < $prevValue);
            break;

        case 3:
            if (!in_array($guess, ["Inside", "Outside"], true)) {
                json_response(["success" => false, "error" => "invalid guess for current round"], 400);
            }
            if (count($revealedCards) < 2) {
                json_response(["success" => false, "error" => "corrupt game state"], 500);
            }
            $a = rank_value((string)$revealedCards[count($revealedCards) - 2]["rank"]);
            $b = rank_value((string)$revealedCards[count($revealedCards) - 1]["rank"]);
            $low = min($a, $b);
            $high = max($a, $b);
            $current = rank_value((string)$nextCard["rank"]);
            $isInside = ($current > $low && $current < $high);
            $correct = ($guess === "Inside") ? $isInside : !$isInside;
            break;

        case 4:
            if (!in_array($guess, ["Hearts", "Diamonds", "Clubs", "Spades"], true)) {
                json_response(["success" => false, "error" => "invalid guess for current round"], 400);
            }
            $correct = ($guess === $nextCard["suit"]);
            break;

        default:
            json_response(["success" => false, "error" => "invalid round"], 400);
    }

    $revealedCards[] = $nextCard;
    $color = in_array($nextCard["suit"], ["Hearts", "Diamonds"], true) ? "Red" : "Black";

    if (!$correct) {
        $deckJson = json_encode(array_values($deck), JSON_UNESCAPED_UNICODE);
        $revealedJson = json_encode($revealedCards, JSON_UNESCAPED_UNICODE);

        $conn->begin_transaction();

        $update = $conn->prepare("
            UPDATE ride_the_bus_games
            SET deck_json = ?, revealed_cards_json = ?, status = 'finished', outcome = 'lose', payout = 0
            WHERE id = ?
        ");
        $update->bind_param("ssi", $deckJson, $revealedJson, $gameId);
        $update->execute();
        $update->close();

        $conn->commit();

        json_response([
            "success" => true,
            "game_id" => $gameId,
            "correct" => false,
            "round" => $round,
            "previous_guess" => $guess,
            "card" => [
                "rank" => $nextCard["rank"],
                "suit" => $nextCard["suit"],
                "color" => $color,
            ],
            "outcome" => "lose",
            "payout" => 0,
            "status" => "finished",
        ]);
    }

    $nextRound = $round + 1;

    if ($round === 4) {
        $payout = $bet * 4;

        $stmt = $conn->prepare("SELECT coins FROM users WHERE id = ? LIMIT 1");
        $stmt->bind_param("i", $userId);
        $stmt->execute();
        $result = $stmt->get_result();
        $user = $result ? $result->fetch_assoc() : null;
        $stmt->close();

        if (!$user) {
            json_response(["success" => false, "error" => "User not found"], 404);
        }

        $newBalance = (int)$user["coins"] + $payout;

        $deckJson = json_encode(array_values($deck), JSON_UNESCAPED_UNICODE);
        $revealedJson = json_encode($revealedCards, JSON_UNESCAPED_UNICODE);

        $conn->begin_transaction();

        $updateCoins = $conn->prepare("UPDATE users SET coins = ? WHERE id = ?");
        $updateCoins->bind_param("ii", $newBalance, $userId);
        $updateCoins->execute();
        $updateCoins->close();

        $update = $conn->prepare("
            UPDATE ride_the_bus_games
            SET deck_json = ?, revealed_cards_json = ?, round_num = 4, current_prompt = '', multiplier = 4, status = 'finished', outcome = 'win', payout = ?
            WHERE id = ?
        ");
        $update->bind_param("ssii", $deckJson, $revealedJson, $payout, $gameId);
        $update->execute();
        $update->close();

        $conn->commit();

        json_response([
            "success" => true,
            "game_id" => $gameId,
            "correct" => true,
            "round" => 4,
            "previous_guess" => $guess,
            "final_card" => [
                "rank" => $nextCard["rank"],
                "suit" => $nextCard["suit"],
                "color" => $color,
            ],
            "multiplier" => 4,
            "payout" => $payout,
            "new_balance" => $newBalance,
            "status" => "finished",
            "outcome" => "win",
        ]);
    }

    $nextPrompt = ride_bus_prompt($nextRound);
    $nextMultiplier = ride_bus_multiplier($nextRound);
    $deckJson = json_encode(array_values($deck), JSON_UNESCAPED_UNICODE);
    $revealedJson = json_encode($revealedCards, JSON_UNESCAPED_UNICODE);

    $conn->begin_transaction();

    $update = $conn->prepare("
        UPDATE ride_the_bus_games
        SET deck_json = ?, revealed_cards_json = ?, round_num = ?, current_prompt = ?, multiplier = ?, status = 'in_progress', outcome = NULL, payout = 0
        WHERE id = ?
    ");
    $update->bind_param("ssisii", $deckJson, $revealedJson, $nextRound, $nextPrompt, $nextMultiplier, $gameId);
    $update->execute();
    $update->close();

    $conn->commit();

    json_response([
        "success" => true,
        "game_id" => $gameId,
        "correct" => true,
        "round" => $nextRound,
        "previous_guess" => $guess,
        "next_prompt" => $nextPrompt,
        "card" => [
            "rank" => $nextCard["rank"],
            "suit" => $nextCard["suit"],
            "color" => $color,
        ],
        "multiplier" => $nextMultiplier,
        "status" => "in_progress",
    ]);
} catch (Throwable $e) {
    if ($conn->errno) {
        $conn->rollback();
    }
    json_response([
        "success" => false,
        "error" => "Failed to resolve guess",
        "details" => $e->getMessage()
    ], 500);
}