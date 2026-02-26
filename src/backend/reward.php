<?php

include(__DIR__ . "/cors.php");
include(__DIR__ . "/connection.php");
include(__DIR__ . "/auth.php");

function json_out($arr, $code = 200) {
    http_response_code($code);
    echo json_encode($arr);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    json_out(["error" => "POST required"], 405);
}

$user_id = require_auth($conn);

$reward = $_POST["reward"] ?? null;

if ($reward === null) {
    json_out(["error" => "Missing reward value"], 400);
}

if (!filter_var($reward, FILTER_VALIDATE_INT)) {
    json_out(["error" => "Reward must be an integer"], 400);
}

$reward = (int)$reward;

if ($reward <= 0) {
    json_out(["error" => "Reward must be positive"], 400);
}

if ($reward > 100) {
    json_out(["error" => "Reward exceeds max limit of 100"], 400);
}

$stmt = $conn->prepare("
    SELECT 1
    FROM coin_transactions
    WHERE user_id = ?
      AND type = 'reward'
      AND created_at > DATE_SUB(NOW(), INTERVAL 10 SECOND)
    LIMIT 1
"); //the interval should be 5 minutes on the actual product, but i am dropping it to 10 seconds for testing purposes

      //AND created_at > DATE_SUB(NOW(), INTERVAL 5 MINUTE)

$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    json_out(["error" => "Reward cooldown active"], 429);
}
$conn->begin_transaction();

try {

    $stmt = $conn->prepare("SELECT coins FROM users WHERE id = ? FOR UPDATE");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        throw new Exception("User not found");
    }

    $user = $result->fetch_assoc();
    $new_balance = $user["coins"] + $reward;

    // Update user balance
    $stmt = $conn->prepare("UPDATE users SET coins = ? WHERE id = ?");
    $stmt->bind_param("ii", $new_balance, $user_id);
    $stmt->execute();

    // Insert transaction record
    $stmt = $conn->prepare("
        INSERT INTO coin_transactions 
        (user_id, type, amount, balance_after)
        VALUES (?, 'reward', ?, ?)
    ");

    $stmt->bind_param("iii", $user_id, $reward, $new_balance);
    $stmt->execute();

    $conn->commit();

} catch (Exception $e) {
    $conn->rollback();
    json_out(["error" => $e->getMessage()], 500);
}

json_out([
    "success" => true,
    "reward_added" => $reward,
    "new_balance" => $new_balance
]);
